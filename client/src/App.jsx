import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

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
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Placeholder title="Organization Login" />} />
        <Route path="/signup" element={<Placeholder title="Organization Sign Up" />} />
        <Route path="/dashboard" element={<Placeholder title="Organization Dashboard" />} />
        <Route path="/events/new" element={<Placeholder title="Create Event & Builder" />} />
        <Route path="/events/:id/manage" element={<Placeholder title="Event Management" />} />
        <Route path="/event/:slug" element={<Placeholder title="Public Event Page" />} />
      </Routes>
    </BrowserRouter>
  );
}