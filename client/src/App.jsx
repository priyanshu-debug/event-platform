import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadOrg = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setOrg(null);
      setLoading(false);
      return;
    }

    try {
      const { data } = await api.get("/auth/me");
      setOrg(data.organization);
    } catch {
      localStorage.removeItem("token");
      setOrg(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrg();
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("token", data.token);
    setOrg(data.organization);
    return data.organization;
  };

  const register = async (formData) => {
    const { data } = await api.post("/auth/register", formData);
    localStorage.setItem("token", data.token);
    setOrg(data.organization);
    return data.organization;
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Ignore network errors when clearing client session
    }
    localStorage.removeItem("token");
    setOrg(null);
  };

  return (
    <AuthContext.Provider
      value={{
        org,
        loading,
        login,
        register,
        logout,
        refreshOrg: loadOrg,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};