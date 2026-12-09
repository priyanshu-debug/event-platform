import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

function ProtectedRoute({ children }) {
  const { org, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-600 text-sm">
        Loading session...
      </div>
    );
  }

  if (!org) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function Placeholder({ title }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-8">
      <div className="max-w-4xl mx-auto rounded-xl border bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-slate-600 mt-2">Ready to build.</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          <Route
            path="<Dashboard/>"
            element={
              <ProtectedRoute>
                <Placeholder title="Organization Dashboard" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/new"
            element={
              <ProtectedRoute>
                <Placeholder title="Create Event & Builder" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id/manage"
            element={
              <ProtectedRoute>
                <Placeholder title="Event Management" />
              </ProtectedRoute>
            }
          />

          <Route path="/event/:slug" element={<Placeholder title="Public Event Page" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}