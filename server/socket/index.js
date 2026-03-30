import jwt from 'jsonwebtoken';
import matchRepository from '../repositories/matchRepository.js';
import messageService from '../services/messageService.js';
import {
  setSocketServer,
  subscribeSocketToWalkFeed,
  unsubscribeSocketFromWalkFeed,
} from './walkPresence.js';

const buildSocketError = (message) => ({ success: false, message });

const extractToken = (socket) => {
  const authToken = socket.handshake.auth?.token;

  if (authToken) {
    return authToken.replace('Bearer ', '').trim();
  }

  const authHeader = socket.handshake.headers?.authorization;
  if (authHeader) {
    return authHeader.replace('Bearer ', '').trim();
  }

  return null;
};

const configureSocket = (io) => {
  setSocketServer(io);

  io.use((socket, next) => {
    const token = extractToken(socket);

    if (!token) {
      next(new Error('Authentication token is required.'));
      return;
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = { id: decoded.id, email: decoded.email };
      next();
    } catch (error) {
      next(new Error('Invalid authentication token.'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('subscribeWalkFeed', (payload, ack) => {
      try {
        const walkers = subscribeSocketToWalkFeed({ socket, payload });
        ack?.({ success: true, walkers });
      } catch (error) {
        ack?.(buildSocketError(error.message || 'Unable to subscribe to walk feed.'));
      }
    });

    socket.on('unsubscribeWalkFeed', (payload, ack) => {
      unsubscribeSocketFromWalkFeed(socket.id);
      ack?.({ success: true });
    });

    socket.on('joinMatch', async (payload, ack) => {
      try {
        const matchId = Number(payload?.matchId);
        if (!matchId) {
          ack?.(buildSocketError('matchId is required.'));
          return;
        }

        const hasAccess = await matchRepository.userHasAccessToMatch({
          userId: socket.user.id,
          matchId,
        });

        if (!hasAccess) {
          ack?.(buildSocketError('You do not have access to this match.'));
          return;
        }

        socket.join(`match:${matchId}`);
        ack?.({ success: true, room: `match:${matchId}` });
      } catch (error) {
        ack?.(buildSocketError(error.message || 'Unable to join match room.'));
      }
    });

    socket.on('sendMessage', async (payload, ack) => {
      try {
        const matchId = Number(payload?.matchId);
        const message = payload?.message;

        const createdMessage = await messageService.createMessage({
          userId: socket.user.id,
          matchId,
          message,
        });

        io.to(`match:${matchId}`).emit('receiveMessage', createdMessage);
        ack?.({ success: true, message: createdMessage });
      } catch (error) {
        ack?.(buildSocketError(error.message || 'Unable to send message.'));
      }
    });

    socket.on('disconnect', () => {
      unsubscribeSocketFromWalkFeed(socket.id);
    });
  });
};

export default configureSocket;
