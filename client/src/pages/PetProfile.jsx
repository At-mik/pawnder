import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import MatchMomentModal from '../components/MatchMomentModal.jsx';
import PetCarousel from '../components/PetCarousel.jsx';
import { usePet } from '../context/PetContext.jsx';
import { fetchKnowledgeResources } from '../services/knowledgeService.js';
import {
  fetchPetById,
  fetchPetHealth,
  fetchPetPassport,
  fetchPetTimeline,
  interactWithPet,
} from '../services/petService.js';
import { resolveImageUrl } from '../utils/media.js';

const PetProfile = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { petId } = useParams();
  const { activePet, pets } = usePet();

  const [pet, setPet] = useState(null);
  const [passport, setPassport] = useState(null);
  const [knowledge, setKnowledge] = useState([]);
  const [petHealth, setPetHealth] = useState(null);
  const [petTimeline, setPetTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [feedback, setFeedback] = useState('');
  const [matchModal, setMatchModal] = useState({ open: false, message: '', matchId: null });
  const isOwnedPet = useMemo(
    () => pets.some((ownedPet) => String(ownedPet.id) === String(petId)),
    [pets, petId],
  );

  useEffect(() => {
    const locationToast = location.state?.toast;
    const sessionToast = sessionStorage.getItem('pawnder_toast');
    const nextToast = locationToast || sessionToast;

    if (nextToast) {
      setToast(nextToast);
      sessionStorage.removeItem('pawnder_toast');
      const timeoutId = setTimeout(() => setToast(''), 2600);
      return () => clearTimeout(timeoutId);
    }

    return undefined;
  }, [location.state]);

  useEffect(() => {
    const loadPet = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetchPetById(petId);
        const nextPet = response.pet;
        setPet(nextPet);

        const [passportResponse, knowledgeResponse, ownerHealthResponse, ownerTimelineResponse] =
          await Promise.all([
            fetchPetPassport(petId),
            fetchKnowledgeResources({ breed: nextPet?.breed }),
            isOwnedPet ? fetchPetHealth(petId) : Promise.resolve(null),
            isOwnedPet ? fetchPetTimeline(petId) : Promise.resolve(null),
          ]);

        setPassport(passportResponse.passport || null);
        setKnowledge((knowledgeResponse.resources || []).slice(0, 4));
        setPetHealth(ownerHealthResponse?.health || null);
        setPetTimeline(ownerTimelineResponse?.timeline || []);
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Unable to load pet profile.');
      } finally {
        setLoading(false);
      }
    };

    loadPet();
  }, [petId, isOwnedPet]);

  const photos = useMemo(() => {
    if (!pet) {
      return [];
    }

    const urls = Array.isArray(pet.photo_urls) ? pet.photo_urls : [];

    if (urls.length) {
      return urls.map((url) => resolveImageUrl(url, 'https://placehold.co/800x800/e2e8f0/1e293b?text=Pet'));
    }

    return [resolveImageUrl(pet.photo_url, 'https://placehold.co/800x800/e2e8f0/1e293b?text=Pet')];
  }, [pet]);

  const handleLikePet = async () => {
    if (!pet || !activePet) {
      return;
    }

    setFeedback('');

    try {
      const response = await interactWithPet({
        targetPetId: pet.id,
        interactionType: 'LIKE',
        actorPetId: activePet.id,
      });

      if (response.matched) {
        setMatchModal({
          open: true,
          message: response.matchMoment?.message || `${activePet.name} and ${pet.name} want to meet.`,
          matchId: response.match?.id || null,
        });
      } else {
        setFeedback(`You liked ${pet.name}. Waiting for a mutual like.`);
      }
    } catch (requestError) {
      setFeedback(requestError.response?.data?.message || 'Unable to like this pet.');
    }
  };

  if (loading) {
    return <p className="text-sm text-slate-500">Loading pet profile...</p>;
  }

  if (error || !pet) {
    return <p className="text-sm font-semibold text-red-500">{error || 'Pet not found.'}</p>;
  }

  return (
    <section className="space-y-4">
      {toast && (
        <p className="rounded-2xl border border-emerald-400/30 bg-emerald-500/20 px-3 py-2 text-sm font-semibold text-emerald-100">
          {toast}
        </p>
      )}

      <PetCarousel photos={photos} />

      <article className="card-soft space-y-2 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Identity</p>
        <div className="flex items-end justify-between gap-3">
          <h1 className="font-heading text-4xl font-bold text-slateink">
            {pet.name}, {pet.age}
          </h1>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-primary">{pet.breed}</span>
        </div>

        <div className="rounded-2xl bg-blue-50/70 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Pet Passport</p>
          <p className="text-sm font-bold text-slateink">{passport?.passport_id || pet.passport_id || 'Pending'}</p>
          <p className="text-xs text-slate-500">
            Guardian: {passport?.guardian_label || (pet.guardian?.verified ? 'Verified' : 'Community')}
          </p>
        </div>

        <p className="text-sm text-slate-700">{pet.bio || 'No bio yet.'}</p>

        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Personality</p>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-slate-50 px-3 py-2">
            <p className="text-[11px] uppercase tracking-wide text-slate-500">Mood Indicator</p>
            <p className="text-sm font-semibold text-slateink">{pet.mood || 'Calm'}</p>
          </div>
          <div className="rounded-xl bg-slate-50 px-3 py-2">
            <p className="text-[11px] uppercase tracking-wide text-slate-500">Temperament</p>
            <p className="text-sm font-semibold text-slateink">{pet.temperament || 'Friendly'}</p>
          </div>
        </div>

        {Array.isArray(pet.personality_tags) && pet.personality_tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {pet.personality_tags.map((tag) => (
              <span key={tag} className="rounded-full bg-yellow-100 px-2 py-1 text-[11px] font-semibold text-slateink">
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="rounded-2xl bg-slate-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Owner</p>
          <p className="text-sm font-semibold text-slateink">{pet.owner_name}</p>
          <p className="text-xs text-slate-500">
            Guardian: {pet.guardian?.verified ? 'Verified' : 'Community'}
          </p>
        </div>

        {feedback && <p className="rounded-xl bg-blue-50 px-3 py-2 text-sm text-primary">{feedback}</p>}

        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={handleLikePet} className="btn-primary">
            Send Playdate
          </button>
          <button type="button" onClick={() => navigate('/matches')} className="btn-secondary">
            Open Chats
          </button>
        </div>
      </article>

      {isOwnedPet && (
        <article className="card-soft space-y-2 p-4">
          <h2 className="font-heading text-2xl text-slateink">Health Record</h2>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-slate-50 px-3 py-2">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">Vaccination</p>
              <p className="text-sm font-semibold text-slateink">{petHealth?.vaccination_status || 'Not updated'}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 px-3 py-2">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">Weight</p>
              <p className="text-sm font-semibold text-slateink">
                {petHealth?.weight_kg || pet.weight_kg || '--'} kg
              </p>
            </div>
          </div>
          <p className="rounded-xl bg-blue-50 px-3 py-2 text-xs text-primary">
            This record is for tracking only and is not medical advice.
          </p>
        </article>
      )}

      {isOwnedPet && (
        <article className="card-soft space-y-2 p-4">
          <h2 className="font-heading text-2xl text-slateink">Activity Timeline</h2>
          {!petTimeline.length && <p className="text-sm text-slate-500">No recent activity yet.</p>}
          <div className="space-y-2">
            {petTimeline.slice(0, 8).map((event) => (
              <div key={event.id} className="rounded-2xl bg-slate-50 px-3 py-2">
                <p className="text-sm text-slateink">{event.description}</p>
                <p className="text-[11px] text-slate-500">{new Date(event.created_at).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </article>
      )}

      <article className="card-soft space-y-2 p-4">
        <h2 className="font-heading text-2xl text-slateink">Breed Knowledge</h2>
        {!knowledge.length && <p className="text-sm text-slate-500">No breed resources available yet.</p>}
        <div className="space-y-2">
          {knowledge.map((resource) => (
            <div key={resource.id} className="rounded-2xl bg-slate-50 px-3 py-2">
              <p className="text-sm font-semibold text-slateink">{resource.title}</p>
              <p className="text-xs text-slate-500">{resource.content}</p>
            </div>
          ))}
        </div>
      </article>

      <MatchMomentModal
        open={matchModal.open}
        message={matchModal.message}
        matchId={matchModal.matchId}
        onClose={() => setMatchModal({ open: false, message: '', matchId: null })}
      />
    </section>
  );
};

export default PetProfile;
