import { NavLink, Outlet } from 'react-router-dom';
import { usePet } from '../context/PetContext.jsx';

const navItems = [
  { to: '/cross-paths', label: 'Discovery', icon: '🐾' },
  { to: '/map', label: 'Map', icon: '🗺️' },
  { to: '/matches', label: 'Matches', icon: '💬' },
  { to: '/profile', label: 'Profile', icon: '👤' },
];

const Layout = () => {
  const { activePet } = usePet();

  return (
    <div className="mode-fade mx-auto flex min-h-screen w-full max-w-xl flex-col bg-transparent pb-20">
      <header className="surface-layer mode-fade sticky top-0 z-20 border-b border-white/10 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <img src="/pawnder-logo.png" alt="Pawnder logo" className="logo-glow h-9 w-9 rounded-xl" />
            <div>
              <p className="font-heading text-3xl font-extrabold leading-none gradient-text">Pawnder</p>
              <p className="text-[11px] text-muted">Dogs you crossed paths with today</p>
            </div>
          </div>

          {activePet ? (
            <div className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-[var(--paw-text)]">
              {activePet.name}
            </div>
          ) : (
            <NavLink to="/create-pet" className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-[var(--paw-text)]">
              Add Pet
            </NavLink>
          )}
        </div>
      </header>

      <main className="page-enter flex-1 px-4 py-4">
        <Outlet />
      </main>

      <nav className="surface-layer mode-fade fixed bottom-0 left-0 right-0 z-30 mx-auto flex w-full max-w-xl items-center justify-around border-t border-white/10 px-2 py-2 backdrop-blur">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `mode-fade flex min-w-14 flex-col items-center rounded-xl px-2 py-1 text-[11px] ${
                isActive ? 'bg-white/15 text-[var(--paw-text)]' : 'text-muted hover:bg-white/10'
              }`
            }
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-[10px]">
              {item.icon}
            </span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default Layout;
