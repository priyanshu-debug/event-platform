import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Calendar, Users, ExternalLink, Settings, LogOut } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const statusBadge = {
  draft: "bg-amber-100 text-amber-800",
  published: "bg-emerald-100 text-emerald-800",
  closed: "bg-slate-200 text-slate-700",
  cancelled: "bg-rose-100 text-rose-800",
};

export default function Dashboard() {
  const { org, logout } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState({
    stats: {
      totalEvents: 0,
      activeEvents: 0,
      totalRegistrations: 0,
      upcomingEvents: 0,
      pastEvents: 0,
    },
    events: [],
    recentRegistrations: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get("/events/dashboard");
        setData(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const { stats, events, recentRegistrations } = data;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">{org?.name || "Organization Dashboard"}</h1>
            <p className="text-xs text-slate-500">{org?.email}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/events/new"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 text-white px-4 py-2 text-sm font-medium hover:bg-slate-800"
            >
              <Plus className="w-4 h-4" />
              Create Event
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { label: "Total Events", value: stats.totalEvents },
            { label: "Active (Published)", value: stats.activeEvents },
            { label: "Total Registrations", value: stats.totalRegistrations },
            { label: "Upcoming Events", value: stats.upcomingEvents },
            { label: "Past Events", value: stats.pastEvents },
          ].map((card) => (
            <div
              key={card.label}
              className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs"
            >
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
              <p className="text-2xl font-bold mt-1">
                {loading ? "..." : card.value}
              </p>
            </div>
          ))}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Calendar className="w-5 h-5 text-slate-600" />
                Your Events
              </h2>
              <span className="text-xs text-slate-500">{events.length} total</span>
            </div>

            {loading ? (
              <p className="text-sm text-slate-500 py-6">Loading events...</p>
            ) : events.length === 0 ? (
              <div className="text-center py-10 border border-dashed border-slate-200 rounded-xl">
                <p className="text-slate-600 text-sm">No events created yet.</p>
                <Link
                  to="/events/new"
                  className="inline-flex items-center gap-1.5 mt-3 rounded-lg bg-slate-900 text-white px-4 py-2 text-sm font-medium"
                >
                  <Plus className="w-4 h-4" />
                  Create your first event
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {events.map((ev) => (
                  <div
                    key={ev._id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h3 className="font-semibold text-slate-900">{ev.title}</h3>
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-medium capitalize ${
                            statusBadge[ev.status] || "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {ev.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {new Date(ev.startDate).toLocaleDateString()} • {ev.mode.toUpperCase()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        to={`/event/${ev.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Public Page
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                      <Link
                        to={`/events/${ev._id}/manage`}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        <Settings className="w-3.5 h-3.5" />
                        Manage
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Users className="w-5 h-5 text-slate-600" />
              Recent Registrations
            </h2>

            {loading ? (
              <p className="text-sm text-slate-500 py-6">Loading...</p>
            ) : recentRegistrations.length === 0 ? (
              <p className="text-sm text-slate-500 py-6">No registrations yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentRegistrations.map((reg) => (
                  <li key={reg._id} className="py-3">
                    <p className="text-sm font-medium text-slate-900">{reg.participantName}</p>
                    <p className="text-xs text-slate-500">{reg.participantEmail}</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {reg.event?.title || "Event"} •{" "}
                      <span className="font-mono">{reg.registrationId}</span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}