const EARTH_RADIUS_METERS = 6371000;
const DEFAULT_RADIUS_METERS = 5000;
const STALE_PRESENCE_MS = 2 * 60 * 1000;

let ioServer = null;

const liveWalkersByPetId = new Map();
const subscriptionsBySocketId = new Map();

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
};

const toRadians = (value) => (value * Math.PI) / 180;

const haversineMeters = (lat1, lon1, lat2, lon2) => {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2
    + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
};

const normalizeRadiusMeters = ({ radiusKm, radiusMeters }) => {
  const parsedMeters = toNumber(radiusMeters);
  if (parsedMeters !== null && parsedMeters > 0) {
    return parsedMeters;
  }

  const parsedKm = toNumber(radiusKm);
  if (parsedKm !== null && parsedKm > 0) {
    return parsedKm * 1000;
  }

  return DEFAULT_RADIUS_METERS;
};

const pruneStalePresence = () => {
  const now = Date.now();

  for (const [petId, walker] of liveWalkersByPetId.entries()) {
    const updatedAtMs = new Date(walker.updated_at).getTime();

    if (Number.isNaN(updatedAtMs) || now - updatedAtMs > STALE_PRESENCE_MS) {
      liveWalkersByPetId.delete(petId);
    }
  }
};

const normalizeWalker = (walkerPayload) => ({
  pet_id: Number(walkerPayload.pet_id),
  owner_id: walkerPayload.owner_id !== undefined ? Number(walkerPayload.owner_id) : null,
  name: walkerPayload.name || null,
  breed: walkerPayload.breed || null,
  avatar_url: walkerPayload.avatar_url || null,
  photo_url: walkerPayload.photo_url || null,
  mood: walkerPayload.mood || null,
  latitude: Number(walkerPayload.latitude),
  longitude: Number(walkerPayload.longitude),
  updated_at: walkerPayload.updated_at || new Date().toISOString(),
});

const upsertLiveWalker = (walkerPayload) => {
  const normalized = normalizeWalker(walkerPayload);

  if (!normalized.pet_id || Number.isNaN(normalized.latitude) || Number.isNaN(normalized.longitude)) {
    return null;
  }

  liveWalkersByPetId.set(normalized.pet_id, normalized);
  return normalized;
};

const removeLiveWalker = (petId) => {
  liveWalkersByPetId.delete(Number(petId));
};

const getNearbyWalkers = ({
  latitude,
  longitude,
  radiusMeters = DEFAULT_RADIUS_METERS,
  excludePetId = null,
}) => {
  const parsedLatitude = toNumber(latitude);
  const parsedLongitude = toNumber(longitude);

  if (parsedLatitude === null || parsedLongitude === null) {
    return [];
  }

  pruneStalePresence();

  const maxDistance = Math.max(1, Number(radiusMeters || DEFAULT_RADIUS_METERS));
  const excludedPetId = excludePetId !== null ? Number(excludePetId) : null;

  const walkers = [];

  for (const walker of liveWalkersByPetId.values()) {
    if (excludedPetId !== null && Number(walker.pet_id) === excludedPetId) {
      continue;
    }

    const distance = haversineMeters(
      parsedLatitude,
      parsedLongitude,
      Number(walker.latitude),
      Number(walker.longitude),
    );

    if (distance <= maxDistance) {
      walkers.push({
        ...walker,
        distance_m: Math.round(distance),
      });
    }
  }

  walkers.sort((a, b) => a.distance_m - b.distance_m);
  return walkers;
};

const setSocketServer = (io) => {
  ioServer = io;
};

const subscribeSocketToWalkFeed = ({ socket, payload }) => {
  const latitude = toNumber(payload?.latitude);
  const longitude = toNumber(payload?.longitude);

  if (latitude === null || longitude === null) {
    throw new Error('latitude and longitude are required for walk feed subscription.');
  }

  const subscription = {
    latitude,
    longitude,
    radius_m: normalizeRadiusMeters({
      radiusKm: payload?.radiusKm ?? payload?.radius_km,
      radiusMeters: payload?.radiusMeters ?? payload?.radius_meters,
    }),
    actor_pet_id:
      payload?.actorPetId !== undefined && payload?.actorPetId !== null
        ? Number(payload.actorPetId)
        : null,
  };

  subscriptionsBySocketId.set(socket.id, subscription);

  const walkers = getNearbyWalkers({
    latitude: subscription.latitude,
    longitude: subscription.longitude,
    radiusMeters: subscription.radius_m,
    excludePetId: subscription.actor_pet_id,
  });

  socket.emit('walkPresenceSnapshot', {
    walkers,
    timestamp: new Date().toISOString(),
  });

  return walkers;
};

const unsubscribeSocketFromWalkFeed = (socketId) => {
  subscriptionsBySocketId.delete(socketId);
};

const broadcastWalkerUpdate = (walkerPayload) => {
  if (!ioServer) {
    return;
  }

  const walker = upsertLiveWalker(walkerPayload);
  if (!walker) {
    return;
  }

  for (const [socketId, subscription] of subscriptionsBySocketId.entries()) {
    const socket = ioServer.sockets.sockets.get(socketId);

    if (!socket) {
      subscriptionsBySocketId.delete(socketId);
      continue;
    }

    const distance = haversineMeters(
      subscription.latitude,
      subscription.longitude,
      walker.latitude,
      walker.longitude,
    );

    if (distance > subscription.radius_m) {
      continue;
    }

    if (
      subscription.actor_pet_id !== null
      && Number(subscription.actor_pet_id) === Number(walker.pet_id)
    ) {
      continue;
    }

    socket.emit('walkPresenceUpdate', {
      event: 'UPDATE',
      walker: {
        ...walker,
        distance_m: Math.round(distance),
      },
      timestamp: new Date().toISOString(),
    });
  }
};

const broadcastWalkerStop = (petId) => {
  removeLiveWalker(petId);

  if (!ioServer) {
    return;
  }

  for (const [socketId, subscription] of subscriptionsBySocketId.entries()) {
    const socket = ioServer.sockets.sockets.get(socketId);

    if (!socket) {
      subscriptionsBySocketId.delete(socketId);
      continue;
    }

    if (
      subscription.actor_pet_id !== null
      && Number(subscription.actor_pet_id) === Number(petId)
    ) {
      continue;
    }

    socket.emit('walkPresenceUpdate', {
      event: 'STOP',
      walker: { pet_id: Number(petId) },
      timestamp: new Date().toISOString(),
    });
  }
};

export {
  setSocketServer,
  upsertLiveWalker,
  removeLiveWalker,
  getNearbyWalkers,
  subscribeSocketToWalkFeed,
  unsubscribeSocketFromWalkFeed,
  broadcastWalkerUpdate,
  broadcastWalkerStop,
};

