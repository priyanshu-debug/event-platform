import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  ExternalLink,
  Settings,
  Calendar,
  Users,
  CheckCircle2,
  FileEdit,
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const STATUS_BADGE = {
  published: "bg-emerald-100 text-emerald-800",
  draft: "bg-amber-100 text-amber-800",
  closed: "bg-slate-200 text-slate-700",
};

export default function Dashboard() {
  const { org } = useAuth();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  const fetchEvents = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/events");
      setEvents(data.events || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load events");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleStatusChange = async (eventItem, nextStatus) => {
    setUpdatingId(eventItem._id);
    try {
      const { data } = await api.put(`/events/${eventItem._id}`, {
        status: nextStatus,
      });
      setEvents((prev) =>
        prev.map((item) => (item._id === eventItem._id ? data.event : item))
      );
    } catch {
      // keep existing status on failure
    } finally {
      setUpdatingId("");
    }
  };

  const totalEvents = events.length;
  const publishedCount = events.filter((e) => e.status === "published").length;
  const totalRegistered = events.reduce((sum, ev) => {
    const evRegs = (ev.ticketCategories || []).reduce(
      (tSum, t) => tSum + (t.registeredCount || 0),
      0
    );
    return sum + evRegs;
  }, 0);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome, {org?.name || "Organizer"}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create events, customize registration pages, and track participant entries.
          </p>
        </div>

        <Link
          to="/events/new"
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-800 transition"
        >
          <Plus className="w-4 h-4" />
          New Event
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Total Events</span>
            <Calendar className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{totalEvents}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Published Live</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{publishedCount}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Total Registrations</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{totalRegistered}</p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
          Loading your events...
        </div>
      ) : events.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <h2 className="text-lg font-bold text-slate-900">No events created yet</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Launch your first event landing page with custom registration fields and seat limits.
          </p>
          <Link
            to="/events/new"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white px-4 py-2 text-sm font-semibold hover:bg-slate-800"
          >
            <Plus className="w-4 h-4" />
            Create Event
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {events.map((ev) => {
            const booked = (ev.ticketCategories || []).reduce(
              (acc, t) => acc + (t.registeredCount || 0),
              0
            );
            const capacity = (ev.ticketCategories || []).reduce(
              (acc, t) => acc + (t.capacity || 0),
              0
            );

            return (
              <div
                key={ev._id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                          STATUS_BADGE[ev.status] || STATUS_BADGE.draft
                        }`}
                      >
                        {ev.status}
                      </span>
                      <h2 className="text-lg font-bold text-slate-900 mt-1.5">
                        {ev.title}
                      </h2>
                    </div>

                    <select
                      aria-label={`Change status for ${ev.title}`}
                      disabled={updatingId === ev._id}
                      value={ev.status}
                      onChange={(e) => handleStatusChange(ev, e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>

                  <p className="text-xs text-slate-500">
                    {ev.startDate ? new Date(ev.startDate).toLocaleString() : "Date TBD"} •{" "}
                    <span className="capitalize">{ev.mode}</span>
                  </p>

                  <p className="text-xs text-slate-600">
                    Seats booked:{" "}
                    <span className="font-semibold text-slate-900">
                      {booked} / {capacity}
                    </span>
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/events/${ev._id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-800"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      Manage
                    </Link>

                    <Link
                      to={`/events/${ev._id}/edit`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 text-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                      Edit
                    </Link>
                  </div>

                  <a
                    href={`/e/${ev.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    Public Page
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}