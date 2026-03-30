import asyncHandler from '../middleware/asyncHandler.js';
import lostPetService from '../services/lostPetService.js';

const createLostAlert = asyncHandler(async (req, res) => {
  const alert = await lostPetService.createLostPetAlert({
    userId: req.user.id,
    payload: req.body,
  });

  res.status(201).json({ alert });
});

const updateLostAlertStatus = asyncHandler(async (req, res) => {
  const alert = await lostPetService.updateLostAlertStatus({
    userId: req.user.id,
    alertId: Number(req.params.alertId),
    payload: req.body,
  });

  res.status(200).json({ alert });
});

const getLostAlerts = asyncHandler(async (req, res) => {
  const alerts = await lostPetService.getLostPetAlerts({ queryParams: req.query });
  res.status(200).json({ alerts });
});

export default {
  createLostAlert,
  updateLostAlertStatus,
  getLostAlerts,
};
