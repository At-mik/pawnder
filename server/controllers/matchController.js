import asyncHandler from '../middleware/asyncHandler.js';
import matchService from '../services/matchService.js';

const getMatches = asyncHandler(async (req, res) => {
  const matches = await matchService.getMatchesForUser(req.user.id);
  res.status(200).json({ matches });
});

export default {
  getMatches,
};
