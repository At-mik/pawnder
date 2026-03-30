import asyncHandler from '../middleware/asyncHandler.js';
import messageService from '../services/messageService.js';

const getMessages = asyncHandler(async (req, res) => {
  const messages = await messageService.getMessages({
    userId: req.user.id,
    matchId: req.query.matchId,
  });

  res.status(200).json({ messages });
});

export default {
  getMessages,
};
