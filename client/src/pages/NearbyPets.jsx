import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PetMap from '../components/PetMap.jsx';
import useGeolocation from '../hooks/useGeolocation.js';
import { fetchNearbyPets } from '../services/petService.js';
import { resolveImageUrl } from '../utils/media.js';

const NearbyPets = () => {
  const { location, loading: locationLoading, error: locationError } = useGeolocation();
  const [radiusKm, setRadiusKm] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pets, setPets] = useState([]);
  const [selectedPet, setSelectedPet] = useState(null);

  const loadNearbyPets = async () => {
    if (!location) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetchNearbyPets({
        latitude: location.latitude,
        longitude: location.longitude,
        radiusKm,
      });

      const nextPets = response.pets || [];
      setPets(nextPets);
      setSelectedPet(nextPets[0] || null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load nearby pets.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNearbyPets();
  }, [location, radiusKm]);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-heading text-3xl font-bold text-orange-800">Nearby Pets</h1>
          <p className="text-sm text-orange-500">Explore playmates on the map around you.</p>
        </div>
        <button type="button" onClick={loadNearbyPets} className="btn-secondary px-3 py-2 text-xs">
          Refresh
        </button>
      </div>

      <div className="card-soft flex items-center gap-2 p-2">
        {[2, 5, 10].map((radius) => (
          <button
            key={radius}
            type="button"
            onClick={() => setRadiusKm(radius)}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-200 ${
              radiusKm === radius ? 'bg-primary text-white' : 'bg-orange-100 text-orange-700'
            }`}
          >
            {radius}km
          </button>
        ))}
      </div>

      {locationLoading && <p className="text-sm text-orange-500">Fetching your location...</p>}
      {locationError && <p className="text-sm font-semibold text-red-500">{locationError}</p>}
      {error && <p className="text-sm font-semibold text-red-500">{error}</p>}

      {location && <PetMap center={location} pets={pets} onSelectPet={setSelectedPet} />}

      {selectedPet && (
        <article className="card-soft flex items-center gap-3 p-3">
          <img
            src={resolveImageUrl(
              selectedPet.photo_url,
              'https://placehold.co/200x200/FED7AA/9A3412?text=Pet',
            )}
            alt={selectedPet.name}
            className="h-16 w-16 rounded-2xl object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="font-heading text-2xl text-orange-800">{selectedPet.name}</p>
            <p className="text-xs text-orange-600">
              {selectedPet.breed} • {selectedPet.age} years
            </p>
            <p className="text-xs text-orange-500">
              {Number(selectedPet.distance_km || 0).toFixed(1)} km away
            </p>
          </div>

          <Link to={`/pets/${selectedPet.id}`} className="btn-secondary px-3 py-2 text-xs">
            View
          </Link>
        </article>
      )}

      <div className="space-y-2">
        {loading && <p className="text-sm text-orange-500">Loading nearby pets...</p>}
        {!loading && !pets.length && <p className="text-sm text-orange-500">No nearby pets found yet.</p>}

        {pets.map((pet) => (
          <button
            key={pet.id}
            type="button"
            onClick={() => setSelectedPet(pet)}
            className="card-soft flex w-full items-center gap-3 p-3 text-left"
          >
            <img
              src={resolveImageUrl(pet.photo_url, 'https://placehold.co/160x160/FED7AA/9A3412?text=Pet')}
              alt={pet.name}
              className="h-12 w-12 rounded-xl object-cover"
            />
            <div>
              <p className="font-semibold text-orange-800">{pet.name}</p>
              <p className="text-xs text-orange-500">
                {pet.breed} • {Number(pet.distance_km || 0).toFixed(1)}km
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};

export default NearbyPets;
