import matchRepository from '../repositories/matchRepository.js';

const normalizePhotoUrls = (photoUrls, fallbackPhotoUrl) => {
  if (Array.isArray(photoUrls) && photoUrls.length) {
    return photoUrls;
  }

  if (typeof photoUrls === 'string') {
    try {
      const parsed = JSON.parse(photoUrls);
      if (Array.isArray(parsed) && parsed.length) {
        return parsed;
      }
    } catch (error) {
      return fallbackPhotoUrl ? [fallbackPhotoUrl] : [];
    }
  }

  return fallbackPhotoUrl ? [fallbackPhotoUrl] : [];
};

const getMatchesForUser = async (userId) => {
  const rows = await matchRepository.getMatchesForUser(userId);

  return rows.map((row) => {
    const pet1 = {
      id: row.pet1_id,
      name: row.pet1_name,
      breed: row.pet1_breed,
      age: row.pet1_age,
      gender: row.pet1_gender,
      bio: row.pet1_bio,
      photo_url: row.pet1_photo_url,
      photo_urls: normalizePhotoUrls(row.pet1_photo_urls, row.pet1_photo_url),
      latitude: row.pet1_latitude,
      longitude: row.pet1_longitude,
      owner: {
        id: row.owner1_id,
        name: row.owner1_name,
        email: row.owner1_email,
      },
    };

    const pet2 = {
      id: row.pet2_id,
      name: row.pet2_name,
      breed: row.pet2_breed,
      age: row.pet2_age,
      gender: row.pet2_gender,
      bio: row.pet2_bio,
      photo_url: row.pet2_photo_url,
      photo_urls: normalizePhotoUrls(row.pet2_photo_urls, row.pet2_photo_url),
      latitude: row.pet2_latitude,
      longitude: row.pet2_longitude,
      owner: {
        id: row.owner2_id,
        name: row.owner2_name,
        email: row.owner2_email,
      },
    };

    const isPet1Mine = Number(row.owner1_id) === Number(userId);

    return {
      id: row.match_id,
      created_at: row.match_created_at,
      pets: [pet1, pet2],
      my_pet: isPet1Mine ? pet1 : pet2,
      other_pet: isPet1Mine ? pet2 : pet1,
    };
  });
};

export default {
  getMatchesForUser,
};
