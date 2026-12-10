import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Save,
  ExternalLink,
  Copy,
  Check,
  Eye,
  Download,
  Search,
} from "lucide-react";
import api from "../services/api";

const SECTION_TYPES = [
  { value: "hero", label: "Hero Banner" },
  { value: "about", label: "About Event" },
  { value: "agenda", label: "Schedule / Agenda" },
  { value: "speakers", label: "Speakers / Guests" },
  { value: "faq", label: "FAQs" },
  { value: "custom", label: "Custom Section" },
];

const FIELD_TYPES = [
  { value: "text", label: "Short Text" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone Number" },
  { value: "number", label: "Number" },
  { value: "textarea", label: "Paragraph / Long Text" },
  { value: "select", label: "Dropdown (Select)" },
  { value: "checkbox", label: "Checkbox (Yes/No)" },
];

export default function ManageEvent() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [activeTab, setActiveTab] = useState("landing");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const [participants, setParticipants] = useState([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [ticketFilter, setTicketFilter] = useState("");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const { data } = await api.get(`/events/${id}`);
        setEvent(data.event);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load event");
      } finally {
        setLoading(false);
      }
    };
    fetchEvent();
  }, [id]);

  const fetchParticipants = async (search = searchQuery, ticket = ticketFilter) => {
    setLoadingParticipants(true);
    try {
      const { data } = await api.get(`/events/${id}/participants`, {
        params: { search, ticket },
      });
      setParticipants(data.registrations || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load participants");
    } finally {
      setLoadingParticipants(false);
    }
  };

  useEffect(() => {
    if (activeTab === "participants" && event) {
      fetchParticipants(searchQuery, ticketFilter);
    }
  }, [activeTab, event?._id]);

  const handleSave = async () => {
    if (!event) return;
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const normalizedSections = event.landingSections.map((s, idx) => ({
        ...s,
        order: idx,
      }));
      const normalizedFields = event.formFields.map((f, idx) => ({
        ...f,
        order: idx,
        name:
          f.name ||
          f.label
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "_")
            .replace(/^_|_$/g, "") ||
          `field_${idx + 1}`,
      }));

      const { data } = await api.put(`/events/${id}`, {
        ...event,
        landingSections: normalizedSections,
        formFields: normalizedFields,
      });
      setEvent(data.event);
      setMessage("All changes saved successfully!");
      setTimeout(() => setMessage(""), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setError("");
    try {
      const res = await api.get(`/events/${id}/participants/export`, {
        responseType: "blob",
      });
      const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${event.slug}-participants.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to export CSV");
    } finally {
      setExporting(false);
    }
  };

  const handleCancelRegistration = async (regId) => {
    const ok = window.confirm(
      "Cancel this participant's registration and release the reserved seat?"
    );
    if (!ok) return;

    setError("");
    try {
      await api.patch(`/events/${id}/participants/${regId}/cancel`);
      await fetchParticipants(searchQuery, ticketFilter);

      const { data } = await api.get(`/events/${id}`);
      setEvent(data.event);
      setMessage("Registration cancelled and seat released.");
      setTimeout(() => setMessage(""), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Could not cancel registration");
    }
  };

  const handleDeleteEvent = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this event and all its registrations? This cannot be undone."
    );
    if (!confirmed) return;

    setDeleting(true);
    setError("");
    try {
      await api.delete(`/events/${id}`);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete event");
      setDeleting(false);
    }
  };

  const copyPublicUrl = () => {
    if (!event) return;
    const url = `${window.location.origin}/event/${event.slug}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const addSection = (type = "custom") => {
    const newSec = {
      id: crypto.randomUUID(),
      type,
      title: `New ${type.charAt(0).toUpperCase() + type.slice(1)} Section`,
      subtitle: "",
      content: "Write section details here...",
      imageUrl: "",
      order: event.landingSections.length,
      visible: true,
    };
    setEvent((prev) => ({
      ...prev,
      landingSections: [...prev.landingSections, newSec],
    }));
  };

  const updateSection = (idx, key, val) => {
    setEvent((prev) => ({
      ...prev,
      landingSections: prev.landingSections.map((s, i) =>
        i === idx ? { ...s, [key]: val } : s
      ),
    }));
  };

  const moveSection = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= event.landingSections.length) return;
    const copy = [...event.landingSections];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setEvent((prev) => ({ ...prev, landingSections: copy }));
  };

  const removeSection = (idx) => {
    setEvent((prev) => ({
      ...prev,
      landingSections: prev.landingSections.filter((_, i) => i !== idx),
    }));
  };

  const addField = () => {
    const idx = event.formFields.length + 1;
    const newField = {
      id: crypto.randomUUID(),
      label: `Custom Question ${idx}`,
      name: `custom_field_${idx}`,
      type: "text",
      placeholder: "",
      options: [],
      required: false,
      order: event.formFields.length,
    };
    setEvent((prev) => ({
      ...prev,
      formFields: [...prev.formFields, newField],
    }));
  };

  const updateField = (idx, key, val) => {
    setEvent((prev) => ({
      ...prev,
      formFields: prev.formFields.map((f, i) => {
        if (i !== idx) return f;
        const updated = { ...f, [key]: val };
        if (key === "label") {
          updated.name =
            val
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "_")
              .replace(/^_|_$/g, "") || f.name;
        }
        return updated;
      }),
    }));
  };

  const moveField = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= event.formFields.length) return;
    const copy = [...event.formFields];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setEvent((prev) => ({ ...prev, formFields: copy }));
  };

  const removeField = (idx) => {
    setEvent((prev) => ({
      ...prev,
      formFields: prev.formFields.filter((_, i) => i !== idx),
    }));
  };

  const addTicket = () => {
    setEvent((prev) => ({
      ...prev,
      ticketCategories: [
        ...prev.ticketCategories,
        {
          id: crypto.randomUUID(),
          name: "VIP / Early Access",
          description: "",
          capacity: 30,
          registeredCount: 0,
          isActive: true,
        },
      ],
    }));
  };

  const updateTicket = (idx, key, val) => {
    setEvent((prev) => ({
      ...prev,
      ticketCategories: prev.ticketCategories.map((t, i) =>
        i === idx ? { ...t, [key]: val } : t
      ),
    }));
  };

  const removeTicket = (idx) => {
    if (event.ticketCategories.length === 1) return;
    setEvent((prev) => ({
      ...prev,
      ticketCategories: prev.ticketCategories.filter((_, i) => i !== idx),
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Loading event workspace...
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-slate-50 p-8 text-center">
        <p className="text-red-600">{error || "Event not found"}</p>
        <Link to="/dashboard" className="text-sm underline mt-3 inline-block">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              title="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-lg font-bold leading-tight">{event.title}</h1>
              <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                <span className="capitalize font-medium text-slate-700">{event.status}</span>
                <span>•</span>
                <span className="font-mono">/event/{event.slug}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyPublicUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? "Copied Link" : "Copy Link"}
            </button>

            <Link
              to={`/event/${event.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Preview Page
            </Link>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white px-4 py-2 text-xs font-medium hover:bg-slate-800 disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 flex gap-6 border-t border-slate-100 overflow-x-auto">
          {[
            { id: "landing", label: "1. Landing Page Builder" },
            { id: "form", label: "2. Registration Form" },
            { id: "tickets", label: "3. Tickets & Capacity" },
            { id: "participants", label: "4. Participants & CSV" },
            { id: "settings", label: "5. Publish & Settings" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap ${
                activeTab === tab.id
                  ? "border-slate-900 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {message && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
            {message}
          </div>
        )}
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {activeTab === "landing" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h2 className="text-base font-semibold mb-3">Theme & Branding</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Primary Color
                    </label>
                    <input
                      type="color"
                      value={event.theme?.primaryColor || "#0f172a"}
                      onChange={(e) =>
                        setEvent((prev) => ({
                          ...prev,
                          theme: { ...prev.theme, primaryColor: e.target.value },
                        }))
                      }
                      className="h-9 w-full rounded border border-slate-300 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Accent Color
                    </label>
                    <input
                      type="color"
                      value={event.theme?.accentColor || "#2563eb"}
                      onChange={(e) =>
                        setEvent((prev) => ({
                          ...prev,
                          theme: { ...prev.theme, accentColor: e.target.value },
                        }))
                      }
                      className="h-9 w-full rounded border border-slate-300 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Font Style</label>
                    <select
                      value={event.theme?.fontFamily || "sans"}
                      onChange={(e) =>
                        setEvent((prev) => ({
                          ...prev,
                          theme: { ...prev.theme, fontFamily: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="sans">Modern Sans</option>
                      <option value="serif">Classic Serif</option>
                      <option value="mono">Tech Monospace</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold">Page Sections</h2>
                  <div className="flex flex-wrap gap-1.5">
                    {SECTION_TYPES.map((st) => (
                      <button
                        key={st.value}
                        type="button"
                        onClick={() => addSection(st.value)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                      >
                        <Plus className="w-3 h-3" />
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                {event.landingSections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className="rounded-xl border border-slate-200 p-4 bg-slate-50/60 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        #{idx + 1} • {sec.type}
                      </span>
                      <div className="flex items-center gap-1">
                        <label className="inline-flex items-center gap-1 text-xs text-slate-600 mr-2">
                          <input
                            type="checkbox"
                            checked={sec.visible}
                            onChange={(e) => updateSection(idx, "visible", e.target.checked)}
                          />
                          Visible
                        </label>
                        <button
                          type="button"
                          onClick={() => moveSection(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(idx, 1)}
                          disabled={idx === event.landingSections.length - 1}
                          className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSection(idx)}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={sec.title}
                      onChange={(e) => updateSection(idx, "title", e.target.value)}
                      placeholder="Section Title"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium"
                    />
                    <input
                      type="text"
                      value={sec.subtitle}
                      onChange={(e) => updateSection(idx, "subtitle", e.target.value)}
                      placeholder="Subtitle (optional)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                    <textarea
                      rows={3}
                      value={sec.content}
                      onChange={(e) => updateSection(idx, "content", e.target.value)}
                      placeholder="Section body content..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                    <input
                      type="url"
                      value={sec.imageUrl}
                      onChange={(e) => updateSection(idx, "imageUrl", e.target.value)}
                      placeholder="Optional image URL"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden sticky top-28 shadow-xs">
                <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center gap-2 text-xs font-medium text-slate-600">
                  <Eye className="w-3.5 h-3.5" />
                  Live Landing Preview
                </div>
                <div
                  className={`p-5 space-y-4 max-h-[75vh] overflow-y-auto ${
                    event.theme?.fontFamily === "serif"
                      ? "font-serif"
                      : event.theme?.fontFamily === "mono"
                      ? "font-mono"
                      : "font-sans"
                  }`}
                >
                  {event.bannerUrl && (
                    <img
                      src={event.bannerUrl}
                      alt={event.title}
                      className="w-full h-36 object-cover rounded-lg"
                    />
                  )}
                  {event.landingSections
                    .filter((s) => s.visible)
                    .map((sec) => (
                      <div
                        key={sec.id}
                        className="rounded-lg p-4 border border-slate-100"
                        style={
                          sec.type === "hero"
                            ? {
                                backgroundColor: event.theme?.primaryColor || "#0f172a",
                                color: "#ffffff",
                              }
                            : undefined
                        }
                      >
                        <h3 className="font-bold text-base">{sec.title}</h3>
                        {sec.subtitle && (
                          <p className="text-xs opacity-80 mt-0.5">{sec.subtitle}</p>
                        )}
                        {sec.content && (
                          <p className="text-xs mt-2 whitespace-pre-line opacity-90">
                            {sec.content}
                          </p>
                        )}
                        {sec.imageUrl && (
                          <img
                            src={sec.imageUrl}
                            alt={sec.title}
                            className="w-full h-28 object-cover rounded mt-3"
                          />
                        )}
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "form" && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-3xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Dynamic Registration Form</h2>
                <p className="text-xs text-slate-500">
                  Customize fields participants must fill when registering.
                </p>
              </div>
              <button
                type="button"
                onClick={addField}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white px-3.5 py-2 text-xs font-medium hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Field
              </button>
            </div>

            <div className="space-y-3">
              {event.formFields.map((field, idx) => (
                <div
                  key={field.id}
                  className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">
                      Field #{idx + 1} ({field.name})
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveField(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveField(idx, 1)}
                        disabled={idx === event.formFields.length - 1}
                        className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeField(idx)}
                        className="p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Label</label>
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) => updateField(idx, "label", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Field Type
                      </label>
                      <select
                        value={field.type}
                        onChange={(e) => updateField(idx, "type", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      >
                        {FIELD_TYPES.map((ft) => (
                          <option key={ft.value} value={ft.value}>
                            {ft.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Placeholder
                      </label>
                      <input
                        type="text"
                        value={field.placeholder}
                        onChange={(e) => updateField(idx, "placeholder", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                  </div>

                  {field.type === "select" && (
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Dropdown Options (comma separated)
                      </label>
                      <input
                        type="text"
                        value={(field.options || []).join(", ")}
                        onChange={(e) =>
                          updateField(
                            idx,
                            "options",
                            e.target.value
                              .split(",")
                              .map((o) => o.trim())
                              .filter(Boolean)
                          )
                        }
                        placeholder="Option A, Option B, Option C"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                  )}

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) => updateField(idx, "required", e.target.checked)}
                    />
                    Required field
                  </label>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "tickets" && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-4xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Free Ticket Categories & Capacity</h2>
                <p className="text-xs text-slate-500">
                  Manage free passes, capacity limits, and registration windows.
                </p>
              </div>
              <button
                type="button"
                onClick={addTicket}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white px-3.5 py-2 text-xs font-medium hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Ticket Tier
              </button>
            </div>

            <div className="space-y-4">
              {event.ticketCategories.map((t, idx) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">
                      Registered: {t.registeredCount || 0} / {t.capacity} seats
                    </span>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={t.isActive !== false}
                          onChange={(e) => updateTicket(idx, "isActive", e.target.checked)}
                        />
                        Active
                      </label>
                      <button
                        type="button"
                        onClick={() => removeTicket(idx)}
                        disabled={event.ticketCategories.length === 1}
                        className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Category Name
                      </label>
                      <input
                        type="text"
                        value={t.name}
                        onChange={(e) => updateTicket(idx, "name", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Seat Capacity
                      </label>
                      <input
                        type="number"
                        min={Math.max(1, t.registeredCount || 1)}
                        value={t.capacity}
                        onChange={(e) =>
                          updateTicket(idx, "capacity", Math.max(1, Number(e.target.value) || 1))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Description
                      </label>
                      <input
                        type="text"
                        value={t.description}
                        onChange={(e) => updateTicket(idx, "description", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "participants" && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Registered Participants</h2>
                <p className="text-xs text-slate-500">
                  Showing {participants.length} registration(s)
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white px-4 py-2 text-xs font-medium hover:bg-slate-800 disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                {exporting ? "Exporting..." : "Export CSV"}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-7 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSearchQuery(next);
                    fetchParticipants(next, ticketFilter);
                  }}
                  placeholder="Search by name, email, or registration ID..."
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-5">
                <select
                  value={ticketFilter}
                  onChange={(e) => {
                    const next = e.target.value;
                    setTicketFilter(next);
                    fetchParticipants(searchQuery, next);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">All Ticket Categories</option>
                  {(event.ticketCategories || []).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {loadingParticipants ? (
              <p className="text-sm text-slate-500 py-8 text-center">Loading participants...</p>
            ) : participants.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center border border-dashed border-slate-200 rounded-xl">
                No participants match the current filter.
              </p>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-3 px-4">Reg ID</th>
                      <th className="py-3 px-4">Name</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Ticket Tier</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {participants.map((p) => (
                      <tr key={p._id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-mono text-xs font-semibold">
                          {p.registrationId}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">{p.participantName}</td>
                        <td className="py-3 px-4 text-slate-600">{p.participantEmail}</td>
                        <td className="py-3 px-4 text-slate-700">{p.ticketCategoryName}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full font-medium capitalize ${
                              p.status === "cancelled"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500">
                          {new Date(p.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4">
                          {p.status !== "cancelled" ? (
                            <button
                              type="button"
                              onClick={() => handleCancelRegistration(p._id)}
                              className="text-xs font-medium text-rose-600 hover:underline"
                            >
                              Cancel
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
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

        {activeTab === "settings" && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-3xl space-y-6">
            <div>
              <h2 className="text-lg font-semibold">Publish & Event Controls</h2>
              <p className="text-xs text-slate-500">
                Publish your event to accept registrations at{" "}
                <span className="font-mono">/event/{event.slug}</span>.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Event Status</label>
                <select
                  value={event.status}
                  onChange={(e) => setEvent((prev) => ({ ...prev, status: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm bg-white"
                >
                  <option value="draft">Draft (Hidden from public)</option>
                  <option value="published">Published (Live & Accepting Registrations)</option>
                  <option value="closed">Closed (Registration Closed)</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Event Title</label>
                <input
                  type="text"
                  value={event.title}
                  onChange={(e) => setEvent((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Venue / Meeting Link
                </label>
                <input
                  type="text"
                  value={event.venueOrLink}
                  onChange={(e) => setEvent((prev) => ({ ...prev, venueOrLink: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Banner Image URL
                </label>
                <input
                  type="url"
                  value={event.bannerUrl || ""}
                  onChange={(e) => setEvent((prev) => ({ ...prev, bannerUrl: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Logo URL</label>
                <input
                  type="url"
                  value={event.logoUrl || ""}
                  onChange={(e) => setEvent((prev) => ({ ...prev, logoUrl: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="border-t border-rose-200 pt-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-rose-700">Danger Zone</h3>
                <p className="text-xs text-slate-500">
                  Permanently delete this event and all registered participant records.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDeleteEvent}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 text-white px-4 py-2 text-xs font-medium hover:bg-rose-700 disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deleting ? "Deleting..." : "Delete Event"}
              </button>
            </div>
          </div>
        )}
      </main>import { useEffect, useState } from "react";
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
    </div>
  );
}