import asyncHandler from '../middleware/asyncHandler.js';
import serviceDirectoryService from '../services/serviceDirectoryService.js';

const getNearbyServices = asyncHandler(async (req, res) => {
  const services = await serviceDirectoryService.getNearbyServices({ queryParams: req.query });
  res.status(200).json({ services });
});

export default {
  getNearbyServices,
};
