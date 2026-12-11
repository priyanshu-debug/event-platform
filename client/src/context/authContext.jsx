import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setOrg(null);
      setLoading(false);
      return;
    }

    try {
      const { data } = await api.get("/auth/me");
      setOrg(data.organization || null);
    } catch {
      localStorage.removeItem("token");
      setOrg(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMe();
  }, []);

  const login = async (credentials) => {
    const { data } = await api.post("/auth/login", credentials);
    if (data.token) {
      localStorage.setItem("token", data.token);
    }
    setOrg(data.organization);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    if (data.token) {
      localStorage.setItem("token", data.token);
    }
    setOrg(data.organization);
    return data;
  };

  const logout = () => {
    localStorage.removeItem("token");
    setOrg(null);
  };

  return (
    <AuthContext.Provider
      value={{ org, setOrg, loading, login, register, logout, refreshOrg: fetchMe }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}