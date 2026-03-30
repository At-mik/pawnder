import matchRepository from '../repositories/matchRepository.js';
import messageRepository from '../repositories/messageRepository.js';

const buildError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const assertMatchAccess = async ({ userId, matchId }) => {
  const hasAccess = await matchRepository.userHasAccessToMatch({ userId, matchId });
  if (!hasAccess) {
    throw buildError(403, 'You do not have access to this match.');
  }
};

const getMessages = async ({ userId, matchId }) => {
  const parsedMatchId = Number(matchId);

  if (!parsedMatchId) {
    throw buildError(400, 'matchId query parameter is required.');
  }

  await assertMatchAccess({ userId, matchId: parsedMatchId });

  return messageRepository.getMessagesByMatchId(parsedMatchId);
};

const createMessage = async ({ userId, matchId, message }) => {
  const parsedMatchId = Number(matchId);
  const sanitizedMessage = String(message || '').trim();

  if (!parsedMatchId || !sanitizedMessage) {
    throw buildError(400, 'matchId and message are required.');
  }

  await assertMatchAccess({ userId, matchId: parsedMatchId });

  return messageRepository.createMessage({
    matchId: parsedMatchId,
    senderId: userId,
    message: sanitizedMessage,
  });
};

export default {
  getMessages,
  createMessage,
};
