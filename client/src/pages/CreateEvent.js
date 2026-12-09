import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function CreateEvent() {
  const { org } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    category: "Tech & Innovation",
    mode: "offline",
    venueOrLink: "",
    startDate: "",
    endDate: "",
    registrationDeadline: "",
    contactEmail: org?.email || "",
    contactPhone: org?.phone || "",
    bannerUrl: "",
    logoUrl: org?.logoUrl || "",
    status: "draft",
  });

  const [tickets, setTickets] = useState([
    { name: "General Admission", description: "Standard free entry", capacity: 100 },
  ]);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleTicketChange = (index, field, value) => {
    setTickets((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const addTicket = () => {
    setTickets((prev) => [
      ...prev,
      { name: "", description: "", capacity: 50 },
    ]);
  };

  const removeTicket = (index) => {
    if (tickets.length === 1) return;
    setTickets((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const validTickets = tickets
        .filter((t) => t.name.trim())
        .map((t) => ({
          ...t,
          capacity: Math.max(1, Number(t.capacity) || 1),
        }));

      const { data } = await api.post("/events", {
        ...form,
        ticketCategories: validTickets,
      });

      navigate(`/events/${data.event._id}/manage`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create event");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
          <span className="text-xs text-slate-500">Step 1 of 2: Event Setup</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
          <h1 className="text-2xl font-bold">Create New Event</h1>
          <p className="text-sm text-slate-600 mt-1">
            Fill in basic event details. Next, you can customize the landing page and registration form.
          </p>

          {error && (
            <div className="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Event Title *
                </label>
                <input
                  type="text"
                  name="title"
                  required
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. National Hackathon 2026"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  <option>Tech & Innovation</option>
                  <option>Workshop & Bootcamp</option>
                  <option>Cultural & Fest</option>
                  <option>Business & Startup</option>
                  <option>Seminar & Talk</option>
                  <option>General</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Event Mode *</label>
                <select
                  name="mode"
                  value={form.mode}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  <option value="offline">Offline (In-Person)</option>
                  <option value="online">Online (Virtual)</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {form.mode === "online" ? "Meeting / Stream Link *" : "Venue Address / Location *"}
                </label>
                <input
                  type="text"
                  name="venueOrLink"
                  required
                  value={form.venueOrLink}
                  onChange={handleChange}
                  placeholder={
                    form.mode === "online"
                      ? "https://meet.google.com/..."
                      : "Main Auditorium, Campus Block A"
                  }
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Start Date & Time *
                </label>
                <input
                  type="datetime-local"
                  name="startDate"
                  required
                  value={form.startDate}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  End Date & Time *
                </label>
                <input
                  type="datetime-local"
                  name="endDate"
                  required
                  value={form.endDate}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Registration Deadline (Optional)
                </label>
                <input
                  type="datetime-local"
                  name="registrationDeadline"
                  value={form.registrationDeadline}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Initial Visibility
                </label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  <option value="draft">Draft (Customize first)</option>
                  <option value="published">Published (Live immediately)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Contact Email *
                </label>
                <input
                  type="email"
                  name="contactEmail"
                  required
                  value={form.contactEmail}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Contact Phone
                </label>
                <input
                  type="tel"
                  name="contactPhone"
                  value={form.contactPhone}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Event Banner Image URL
                </label>
                <input
                  type="url"
                  name="bannerUrl"
                  value={form.bannerUrl}
                  onChange={handleChange}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Event Logo URL
                </label>
                <input
                  type="url"
                  name="logoUrl"
                  value={form.logoUrl}
                  onChange={handleChange}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-6">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-base font-semibold">Free Ticket Categories</h2>
                  <p className="text-xs text-slate-500">
                    Define free pass tiers and seat capacity limits.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addTicket}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Tier
                </button>
              </div>

              <div className="space-y-3">
                {tickets.map((ticket, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-3 rounded-xl border border-slate-200 p-3 bg-slate-50/50"
                  >
                    <div className="sm:col-span-4">
                      <input
                        type="text"
                        required
                        placeholder="Tier Name (e.g. Student Pass)"
                        value={ticket.name}
                        onChange={(e) => handleTicketChange(idx, "name", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        placeholder="Short description"
                        value={ticket.description}
                        onChange={(e) => handleTicketChange(idx, "description", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        min={1}
                        required
                        placeholder="Seats"
                        value={ticket.capacity}
                        onChange={(e) => handleTicketChange(idx, "capacity", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-1 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => removeTicket(idx)}
                        disabled={tickets.length === 1}
                        className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30"
                        title="Remove tier"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Link
                to="/dashboard"
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-slate-900 text-white px-5 py-2 text-sm font-medium hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting ? "Creating..." : "Create & Open Builder"}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}