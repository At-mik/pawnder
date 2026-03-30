import serviceDirectoryRepository from '../repositories/serviceDirectoryRepository.js';

const parseNumber = (value) => {
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
};

const getNearbyServices = async ({ queryParams }) => {
  const latitude = parseNumber(queryParams.latitude);
  const longitude = parseNumber(queryParams.longitude);
  const radiusKm = parseNumber(queryParams.radius_km) || 8;

  if (latitude === null || longitude === null) {
    return serviceDirectoryRepository.getAllServices();
  }

  return serviceDirectoryRepository.getNearbyServices({ latitude, longitude, radiusKm });
};

export default {
  getNearbyServices,
};
