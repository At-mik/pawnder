import { useEffect, useState } from 'react';
import DiscoveryLockedState from '../components/DiscoveryLockedState.jsx';
import MatchCard from '../components/MatchCard.jsx';
import { usePet } from '../context/PetContext.jsx';
import { fetchMatches } from '../services/matchService.js';

const Matches = () => {
  const { activePet } = usePet();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activePet) {
      setMatches([]);
      setLoading(false);
      return;
    }

    const loadMatches = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetchMatches();
        setMatches(response.matches || []);
      } catch (requestError) {
        setError('Unable to load matches right now.');
      } finally {
        setLoading(false);
      }
    };

    loadMatches();
  }, [activePet?.id]);

  return (
    <section className="space-y-4">
      <div>
        <h1 className="font-heading text-3xl font-bold text-slateink">Matches</h1>
        <p className="text-sm text-slate-500">Mutual playdate requests.</p>
      </div>

      {!activePet && <DiscoveryLockedState />}

      {loading && <p className="text-sm text-slate-500">Loading matches...</p>}
      {error && <p className="text-sm font-semibold text-red-500">{error}</p>}

      {!loading && !matches.length && activePet && (
        <div className="card-soft p-4 text-sm text-slate-600">No matches yet. Swipe and send playdate requests.</div>
      )}

      <div className="space-y-3">
        {matches.map((match) => (
          <MatchCard key={match.id} match={match} />
        ))}
      </div>
    </section>
  );
};

export default Matches;
