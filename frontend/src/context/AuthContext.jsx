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
  loginCustomer,
  logoutCustomer,
  registerCustomer,
} from '../services/authService.js';
import { AUTH_TOKEN_KEY } from '../services/authStorage.js';

const AuthContext = createContext(null);

function readStoredToken() {
  try {
    return { token: window.localStorage.getItem(AUTH_TOKEN_KEY) || '', error: '' };
  } catch {
    return { token: '', error: 'Browser storage is unavailable. Sign-in cannot be persisted on this device.' };
  }
}

function responseMessage(error) {
  return error.response?.data?.message || error.message || 'The request could not be completed.';
}

export function AuthProvider({ children }) {
  const [initialSession] = useState(readStoredToken);
  const [token, setToken] = useState(initialSession.token);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(initialSession.token));
  const [authError, setAuthError] = useState(initialSession.error);

  useEffect(() => {
    if (!initialSession.token) return undefined;

    let active = true;
    fetchCurrentUser()
      .then((response) => {
        if (active) setUser(response.user);
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 401) {
          try {
            window.localStorage.removeItem(AUTH_TOKEN_KEY);
          } catch {
            setAuthError('Your saved session expired, and browser storage could not be cleared.');
          }
          setToken('');
          setUser(null);
          return;
        }
        setAuthError(responseMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialSession]);

  const establishSession = useCallback((response) => {
    if (typeof response.token !== 'string' || !response.token || !response.user) {
      throw new Error('The server returned an invalid sign-in response.');
    }

    try {
      window.localStorage.setItem(AUTH_TOKEN_KEY, response.token);
    } catch {
      throw new Error('Browser storage is unavailable. Your sign-in could not be saved.');
    }

    setToken(response.token);
    setUser(response.user);
    setAuthError('');
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await loginCustomer(credentials);
    establishSession(response);
    return response.user;
  }, [establishSession]);

  const register = useCallback(async (details) => {
    const response = await registerCustomer(details);
    establishSession(response);
    return response.user;
  }, [establishSession]);

  const logout = useCallback(async () => {
    await logoutCustomer();

    try {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    } catch {
      setToken('');
      setUser(null);
      throw new Error('You are signed out for this session, but browser storage could not be cleared.');
    }

    setToken('');
    setUser(null);
    setAuthError('');
  }, []);

  const value = useMemo(() => ({
    user,
    token,
    loading,
    authError,
    login,
    register,
    logout,
  }), [user, token, loading, authError, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider.');
  return context;
}
