import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DiscoveryLockedState from '../components/DiscoveryLockedState.jsx';
import MatchMomentModal from '../components/MatchMomentModal.jsx';
import PetSwipeCard from '../components/PetSwipeCard.jsx';
import { usePet } from '../context/PetContext.jsx';
import useGeolocation from '../hooks/useGeolocation.js';
import { fetchNearbyPets, interactWithPet } from '../services/petService.js';

const SwipeDiscovery = () => {
  const navigate = useNavigate();
  const { activePet } = usePet();
  const { location, loading: locationLoading, error: locationError } = useGeolocation();

  const [pets, setPets] = useState([]);
  const [radiusKm, setRadiusKm] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [processingSwipe, setProcessingSwipe] = useState(false);
  const [matchModal, setMatchModal] = useState({ open: false, message: '', matchId: null });

  const loadDiscovery = async () => {
    if (!location || !activePet) {
      setPets([]);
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

      setPets(response.pets || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load discovery feed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDiscovery();
  }, [location?.latitude, location?.longitude, activePet?.id, radiusKm]);

  const handleSwipe = async (interactionType, pet) => {
    if (!pet || processingSwipe) {
      return;
    }

    if (!activePet) {
      setError('Create a pet profile and set an active pet first.');
      return;
    }

    setProcessingSwipe(true);

    try {
      const response = await interactWithPet({
        targetPetId: pet.id,
        interactionType,
        actorPetId: activePet.id,
      });

      if (response.matched) {
        setMatchModal({
          open: true,
          message: response.matchMoment?.message || `${activePet.name} and ${pet.name} want to meet.`,
          matchId: response.match?.id || null,
        });
      }

      setPets((prev) => prev.filter((item) => item.id !== pet.id));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to process swipe interaction.');
    } finally {
      setProcessingSwipe(false);
    }
  };

  const topPet = pets[0];

  return (
    <section className="space-y-4">
      <div>
        <h1 className="font-heading text-3xl font-bold text-slateink">Swipe Discovery</h1>
        <p className="text-sm text-slate-500">Right for playdate, left to pass, up to open profile.</p>
      </div>

      {!activePet && <DiscoveryLockedState />}

      {error && <p className="rounded-2xl bg-red-100 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}
      {locationError && <p className="text-sm font-semibold text-red-500">{locationError}</p>}
      {(loading || locationLoading) && <p className="text-sm text-slate-500">Loading discovery feed...</p>}

      <div className="card-soft flex items-center gap-2 p-2">
        {[5, 10, 15, 20].map((radius) => (
          <button
            key={radius}
            type="button"
            onClick={() => setRadiusKm(radius)}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-200 ${
              radiusKm === radius ? 'bg-primary text-white' : 'bg-slate-100 text-slateink'
            }`}
          >
            {radius}km
          </button>
        ))}
      </div>

      {topPet ? (
        <PetSwipeCard
          pet={topPet}
          onSwipe={handleSwipe}
          onOpenProfile={(pet) => navigate(`/pets/${pet.id}`)}
          disabled={processingSwipe}
        />
      ) : (
        !loading && activePet && (
          <div className="card-soft space-y-2 p-4">
            <p className="text-sm text-slate-600">No pets nearby in this area.</p>
            <button
              type="button"
              onClick={() => setRadiusKm((prev) => Math.min(prev + 5, 30))}
              className="btn-secondary w-full"
            >
              Expand search radius
            </button>
          </div>
        )
      )}

      <MatchMomentModal
        open={matchModal.open}
        message={matchModal.message}
        matchId={matchModal.matchId}
        onClose={() => setMatchModal({ open: false, message: '', matchId: null })}
      />
    </section>
  );
};

export default SwipeDiscovery;
