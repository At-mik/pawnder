import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const MODE_KEY = 'pawnder_mode';

const ModeContext = createContext(null);

const getInitialMode = () => {
  const storedMode = localStorage.getItem(MODE_KEY);
  return storedMode === 'pet' ? 'pet' : 'guardian';
};

export const ModeProvider = ({ children }) => {
  const [mode, setMode] = useState(getInitialMode);

  useEffect(() => {
    localStorage.setItem(MODE_KEY, mode);
    document.body.dataset.mode = mode;
  }, [mode]);

  const value = useMemo(
    () => ({
      mode,
      isPetMode: mode === 'pet',
      isGuardianMode: mode === 'guardian',
      setMode: (nextMode) => setMode(nextMode === 'pet' ? 'pet' : 'guardian'),
      toggleMode: () => setMode((previous) => (previous === 'guardian' ? 'pet' : 'guardian')),
    }),
    [mode],
  );

  return <ModeContext.Provider value={value}>{children}</ModeContext.Provider>;
};

export const useMode = () => {
  const context = useContext(ModeContext);

  if (!context) {
    throw new Error('useMode must be used inside ModeProvider');
  }

  return context;
};

