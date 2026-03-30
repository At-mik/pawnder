import asyncHandler from '../middleware/asyncHandler.js';
import guardianService from '../services/guardianService.js';

const getMyGuardianProfile = asyncHandler(async (req, res) => {
  const guardian = await guardianService.getGuardianProfile(req.user.id);
  res.status(200).json({ guardian });
});

const updateMyGuardianProfile = asyncHandler(async (req, res) => {
  const guardian = await guardianService.updateGuardianProfile({
    userId: req.user.id,
    payload: req.body,
  });

  res.status(200).json({ guardian });
});

export default {
  getMyGuardianProfile,
  updateMyGuardianProfile,
};
