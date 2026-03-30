import { Link, Navigate } from 'react-router-dom';
import LoadingScreen from '../components/LoadingScreen.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const Landing = () => {
  const { isAuthenticated, initializing } = useAuth();

  if (initializing) {
    return <LoadingScreen message="Preparing Pawnder..." />;
  }

  if (isAuthenticated) {
    return <Navigate to="/cross-paths" replace />;
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-between px-5 py-10">
      <div className="space-y-5">
        <div className="inline-flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 px-3 py-2 backdrop-blur">
          <img src="/pawnder-logo.png" alt="Pawnder logo" className="logo-glow h-10 w-10 rounded-xl" />
          <span className="font-heading text-2xl font-extrabold gradient-text">Pawnder</span>
        </div>

        <h1 className="font-heading text-5xl leading-tight text-white">
          Your dog&apos;s <span className="gradient-text">digital passport</span> and playdate world.
        </h1>
        <p className="text-sm text-slate-200">
          Create your pet passport, discover nearby companions, and plan real walks with trusted guardians.
        </p>
      </div>

      <div className="card-soft mt-8 space-y-3 p-4">
        <Link to="/register" className="btn-primary block w-full text-center">
          Get started
        </Link>
        <Link to="/login" className="btn-secondary block w-full text-center">
          I already have an account
        </Link>
      </div>
    </div>
  );
};

export default Landing;
