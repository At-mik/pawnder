import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { usePet } from '../context/PetContext.jsx';
import { fetchMyGuardianProfile, updateMyGuardianProfile } from '../services/guardianService.js';
import { fetchMatches } from '../services/matchService.js';
import { fetchPetTimeline } from '../services/petService.js';
import { resolveImageUrl } from '../utils/media.js';

const MAX_BIO_CHARS = 120;

const normalizeHandle = (guardian) => {
  const raw = guardian?.instagram_handle || guardian?.name || 'guardian';
  const cleaned = String(raw)
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '')
    .replace(/^@+/, '');

  return `@${cleaned || 'guardian'}`;
};

const Profile = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const { user } = useAuth();
  const { pets, activePet, setActivePet } = usePet();

  const [guardian, setGuardian] = useState(null);
  const [matches, setMatches] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadProfileData = async () => {
      setError('');

      try {
        const [guardianResponse, matchesResponse, timelineResponse] = await Promise.all([
          fetchMyGuardianProfile(),
          fetchMatches(),
          activePet ? fetchPetTimeline(activePet.id) : Promise.resolve({ timeline: [] }),
        ]);

        setGuardian(guardianResponse.guardian || null);
        setMatches(matchesResponse.matches || []);
        setTimeline(timelineResponse.timeline || []);
      } catch (requestError) {
        setError('Something went wrong');
      }
    };

    loadProfileData();
  }, [activePet?.id]);

  const bio = useMemo(() => {
    const text = guardian?.experience_with_pets || 'Dog guardian in Pawnder community.';
    return String(text).slice(0, MAX_BIO_CHARS);
  }, [guardian?.experience_with_pets]);

  const walksCount = useMemo(
    () =>
      timeline.filter((event) => String(event.activity_type || '').toUpperCase().includes('WALK')).length,
    [timeline],
  );

  const recentWalks = useMemo(
    () =>
      timeline
        .filter((event) => String(event.activity_type || '').toUpperCase().includes('WALK'))
        .slice(0, 3),
    [timeline],
  );

  const recentMatches = useMemo(() => matches.slice(0, 3), [matches]);

  const onTapAvatar = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setSavingAvatar(true);
    setError('');

    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const response = await updateMyGuardianProfile({ profile_photo: dataUrl });
      setGuardian(response.guardian || guardian);
    } catch (requestError) {
      setError('Something went wrong');
    } finally {
      setSavingAvatar(false);
      if (event.target) {
        event.target.value = '';
      }
    }
  };

  return (
    <section className="space-y-4">
      <article className="card-soft space-y-4 p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onTapAvatar} className="relative">
              <img
                src={resolveImageUrl(guardian?.profile_photo, 'https://placehold.co/120x120/1f2937/e5e7eb?text=G')}
                alt={guardian?.name || user?.name || 'Guardian'}
                className="h-16 w-16 rounded-2xl object-cover"
              />
              {savingAvatar && (
                <span className="absolute inset-0 grid place-items-center rounded-2xl bg-black/40 text-[11px] font-semibold text-white">
                  Saving
                </span>
              )}
            </button>
            <div>
              <h1 className="font-heading text-3xl font-bold text-[var(--paw-text)]">{guardian?.name || user?.name || 'Guardian'}</h1>
              <p className="text-sm text-muted">{normalizeHandle(guardian)}</p>
              <p className="text-xs text-muted">{guardian?.city || 'Ahmedabad'}</p>
            </div>
          </div>

          <Link to="/settings" className="btn-secondary px-3 py-2 text-xs" aria-label="Open settings">
            Settings
          </Link>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleAvatarChange}
        />

        <p className="text-sm text-[var(--paw-text)]">{bio}</p>

        <span className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-[var(--paw-text)]">
          {guardian?.verified_status ? 'Verified Guardian' : 'Community Guardian'}
        </span>

        {error && (
          <p className="rounded-2xl border border-red-300/20 bg-red-500/15 px-3 py-2 text-sm font-semibold text-red-100">
            {error}
          </p>
        )}
      </article>

      <article className="card-soft p-4">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Stats</p>
        <div className="grid grid-cols-4 gap-2">
          <div className="rounded-2xl border border-white/10 bg-white/5 px-2 py-2 text-center">
            <p className="text-[11px] text-muted">Pets</p>
            <p className="text-lg font-bold text-[var(--paw-text)]">{pets.length}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-2 py-2 text-center">
            <p className="text-[11px] text-muted">Playdates</p>
            <p className="text-lg font-bold text-[var(--paw-text)]">{guardian?.playdates_count || 0}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-2 py-2 text-center">
            <p className="text-[11px] text-muted">Matches</p>
            <p className="text-lg font-bold text-[var(--paw-text)]">{matches.length}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-2 py-2 text-center">
            <p className="text-[11px] text-muted">Walks</p>
            <p className="text-lg font-bold text-[var(--paw-text)]">{walksCount}</p>
          </div>
        </div>
      </article>

      <article className="card-soft space-y-3 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Activity</p>
        <div className="space-y-2">
          <p className="text-xs text-muted">Recent walks</p>
          {!recentWalks.length && <p className="text-sm text-[var(--paw-text)]">No recent walks</p>}
          {recentWalks.map((event) => (
            <div key={event.id} className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
              <p className="text-sm text-[var(--paw-text)]">{event.description}</p>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <p className="text-xs text-muted">Recent matches</p>
          {!recentMatches.length && <p className="text-sm text-[var(--paw-text)]">No recent matches</p>}
          {recentMatches.map((match) => (
            <div key={match.id} className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
              <p className="text-sm text-[var(--paw-text)]">
                Matched with {match.other_pet?.name || 'a nearby pet'}
              </p>
            </div>
          ))}
        </div>
      </article>

      <article className="card-soft space-y-3 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Pet Access</p>
        {!pets.length && (
          <button type="button" className="btn-primary w-full" onClick={() => navigate('/create-pet')}>
            Create Pet Passport
          </button>
        )}
        <div className="space-y-2">
          {pets.map((pet) => (
            <button
              key={pet.id}
              type="button"
              onClick={() => {
                setActivePet(pet.id);
                navigate(`/pet/${pet.id}`);
              }}
              className="mode-fade flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-left"
            >
              <img
                src={resolveImageUrl(pet.photo_url, 'https://placehold.co/96x96/1f2937/e5e7eb?text=Pet')}
                alt={pet.name}
                className="h-12 w-12 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[var(--paw-text)]">{pet.name}</p>
                <p className="truncate text-xs text-muted">{pet.breed}</p>
              </div>
              {Number(activePet?.id) === Number(pet.id) && (
                <span className="rounded-full bg-[var(--paw-accent)] px-2 py-1 text-[10px] font-semibold text-[#061118]">
                  Active
                </span>
              )}
            </button>
          ))}
        </div>
      </article>
    </section>
  );
};

export default Profile;

