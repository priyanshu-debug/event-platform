import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ExternalLink,
  Download,
  Trash2,
  Plus,
  Save,
  UserX,
  Search,
} from "lucide-react";
import api from "../services/api";

export default function ManageEvent() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("details");

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  const [participants, setParticipants] = useState([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [ticketFilter, setTicketFilter] = useState("");
  const [cancellingId, setCancellingId] = useState("");
  const [exporting, setExporting] = useState(false);

  const loadEvent = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get(`/events/${id}`);
      setEvent(data.event);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load event");
    } finally {
      setLoading(false);
    }
  };

  const loadParticipants = async (q = searchQuery, t = ticketFilter) => {
    setLoadingParticipants(true);
    try {
      const { data } = await api.get(`/events/${id}/participants`, {
        params: { search: q, ticket: t },
      });
      setParticipants(data.registrations || []);
    } catch {
      setParticipants([]);
    } finally {
      setLoadingParticipants(false);
    }
  };

  useEffect(() => {
    loadEvent();
  }, [id]);

  useEffect(() => {
    if (activeTab === "participants") {
      loadParticipants(searchQuery, ticketFilter);
    }
  }, [activeTab, ticketFilter]);

  const handleFieldUpdate = (key, value) => {
    setSaveMessage("");
    setSaveError("");
    setEvent((prev) => ({ ...prev, [key]: value }));
  };

  const handleThemeUpdate = (key, value) => {
    setSaveMessage("");
    setSaveError("");
    setEvent((prev) => ({
      ...prev,
      theme: { ...(prev.theme || {}), [key]: value },
    }));
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage("");
    setSaveError("");

    try {
      const { data } = await api.put(`/events/${id}`, event);
      setEvent(data.event);
      setSaveMessage("Changes saved successfully.");
    } catch (err) {
      setSaveError(err.response?.data?.message || "Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  const addSection = () => {
    const nextOrder = (event.landingSections || []).length;
    setEvent((prev) => ({
      ...prev,
      landingSections: [
        ...(prev.landingSections || []),
        {
          id: crypto.randomUUID(),
          type: "custom",
          title: "New Section",
          subtitle: "",
          content: "",
          imageUrl: "",
          order: nextOrder,
          visible: true,
        },
      ],
    }));
  };

  const updateSection = (secId, patch) => {
    setEvent((prev) => ({
      ...prev,
      landingSections: (prev.landingSections || []).map((s) =>
        s.id === secId ? { ...s, ...patch } : s
      ),
    }));
  };

  const removeSection = (secId) => {
    setEvent((prev) => ({
      ...prev,
      landingSections: (prev.landingSections || []).filter((s) => s.id !== secId),
    }));
  };

  const addTicket = () => {
    setEvent((prev) => ({
      ...prev,
      ticketCategories: [
        ...(prev.ticketCategories || []),
        {
          id: crypto.randomUUID(),
          name: "New Pass",
          description: "",
          capacity: 50,
          registeredCount: 0,
          isActive: true,
        },
      ],
    }));
  };

  const updateTicket = (ticketId, patch) => {
    setEvent((prev) => ({
      ...prev,
      ticketCategories: (prev.ticketCategories || []).map((t) =>
        t.id === ticketId ? { ...t, ...patch } : t
      ),
    }));
  };

  const removeTicket = (ticketId) => {
    setEvent((prev) => ({
      ...prev,
      ticketCategories: (prev.ticketCategories || []).filter((t) => t.id !== ticketId),
    }));
  };

  const addFormField = () => {
    const nextOrder = (event.formFields || []).length;
    const idx = nextOrder + 1;
    setEvent((prev) => ({
      ...prev,
      formFields: [
        ...(prev.formFields || []),
        {
          id: crypto.randomUUID(),
          label: `Custom Field ${idx}`,
          name: `customField${idx}`,
          type: "text",
          placeholder: "",
          options: [],
          required: false,
          order: nextOrder,
        },
      ],
    }));
  };

  const updateFormField = (fieldId, patch) => {
    setEvent((prev) => ({
      ...prev,
      formFields: (prev.formFields || []).map((f) =>
        f.id === fieldId ? { ...f, ...patch } : f
      ),
    }));
  };

  const removeFormField = (fieldId) => {
    setEvent((prev) => ({
      ...prev,
      formFields: (prev.formFields || []).filter((f) => f.id !== fieldId),
    }));
  };

  const handleCancelRegistration = async (regId) => {
    setCancellingId(regId);
    try {
      await api.patch(`/events/${id}/participants/${regId}/cancel`);
      await Promise.all([loadParticipants(searchQuery, ticketFilter), loadEvent()]);
    } catch {
      // keep current state on failure
    } finally {
      setCancellingId("");
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const response = await api.get(`/events/${id}/participants/export`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${event.slug}-participants.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteEvent = async () => {
    try {
      await api.delete(`/events/${id}`);
      navigate("/dashboard");
    } catch {
      setSaveError("Failed to delete event");
    }
  };

  if (loading) {
    return <div className="text-sm text-slate-600">Loading event workspace...</div>;
  }

  if (error || !event) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 text-sm text-red-600">
        {error || "Event not found"}
      </div>
    );
  }

  const formatDateInput = (d) =>
    d ? new Date(d).toISOString().slice(0, 16) : "";

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{event.title}</h1>
            <p className="text-xs text-slate-500">
              Slug: <span className="font-mono">{event.slug}</span> • Status:{" "}
              <span className="uppercase font-semibold">{event.status}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href={`/e/${event.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            View Public Page
          </a>
          <button
            type="button"
            onClick={handleDeleteEvent}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Event
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: "details", label: "Details & Theme" },
          { key: "landing", label: "Landing Sections" },
          { key: "tickets-form", label: "Tickets & Form" },
          { key: "participants", label: "Participants" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
              activeTab === tab.key
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {saveError && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
          {saveError}
        </div>
      )}

      {saveMessage && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-800">
          {saveMessage}
        </div>
      )}

      {activeTab !== "participants" && (
        <form onSubmit={handleSaveEvent} className="space-y-6">
          {activeTab === "details" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Event Title
                  </label>
                  <input
                    type="text"
                    required
                    value={event.title || ""}
                    onChange={(e) => handleFieldUpdate("title", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={event.status || "draft"}
                    onChange={(e) => handleFieldUpdate("status", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm bg-white"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={event.category || ""}
                    onChange={(e) => handleFieldUpdate("category", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Mode
                  </label>
                  <select
                    value={event.mode || "offline"}
                    onChange={(e) => handleFieldUpdate("mode", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm bg-white"
                  >
                    <option value="offline">Offline</option>
                    <option value="online">Online</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Venue / Meeting Link
                  </label>
                  <input
                    type="text"
                    required
                    value={event.venueOrLink || ""}
                    onChange={(e) => handleFieldUpdate("venueOrLink", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Start Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formatDateInput(event.startDate)}
                    onChange={(e) => handleFieldUpdate("startDate", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    End Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formatDateInput(event.endDate)}
                    onChange={(e) => handleFieldUpdate("endDate", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Registration Deadline
                  </label>
                  <input
                    type="datetime-local"
                    value={formatDateInput(event.registrationDeadline)}
                    onChange={(e) => handleFieldUpdate("registrationDeadline", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    required
                    value={event.contactEmail || ""}
                    onChange={(e) => handleFieldUpdate("contactEmail", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    value={event.contactPhone || ""}
                    onChange={(e) => handleFieldUpdate("contactPhone", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Banner Image URL
                  </label>
                  <input
                    type="url"
                    value={event.bannerUrl || ""}
                    onChange={(e) => handleFieldUpdate("bannerUrl", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Event Logo URL
                  </label>
                  <input
                    type="url"
                    value={event.logoUrl || ""}
                    onChange={(e) => handleFieldUpdate("logoUrl", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Primary Color
                  </label>
                  <input
                    type="color"
                    value={event.theme?.primaryColor || "#0f172a"}
                    onChange={(e) => handleThemeUpdate("primaryColor", e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 p-1"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Accent Color
                  </label>
                  <input
                    type="color"
                    value={event.theme?.accentColor || "#2563eb"}
                    onChange={(e) => handleThemeUpdate("accentColor", e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 p-1"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Font Style
                  </label>
                  <select
                    value={event.theme?.fontFamily || "sans"}
                    onChange={(e) => handleThemeUpdate("fontFamily", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm bg-white"
                  >
                    <option value="sans">Sans Serif</option>
                    <option value="serif">Serif</option>
                    <option value="mono">Monospace</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeTab === "landing" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-base font-bold text-slate-900">Landing Page Sections</h2>
                <button
                  type="button"
                  onClick={addSection}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-3.5 py-2 text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Section
                </button>
              </div>

              {(event.landingSections || []).map((sec, idx) => (
                <div
                  key={sec.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-slate-400">#{idx + 1}</span>
                      <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={Boolean(sec.visible)}
                          onChange={(e) => updateSection(sec.id, { visible: e.target.checked })}
                        />
                        Visible
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSection(sec.id)}
                      className="text-xs text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Section Title"
                      value={sec.title || ""}
                      onChange={(e) => updateSection(sec.id, { title: e.target.value })}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Subtitle (optional)"
                      value={sec.subtitle || ""}
                      onChange={(e) => updateSection(sec.id, { subtitle: e.target.value })}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <textarea
                    rows={3}
                    placeholder="Section content..."
                    value={sec.content || ""}
                    onChange={(e) => updateSection(sec.id, { content: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />

                  <input
                    type="url"
                    placeholder="Image URL (optional)"
                    value={sec.imageUrl || ""}
                    onChange={(e) => updateSection(sec.id, { imageUrl: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>
          )}

          {activeTab === "tickets-form" && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-base font-bold text-slate-900">Ticket Categories</h2>
                  <button
                    type="button"
                    onClick={addTicket}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-3.5 py-2 text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Tier
                  </button>
                </div>

                {(event.ticketCategories || []).map((t) => (
                  <div
                    key={t.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center border border-slate-200 rounded-xl p-3.5"
                  >
                    <input
                      type="text"
                      placeholder="Tier Name"
                      value={t.name}
                      onChange={(e) => updateTicket(t.id, { name: e.target.value })}
                      className="sm:col-span-3 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Description"
                      value={t.description || ""}
                      onChange={(e) => updateTicket(t.id, { description: e.target.value })}
                      className="sm:col-span-4 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                    <input
                      type="number"
                      min={1}
                      placeholder="Capacity"
                      value={t.capacity}
                      onChange={(e) =>
                        updateTicket(t.id, { capacity: Math.max(1, Number(e.target.value) || 1) })
                      }
                      className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                    <div className="sm:col-span-2 text-xs text-slate-500">
                      Booked: {t.registeredCount || 0}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeTicket(t.id)}
                      className="sm:col-span-1 text-xs text-rose-600 hover:underline text-right"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-base font-bold text-slate-900">Registration Form Fields</h2>
                  <button
                    type="button"
                    onClick={addFormField}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-3.5 py-2 text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Field
                  </button>
                </div>

                {(event.formFields || []).map((f) => (
                  <div
                    key={f.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center border border-slate-200 rounded-xl p-3.5"
                  >
                    <input
                      type="text"
                      placeholder="Label"
                      value={f.label}
                      onChange={(e) => updateFormField(f.id, { label: e.target.value })}
                      className="sm:col-span-3 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Field key (e.g. college)"
                      value={f.name}
                      onChange={(e) => updateFormField(f.id, { name: e.target.value })}
                      className="sm:col-span-3 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono"
                    />
                    <select
                      value={f.type}
                      onChange={(e) => updateFormField(f.id, { type: e.target.value })}
                      className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    >
                      <option value="text">Text</option>
                      <option value="email">Email</option>
                      <option value="phone">Phone</option>
                      <option value="number">Number</option>
                      <option value="textarea">Textarea</option>
                      <option value="select">Select</option>
                      <option value="checkbox">Checkbox</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Options (comma separated)"
                      value={(f.options || []).join(", ")}
                      onChange={(e) =>
                        updateFormField(f.id, {
                          options: e.target.value
                            .split(",")
                            .map((o) => o.trim())
                            .filter(Boolean),
                        })
                      }
                      disabled={f.type !== "select"}
                      className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs disabled:bg-slate-50"
                    />
                    <label className="sm:col-span-1 inline-flex items-center gap-1 text-xs">
                      <input
                        type="checkbox"
                        checked={Boolean(f.required)}
                        onChange={(e) => updateFormField(f.id, { required: e.target.checked })}
                      />
                      Req
                    </label>
                    <button
                      type="button"
                      onClick={() => removeFormField(f.id)}
                      className="sm:col-span-1 text-xs text-rose-600 hover:underline text-right"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white px-5 py-2.5 text-sm font-semibold hover:bg-slate-800 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving..." : "Save Event Changes"}
            </button>
          </div>
        </form>
      )}

      {activeTab === "participants" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    loadParticipants(val, ticketFilter);
                  }}
                  placeholder="Search name, email, or ID..."
                  className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <select
                value={ticketFilter}
                onChange={(e) => setTicketFilter(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">All Ticket Tiers</option>
                {(event.ticketCategories || []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={exporting}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white px-4 py-2 text-xs font-semibold hover:bg-slate-800 disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {exporting ? "Exporting..." : "Export CSV"}
            </button>
          </div>

          {loadingParticipants ? (
            <p className="text-sm text-slate-500">Loading participants...</p>
          ) : participants.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No registrations match the current filter.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2.5 pr-4">Reg ID</th>
                    <th className="py-2.5 pr-4">Participant</th>
                    <th className="py-2.5 pr-4">Ticket</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {participants.map((p) => (
                    <tr key={p._id}>
                      <td className="py-3 pr-4 font-mono text-xs font-semibold">
                        {p.registrationId}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-slate-900">{p.participantName}</p>
                        <p className="text-xs text-slate-500">{p.participantEmail}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs">{p.ticketCategoryName}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                            p.status === "cancelled"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {p.status !== "cancelled" && (
                          <button
                            type="button"
                            disabled={cancellingId === p._id}
                            onClick={() => handleCancelRegistration(p._id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            {cancellingId === p._id ? "Cancelling..." : "Cancel"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}