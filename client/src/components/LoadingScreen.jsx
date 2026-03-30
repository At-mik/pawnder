const LoadingScreen = ({ message = 'Loading Pawnder...' }) => {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="card-soft flex w-full max-w-sm flex-col items-center gap-4 p-6 text-center">
        <img src="/pawnder-logo.png" alt="Pawnder" className="logo-glow h-16 w-16 rounded-2xl" />
        <p className="font-heading text-3xl font-bold gradient-text">Pawnder</p>
        <p className="text-sm text-slate-200">{message}</p>
      </div>
    </div>
  );
};

export default LoadingScreen;
