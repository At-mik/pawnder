import { Link } from 'react-router-dom';
import { resolveImageUrl } from '../utils/media.js';

const MatchCard = ({ match }) => {
  const pet = match.other_pet;

  return (
    <Link to={`/chat/${match.id}`} className="card-soft flex items-center gap-3 p-3 hover:-translate-y-0.5">
      <img
        src={resolveImageUrl(pet.photo_url, 'https://placehold.co/200x200/e2e8f0/1e293b?text=Pet')}
        alt={pet.name}
        className="h-14 w-14 rounded-2xl object-cover"
      />

      <div className="min-w-0 flex-1">
        <p className="truncate font-heading text-xl text-slateink">{pet.name}</p>
        <p className="truncate text-xs text-slate-500">Owner: {pet.owner.name}</p>
      </div>

      <div className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-semibold text-primary">Chat</div>
    </Link>
  );
};

export default MatchCard;
