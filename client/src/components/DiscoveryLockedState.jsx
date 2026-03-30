import { Link } from 'react-router-dom';

const DiscoveryLockedState = () => {
  return (
    <div className="card-soft space-y-2 p-4">
      <p className="text-sm text-slate-100">
        Your dog needs a Pawnder Passport 🐾
      </p>
      <p className="text-xs text-slate-300">
        Create your pet profile to start discovering nearby companions.
      </p>
      <Link to="/create-pet" className="btn-primary inline-flex px-4 py-2 text-sm">
        Create Pet Passport
      </Link>
    </div>
  );
};

export default DiscoveryLockedState;
