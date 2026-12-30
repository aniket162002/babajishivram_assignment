import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import api, { setSessionRevokedHandler } from '../api/client';
import { detectBrowserTimeZone } from '../utils/timezones';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('ep_token'));
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('ep_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [timezone, setTimezoneState] = useState(
    () => localStorage.getItem('ep_timezone') || detectBrowserTimeZone()
  );
  const [loading, setLoading] = useState(Boolean(token));
  const [logoutReason, setLogoutReason] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);

  const socketRef = useRef(null);

  const clearAuth = useCallback((reason = null) => {
    localStorage.removeItem('ep_token');
    localStorage.removeItem('ep_user');
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setSocketConnected(false);
    setToken(null);
    setUser(null);
    if (reason) {
      setLogoutReason(reason);
    }
  }, []);

  // Wire HTTP 401 SESSION_REVOKED interceptor
  useEffect(() => {
    setSessionRevokedHandler((message) => {
      clearAuth(message);
    });
    return () => setSessionRevokedHandler(null);
  }, [clearAuth]);

  // Verify stored token on initial mount
  useEffect(() => {
    let active = true;
    async function verifySession() {
      if (!token) {
        if (active) setLoading(false);
        return;
      }
      try {
        const res = await api.get('/auth/me');
        if (active && res.data?.user) {
          setUser(res.data.user);
          localStorage.setItem('ep_user', JSON.stringify(res.data.user));
        }
      } catch (err) {
        if (active) {
          const code = err.response?.data?.code;
          const msg =
            code === 'SESSION_REVOKED'
              ? err.response?.data?.message
              : null;
          clearAuth(msg);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    verifySession();
    return () => {
      active = false;
    };
  }, [token, clearAuth]);

  // Connect Socket.IO for real-time single-session logout notifications
  useEffect(() => {
    if (!token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocketConnected(false);
      return;
    }

    const socket = io({
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('session:revoked', (payload) => {
      clearAuth(
        payload?.message ||
          'You have logged in from another browser or device, so you have been logged out from here.'
      );
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, clearAuth]);

  const login = async (username, password, tzOverride) => {
    const selectedTz = tzOverride || timezone;
    const res = await api.post('/auth/login', {
      username,
      password,
      timezone: selectedTz,
    });
    const { token: newToken, user: loggedInUser } = res.data;
    localStorage.setItem('ep_token', newToken);
    localStorage.setItem('ep_user', JSON.stringify(loggedInUser));
    localStorage.setItem('ep_timezone', selectedTz);
    setLogoutReason(null);
    setToken(newToken);
    setUser(loggedInUser);
    setTimezoneState(selectedTz);
    return res.data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors during logout
    } finally {
      clearAuth(null);
    }
  };

  const updateTimezone = async (newTz) => {
    setTimezoneState(newTz);
    localStorage.setItem('ep_timezone', newTz);
    if (token) {
      try {
        const res = await api.patch('/auth/timezone', { timezone: newTz });
        if (res.data?.user) {
          setUser(res.data.user);
          localStorage.setItem('ep_user', JSON.stringify(res.data.user));
        }
      } catch {
        // Local timezone still updates for display
      }
    }
  };

  const dismissLogoutReason = () => setLogoutReason(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        timezone,
        loading,
        logoutReason,
        socketConnected,
        login,
        logout,
        updateTimezone,
        dismissLogoutReason,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
