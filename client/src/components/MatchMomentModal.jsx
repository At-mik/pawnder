import { Link } from 'react-router-dom';

const MatchMomentModal = ({ open, message, matchId, onClose }) => {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 px-4">
      <div className="card-soft w-full max-w-sm space-y-4 p-5">
        <p className="font-heading text-3xl text-primary">It is a match!</p>
        <p className="text-sm text-slate-600">{message}</p>

        <div className="grid grid-cols-2 gap-2">
          {matchId ? (
            <Link to={`/chat/${matchId}`} className="btn-primary text-center" onClick={onClose}>
              Start chat
            </Link>
          ) : (
            <button type="button" className="btn-primary" onClick={onClose}>
              Start chat
            </button>
          )}
          <button type="button" className="btn-secondary" onClick={onClose}>
            Plan walk
          </button>
        </div>
      </div>
    </div>
  );
};

export default MatchMomentModal;
