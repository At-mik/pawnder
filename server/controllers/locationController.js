import asyncHandler from '../middleware/asyncHandler.js';
import locationService from '../services/locationService.js';

const pingLocation = asyncHandler(async (req, res) => {
  const result = await locationService.pingLocation({
    userId: req.user.id,
    payload: req.body,
  });

  res.status(200).json(result);
});

const updateLocation = asyncHandler(async (req, res) => {
  const result = await locationService.updateLocation({
    userId: req.user.id,
    payload: req.body,
  });

  res.status(200).json(result);
});

export default {
  pingLocation,
  updateLocation,
};
