import { formatDistanceToNow } from 'date-fns';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DiscoveryLockedState from '../components/DiscoveryLockedState.jsx';
import MatchMomentModal from '../components/MatchMomentModal.jsx';
import { usePet } from '../context/PetContext.jsx';
import useGeolocation from '../hooks/useGeolocation.js';
import { fetchCrossedPets, interactWithPet } from '../services/petService.js';
import { resolveImageUrl } from '../utils/media.js';

const formatDistance = (distanceMeters) => {
  if (distanceMeters === null || distanceMeters === undefined) {
    return 'Nearby';
  }

  if (distanceMeters < 1000) {
    return `${Math.round(distanceMeters)} m`;
  }

  return `${(distanceMeters / 1000).toFixed(1)} km`;
};

const CrossPathsFeed = () => {
  const navigate = useNavigate();
  const { activePet } = usePet();
  const { location } = useGeolocation();

  const [feed, setFeed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [matchModal, setMatchModal] = useState({ open: false, message: '', matchId: null });

  const actorPetId = activePet?.id;

  const loadCrossPaths = async () => {
    if (!actorPetId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetchCrossedPets({
        latitude: location?.latitude,
        longitude: location?.longitude,
        actorPetId,
      });

      setFeed(response.feed || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load cross-path feed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCrossPaths();
  }, [actorPetId, location?.latitude, location?.longitude]);

  const handleInteract = async (item, interactionType) => {
    if (!actorPetId) {
      setError('Select an active pet to continue.');
      return;
    }

    try {
      const response = await interactWithPet({
        targetPetId: item.pet.id,
        interactionType,
        actorPetId,
      });

      if (response.matched) {
        setMatchModal({
          open: true,
          message: response.matchMoment?.message || `${activePet?.name} and ${item.pet.name} want to meet.`,
          matchId: response.match?.id || null,
        });
      }

      setFeed((prev) => prev.filter((entry) => entry.pet.id !== item.pet.id));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Interaction failed.');
    }
  };

  const feedCountText = useMemo(() => {
    if (!feed.length) {
      return 'No crossings yet today';
    }

    return `${feed.length} crossings today`;
  }, [feed.length]);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-heading text-3xl font-bold text-slateink">Crossed Paths</h1>
          <p className="text-sm text-slate-500">{feedCountText}</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => navigate('/discover')} className="btn-primary px-3 py-2 text-xs">
            Swipe
          </button>
          <button type="button" onClick={loadCrossPaths} className="btn-secondary px-3 py-2 text-xs">
            Refresh
          </button>
        </div>
      </div>

      {!activePet && (
        <DiscoveryLockedState />
      )}

      {loading && <p className="text-sm text-slate-500">Loading crossings...</p>}
      {error && <p className="rounded-2xl bg-red-100 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}

      {!loading && !feed.length && activePet && (
        <div className="card-soft space-y-2 p-4">
          <p className="text-sm text-slate-600">No crossings found yet. Keep walking with location enabled.</p>
          <button type="button" className="btn-primary" onClick={() => navigate('/map')}>
            Open map discovery
          </button>
        </div>
      )}

      <div className="space-y-3">
        {feed.map((item) => (
          <article key={item.cross_path_id} className="card-soft space-y-3 p-3">
            <div className="flex items-center gap-3">
              <img
                src={resolveImageUrl(item.pet.photo_url, 'https://placehold.co/160x160/e2e8f0/1e293b?text=Pet')}
                alt={item.pet.name}
                className="h-16 w-16 rounded-2xl object-cover"
              />

              <div className="min-w-0 flex-1">
                <p className="font-heading text-2xl text-slateink">{item.pet.name}</p>
                <p className="text-xs text-slate-600">{item.pet.breed}</p>
                <p className="text-xs text-slate-500">
                  {item.encounter.name} • {formatDistance(item.distance_m)} away
                </p>
                <p className="text-[11px] text-slate-400">
                  {formatDistanceToNow(new Date(item.encounter.timestamp), { addSuffix: true })}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn-primary" onClick={() => handleInteract(item, 'LIKE')}>
                Send playdate
              </button>
              <button type="button" className="btn-secondary" onClick={() => handleInteract(item, 'PASS')}>
                Ignore
              </button>
            </div>
          </article>
        ))}
      </div>

      <MatchMomentModal
        open={matchModal.open}
        message={matchModal.message}
        matchId={matchModal.matchId}
        onClose={() => setMatchModal({ open: false, message: '', matchId: null })}
      />
    </section>
  );
};

export default CrossPathsFeed;
