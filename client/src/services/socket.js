import { io } from 'socket.io-client';

const configuredSocketUrl = import.meta.env.VITE_SOCKET_URL?.trim();
const SOCKET_URL =
  configuredSocketUrl
  || (typeof window !== 'undefined' ? window.location.origin : undefined);

let socketInstance = null;

export const connectSocket = () => {
  const token = localStorage.getItem('pawnder_token');

  if (!token) {
    return null;
  }

  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      transports: ['websocket'],
      auth: {
        token,
      },
    });

    socketInstance.on('connect_error', (socketError) => {
      const message = String(socketError?.message || '').toLowerCase();
      const isAuthError = message.includes('authentication') || message.includes('token');

      if (!isAuthError) {
        return;
      }

      localStorage.removeItem('pawnder_token');
      localStorage.removeItem('pawnder_user');
      localStorage.removeItem('pawnder_active_pet');
      sessionStorage.setItem('pawnder_session_notice', 'Session expired. Please login again.');

      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    });
  }

  return socketInstance;
};

export const disconnectSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
};

export const subscribeWalkFeed = ({
  latitude,
  longitude,
  radiusKm = 5,
  actorPetId,
  onSnapshot,
  onUpdate,
  onError,
}) => {
  const socket = connectSocket();

  if (!socket) {
    onError?.('Socket is disconnected.');
    return () => {};
  }

  const handleSnapshot = (payload) => {
    onSnapshot?.(payload);
  };

  const handleUpdate = (payload) => {
    onUpdate?.(payload);
  };

  socket.on('walkPresenceSnapshot', handleSnapshot);
  socket.on('walkPresenceUpdate', handleUpdate);

  socket.emit(
    'subscribeWalkFeed',
    {
      latitude,
      longitude,
      radiusKm,
      actorPetId,
    },
    (ack) => {
      if (!ack?.success) {
        onError?.(ack?.message || 'Unable to subscribe to walk feed.');
        return;
      }

      if (Array.isArray(ack.walkers)) {
        onSnapshot?.({ walkers: ack.walkers });
      }
    },
  );

  return () => {
    socket.off('walkPresenceSnapshot', handleSnapshot);
    socket.off('walkPresenceUpdate', handleUpdate);
    socket.emit('unsubscribeWalkFeed', {}, () => {});
  };
};
