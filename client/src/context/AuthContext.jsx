import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  fetchCurrentUser,
  loginUser,
  registerUser,
  socialLoginUser,
} from '../services/authService.js';
import { disconnectSocket } from '../services/socket.js';

const TOKEN_KEY = 'pawnder_token';
const USER_KEY = 'pawnder_user';

const AuthContext = createContext(null);

const getStoredUser = () => {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch (error) {
    return null;
  }
};

const normalizeSessionPayload = (payload) => {
  const token = payload?.token || null;
  const guardian = payload?.guardian || payload?.user?.guardian || null;

  const user = payload?.user
    ? {
        ...payload.user,
        guardian: payload.user.guardian || guardian || null,
      }
    : guardian
      ? {
          id: guardian.user_id || guardian.guardian_id,
          name: guardian.name,
          email: guardian.email || null,
          guardian,
        }
      : null;

  return { token, user };
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(getStoredUser());
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const persistSession = (payload) => {
    const { user: nextUser, token: nextToken } = normalizeSessionPayload(payload);

    if (!nextToken || !nextUser) {
      throw new Error('Invalid session payload.');
    }

    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  };

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem('pawnder_active_pet');
    disconnectSocket();
    setToken(null);
    setUser(null);
  }, []);

  const login = async (payload) => {
    setLoading(true);
    try {
      const data = await loginUser(payload);
      persistSession(data);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload) => {
    setLoading(true);
    try {
      const data = await registerUser(payload);
      persistSession(data);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const socialLogin = async (payload) => {
    setLoading(true);
    try {
      const data = await socialLoginUser(payload);
      persistSession(data);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    clearSession();
  };

  useEffect(() => {
    if (!token) {
      setInitializing(false);
      return;
    }

    let mounted = true;

    const validateSession = async () => {
      setInitializing(true);

      try {
        const response = await fetchCurrentUser();
        if (mounted && response?.user) {
          localStorage.setItem(USER_KEY, JSON.stringify(response.user));
          setUser(response.user);
        }
      } catch (error) {
        if (mounted) {
          clearSession();
          sessionStorage.setItem('pawnder_session_notice', 'Session expired. Please login again.');
        }
      } finally {
        if (mounted) {
          setInitializing(false);
        }
      }
    };

    validateSession();

    return () => {
      mounted = false;
    };
  }, [token, clearSession]);

  useEffect(() => {
    const handleSessionExpired = () => {
      clearSession();
    };

    window.addEventListener('pawnder:session-expired', handleSessionExpired);
    return () => window.removeEventListener('pawnder:session-expired', handleSessionExpired);
  }, [clearSession]);

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      initializing,
      isAuthenticated: Boolean(token),
      login,
      socialLogin,
      register,
      logout,
    }),
    [token, user, loading, initializing],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
};
