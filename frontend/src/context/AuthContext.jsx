import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  clearAuthTokens,
  getStoredAccessToken,
  getStoredRefreshToken,
  storeAuthTokens,
} from "../services/api";
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "../services/authService";

const AuthContext = createContext({
  user: null,
  loading: true,
  isAuthenticated: false,
  isAdmin: false,
  isCustomer: false,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
  setUser: () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredAccessToken()));

  const refreshUser = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    setLoading(true);
    try {
      const me = await fetchCurrentUser();
      setUser(me);
      return me;
    } catch {
      clearAuthTokens();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const onExpired = () => {
      clearAuthTokens();
      setUser(null);
      setLoading(false);
    };
    window.addEventListener("rentsure:auth-expired", onExpired);
    return () => window.removeEventListener("rentsure:auth-expired", onExpired);
  }, []);

  const login = useCallback(async (credentials) => {
    const resp = await loginUser(credentials);
    const { user: loggedUser, access_token, refresh_token } = resp.data;
    storeAuthTokens(access_token, refresh_token);
    setUser(loggedUser);
    return loggedUser;
  }, []);

  const register = useCallback(async (payload) => {
    const resp = await registerUser(payload);
    const { user: newUser, access_token, refresh_token } = resp.data;
    storeAuthTokens(access_token, refresh_token);
    setUser(newUser);
    return newUser;
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = getStoredRefreshToken();
    try {
      if (getStoredAccessToken()) {
        await logoutUser(refreshToken);
      }
    } catch {
      // Clear local session even if server token already expired
    } finally {
      clearAuthTokens();
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === "admin",
        isCustomer: user?.role === "customer",
        login,
        register,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
