import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import DiscoveryLockedState from '../components/DiscoveryLockedState.jsx';
import MapLocationPicker from '../components/MapLocationPicker.jsx';
import PetMap from '../components/PetMap.jsx';
import { useMode } from '../context/ModeContext.jsx';
import { usePet } from '../context/PetContext.jsx';
import useGeolocation from '../hooks/useGeolocation.js';
import { updateLiveLocation } from '../services/locationService.js';
import {
  createLostPetAlert,
  fetchLostPetAlerts,
  updateLostPetAlertStatus,
} from '../services/lostPetService.js';
import { fetchMapPets, setPetWalkMode } from '../services/petService.js';
import { fetchNearbyServices } from '../services/serviceDirectoryService.js';
import { subscribeWalkFeed } from '../services/socket.js';
import { resolveImageUrl } from '../utils/media.js';

const WALK_UPDATE_INTERVAL_MS = 3500;

const NearbyMap = () => {
  const { activePet, refreshPets } = usePet();
  const { setMode } = useMode();
  const { location, loading: locationLoading, error: locationError } = useGeolocation();

  const [pets, setPets] = useState([]);
  const [services, setServices] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [liveWalkers, setLiveWalkers] = useState([]);
  const [manualLocation, setManualLocation] = useState(null);
  const [center, setCenter] = useState(null);
  const [radiusKm, setRadiusKm] = useState(5);
  const [selectedPet, setSelectedPet] = useState(null);
  const [loading, setLoading] = useState(false);
  const [reportingLost, setReportingLost] = useState(false);
  const [walkModeActive, setWalkModeActive] = useState(Boolean(activePet?.walk_mode_active));
  const [walkStatus, setWalkStatus] = useState('');
  const [error, setError] = useState('');

  const watchIdRef = useRef(null);
  const sendingUpdateRef = useRef(false);
  const lastUpdateAtRef = useRef(0);
  const effectiveLocation = manualLocation || location;

  useEffect(() => {
    setWalkModeActive(Boolean(activePet?.walk_mode_active));
  }, [activePet?.id, activePet?.walk_mode_active]);

  const loadMapData = async () => {
    if (!activePet || !effectiveLocation) {
      setPets([]);
      setServices([]);
      setAlerts([]);
      setCenter(effectiveLocation || null);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const [mapResponse, servicesResponse, alertsResponse] = await Promise.all([
        fetchMapPets({
          latitude: effectiveLocation.latitude,
          longitude: effectiveLocation.longitude,
          actorPetId: activePet.id,
          radiusKm,
        }),
        fetchNearbyServices({
          latitude: effectiveLocation.latitude,
          longitude: effectiveLocation.longitude,
          radiusKm: Math.max(radiusKm, 8),
        }),
        fetchLostPetAlerts({
          latitude: effectiveLocation.latitude,
          longitude: effectiveLocation.longitude,
          radiusKm: Math.max(radiusKm * 2, 10),
        }),
      ]);

      const nextPets = mapResponse.pets || [];
      setPets(nextPets);
      setCenter(mapResponse.center || effectiveLocation);
      setSelectedPet((prev) => nextPets.find((pet) => pet.id === prev?.id) || nextPets[0] || null);
      setServices(servicesResponse.services || []);
      setAlerts(alertsResponse.alerts || []);
    } catch (requestError) {
      setError('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMapData();
  }, [effectiveLocation?.latitude, effectiveLocation?.longitude, activePet?.id, radiusKm]);

  useEffect(() => {
    if (!activePet || !effectiveLocation) {
      setLiveWalkers([]);
      return undefined;
    }

    const unsubscribe = subscribeWalkFeed({
      latitude: effectiveLocation.latitude,
      longitude: effectiveLocation.longitude,
      radiusKm,
      actorPetId: activePet.id,
      onSnapshot: (payload) => {
        setLiveWalkers(Array.isArray(payload?.walkers) ? payload.walkers : []);
      },
      onUpdate: (payload) => {
        const updateEvent = payload?.event;
        const walker = payload?.walker;

        if (!walker?.pet_id) {
          return;
        }

        if (updateEvent === 'STOP') {
          setLiveWalkers((prev) => prev.filter((entry) => Number(entry.pet_id) !== Number(walker.pet_id)));
          return;
        }

        setLiveWalkers((prev) => {
          const index = prev.findIndex((entry) => Number(entry.pet_id) === Number(walker.pet_id));

          if (index === -1) {
            return [...prev, walker];
          }

          const next = [...prev];
          next[index] = { ...next[index], ...walker };
          return next;
        });
      },
      onError: (message) => {
        if (String(message || '').toLowerCase().includes('session')) {
          setError('Session expired');
          return;
        }

        setError('Something went wrong');
      },
    });

    return unsubscribe;
  }, [activePet?.id, effectiveLocation?.latitude, effectiveLocation?.longitude, radiusKm]);

  const sendLiveLocationUpdate = async ({ latitude, longitude }) => {
    if (!activePet || sendingUpdateRef.current) {
      return;
    }

    const now = Date.now();
    if (now - lastUpdateAtRef.current < WALK_UPDATE_INTERVAL_MS) {
      return;
    }

    sendingUpdateRef.current = true;
    lastUpdateAtRef.current = now;

    try {
      await updateLiveLocation({
        latitude,
        longitude,
        actorPetId: activePet.id,
        radiusMeters: Math.max(radiusKm * 1000, 2000),
      });

      setCenter({ latitude, longitude });
    } catch (requestError) {
      setError('Something went wrong');
    } finally {
      sendingUpdateRef.current = false;
    }
  };

  useEffect(() => {
    if (!activePet || !walkModeActive) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }

      return undefined;
    }

    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return undefined;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        sendLiveLocationUpdate({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (geoError) => {
        setError(
          geoError?.code === 1
            ? 'Location permission denied. Select your walking area on the map.'
            : 'Something went wrong',
        );
      },
      {
        enableHighAccuracy: true,
        maximumAge: 1500,
        timeout: 8000,
      },
    );

    watchIdRef.current = watchId;

    return () => {
      navigator.geolocation.clearWatch(watchId);
      watchIdRef.current = null;
    };
  }, [activePet?.id, walkModeActive, radiusKm]);

  const handleStartWalk = async () => {
    if (!activePet) {
      return;
    }

    setError('');
    setWalkStatus('');

    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser.');
      return;
    }

    try {
      const currentPosition = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 8000,
        });
      });

      await setPetWalkMode({ petId: activePet.id, active: true });
      setWalkModeActive(true);
      setMode('pet');
      setWalkStatus('Walk mode started. Live location is now shared.');

      await sendLiveLocationUpdate({
        latitude: currentPosition.coords.latitude,
        longitude: currentPosition.coords.longitude,
      });

      await refreshPets();
    } catch (requestError) {
      if (requestError?.code === 1) {
        setError('Location permission denied. Select your walking area on the map.');
        return;
      }

      setError('Something went wrong');
    }
  };

  const handleStopWalk = async () => {
    if (!activePet) {
      return;
    }

    setError('');
    setWalkStatus('');

    try {
      await setPetWalkMode({ petId: activePet.id, active: false });
      setWalkModeActive(false);
      setMode('guardian');
      setWalkStatus('Walk mode stopped.');
      setLiveWalkers([]);
      await refreshPets();
    } catch (requestError) {
      setError('Something went wrong');
    }
  };

  const handleReportLost = async () => {
    if (!activePet || !effectiveLocation) {
      return;
    }

    setReportingLost(true);
    setError('');

    try {
      await createLostPetAlert({
        petId: activePet.id,
        message: `Lost Dog: ${activePet.name}. Last seen near live walk location.`,
        lastSeenLocation: 'Live walk location',
        latitude: effectiveLocation.latitude,
        longitude: effectiveLocation.longitude,
      });

      await loadMapData();
    } catch (requestError) {
      setError('Something went wrong');
    } finally {
      setReportingLost(false);
    }
  };

  const handleResolveAlert = async (alertId) => {
    try {
      await updateLostPetAlertStatus(alertId, 'RESOLVED');
      setAlerts((prev) => prev.filter((alert) => alert.id !== alertId));
    } catch (requestError) {
      setError('Something went wrong');
    }
  };

  const renderedLiveWalkers = useMemo(
    () =>
      liveWalkers.filter((walker) => Number(walker.pet_id) !== Number(activePet?.id)),
    [liveWalkers, activePet?.id],
  );

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-heading text-3xl font-bold text-slateink">Nearby Map</h1>
          <p className="text-sm text-slate-500">
            Blue: nearby pets, Yellow: crossed paths, Cyan squares: nearby services, Red: lost pets.
          </p>
        </div>
        <button type="button" className="btn-secondary px-3 py-2 text-xs" onClick={loadMapData}>
          Refresh
        </button>
      </div>

      {!activePet && <DiscoveryLockedState />}

      {activePet && (
        <article className="card-soft flex items-center justify-between gap-3 p-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-300">Live Dog Walk Mode</p>
            <p className="text-sm text-slate-100">
              {walkModeActive ? 'Sharing live movement with nearby guardians.' : 'Enable live movement on the map.'}
            </p>
          </div>
          <button
            type="button"
            className={walkModeActive ? 'btn-secondary px-3 py-2 text-xs' : 'btn-primary px-3 py-2 text-xs'}
            onClick={walkModeActive ? handleStopWalk : handleStartWalk}
          >
            {walkModeActive ? 'Stop Walk' : 'Start Walk'}
          </button>
        </article>
      )}

      {walkStatus && (
        <p className="rounded-2xl border border-emerald-300/30 bg-emerald-500/20 px-3 py-2 text-sm font-semibold text-emerald-100">
          {walkStatus}
        </p>
      )}

      {activePet && (
        <button
          type="button"
          className="w-full rounded-2xl bg-red-100 px-4 py-3 text-sm font-semibold text-red-700 transition-all duration-200 hover:bg-red-200"
          onClick={handleReportLost}
          disabled={reportingLost}
        >
          {reportingLost ? 'Reporting lost alert...' : `Report ${activePet.name} as lost`}
        </button>
      )}

      {activePet && (
        <div className="card-soft flex items-center gap-2 p-2">
          {[2, 5, 10].map((radius) => (
            <button
              key={radius}
              type="button"
              onClick={() => setRadiusKm(radius)}
              className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-200 ${
                radiusKm === radius ? 'bg-primary text-white' : 'bg-white/10 text-white'
              }`}
            >
              {radius}km
            </button>
          ))}
        </div>
      )}

      {activePet && locationLoading && <p className="text-sm text-slate-300">Fetching your location...</p>}
      {activePet && locationError && (
        <p className="text-sm font-semibold text-red-300">
          {locationError.toLowerCase().includes('denied')
            ? 'Location permission denied. Select your walking area on the map.'
            : locationError}
        </p>
      )}
      {error && <p className="text-sm font-semibold text-red-300">{error}</p>}

      {!effectiveLocation && activePet && (
        <div className="space-y-2">
          <p className="text-sm text-slate-200">Pick a location manually to continue map discovery.</p>
          <MapLocationPicker selectedLocation={manualLocation} onSelectLocation={setManualLocation} />
        </div>
      )}

      {center && activePet && (
        <PetMap
          center={center}
          pets={pets}
          services={services}
          lostAlerts={alerts}
          liveWalkers={renderedLiveWalkers}
          onSelectPet={setSelectedPet}
        />
      )}

      {selectedPet && activePet && (
        <article className="card-soft flex items-center gap-3 p-3">
          <img
            src={resolveImageUrl(selectedPet.photo_url, 'https://placehold.co/180x180/e2e8f0/1e293b?text=Pet')}
            alt={selectedPet.name}
            className="h-16 w-16 rounded-2xl object-cover"
          />

          <div className="min-w-0 flex-1">
            <p className="font-heading text-2xl text-slateink">{selectedPet.name}</p>
            <p className="text-xs text-slate-300">
              {selectedPet.breed} • {selectedPet.age} years
            </p>
            <p className="text-xs font-semibold text-primary">
              {selectedPet.marker_type === 'crossed' ? 'Crossed path today' : 'Nearby'}
            </p>
          </div>

          <Link to={`/pets/${selectedPet.id}`} className="btn-secondary px-3 py-2 text-xs">
            View
          </Link>
        </article>
      )}

      {loading && <p className="text-sm text-slate-300">Loading map pets...</p>}

      {activePet && (
        <article className="card-soft space-y-2 p-3">
          <h2 className="font-heading text-2xl text-slateink">Nearby Pet Services</h2>
          {!services.length && <p className="text-sm text-slate-300">No nearby services found in this area.</p>}
          <div className="space-y-2">
            {services.slice(0, 6).map((service) => (
              <div key={service.id} className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
                <p className="text-sm font-semibold text-white">{service.name}</p>
                <p className="text-xs text-slate-300">
                  {service.service_type}
                  {service.distance_km !== undefined ? ` • ${Number(service.distance_km).toFixed(1)} km` : ''}
                </p>
              </div>
            ))}
          </div>
        </article>
      )}

      {activePet && (
        <article className="card-soft space-y-2 p-3">
          <h2 className="font-heading text-2xl text-slateink">Lost Pet Alerts</h2>
          {!alerts.length && <p className="text-sm text-slate-300">No active lost pet alerts in this area.</p>}
          <div className="space-y-2">
            {alerts.slice(0, 6).map((alert) => (
              <div key={alert.id} className="rounded-2xl border border-red-300/40 bg-red-500/15 px-3 py-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-red-100">Lost Dog</p>
                <p className="text-sm font-semibold text-red-50">Name: {alert.pet_name}</p>
                <p className="text-xs text-red-100">Breed: {alert.pet_breed}</p>
                <p className="text-xs text-red-100">{alert.message}</p>
                {alert.last_seen_location && (
                  <p className="text-[11px] text-red-100">Last seen: {alert.last_seen_location}</p>
                )}
                <button
                  type="button"
                  className="mt-2 rounded-xl bg-white/90 px-3 py-1 text-[11px] font-semibold text-red-700"
                  onClick={() => handleResolveAlert(alert.id)}
                >
                  Mark resolved
                </button>
              </div>
            ))}
          </div>
        </article>
      )}
    </section>
  );
};

export default NearbyMap;
