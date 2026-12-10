import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, Save } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const createDefaultTickets = () => [
  {
    id: crypto.randomUUID(),
    name: "General Admission",
    description: "Standard entry pass",
    capacity: 100,
    registeredCount: 0,
    isActive: true,
  },
];

const createDefaultFields = () => [
  {
    id: crypto.randomUUID(),
    label: "Full Name",
    name: "fullName",
    type: "text",
    placeholder: "Enter your full name",
    options: [],
    required: true,
    order: 0,
  },
  {
    id: crypto.randomUUID(),
    label: "Email Address",
    name: "email",
    type: "email",
    placeholder: "you@example.com",
    options: [],
    required: true,
    order: 1,
  },
  {
    id: crypto.randomUUID(),
    label: "Phone Number",
    name: "phone",
    type: "phone",
    placeholder: "+91 98765 43210",
    options: [],
    required: true,
    order: 2,
  },
];

export default function CreateEvent() {
  const navigate = useNavigate();
  const { org } = useAuth();

  const [form, setForm] = useState({
    title: "",
    slug: "",
    category: "Workshop",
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
    theme: {
      primaryColor: "#0f172a",
      accentColor: "#2563eb",
      fontFamily: "sans",
    },
    landingSections: [
      {
        id: crypto.randomUUID(),
        type: "about",
        title: "About the Event",
        subtitle: "",
        content: "",
        imageUrl: "",
        order: 0,
        visible: true,
      },
    ],
    ticketCategories: createDefaultTickets(),
    formFields: createDefaultFields(),
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleThemeChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      theme: { ...prev.theme, [name]: value },
    }));
  };

  const addTicket = () => {
    setForm((prev) => ({
      ...prev,
      ticketCategories: [
        ...prev.ticketCategories,
        {
          id: crypto.randomUUID(),
          name: "VIP Pass",
          description: "",
          capacity: 50,
          registeredCount: 0,
          isActive: true,
        },
      ],
    }));
  };

  const updateTicket = (id, patch) => {
    setForm((prev) => ({
      ...prev,
      ticketCategories: prev.ticketCategories.map((t) =>
        t.id === id ? { ...t, ...patch } : t
      ),
    }));
  };

  const removeTicket = (id) => {
    setForm((prev) => ({
      ...prev,
      ticketCategories: prev.ticketCategories.filter((t) => t.id !== id),
    }));
  };

  const addField = () => {
    setForm((prev) => {
      const idx = prev.formFields.length + 1;
      return {
        ...prev,
        formFields: [
          ...prev.formFields,
          {
            id: crypto.randomUUID(),
            label: `Field ${idx}`,
            name: `customField${idx}`,
            type: "text",
            placeholder: "",
            options: [],
            required: false,
            order: prev.formFields.length,
          },
        ],
      };
    });
  };

  const updateField = (id, patch) => {
    setForm((prev) => ({
      ...prev,
      formFields: prev.formFields.map((f) =>
        f.id === id ? { ...f, ...patch } : f
      ),
    }));
  };

  const removeField = (id) => {
    setForm((prev) => ({
      ...prev,
      formFields: prev.formFields.filter((f) => f.id !== id),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const payload = {
        ...form,
        registrationDeadline: form.registrationDeadline || undefined,
      };
      const { data } = await api.post("/events", payload);
      navigate(`/events/${data.event._id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create event");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/dashboard"
          className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Create New Event</h1>
          <p className="text-sm text-slate-500">
            Configure event schedule, ticket capacity, and registration questions.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Basic Information</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Event Title *
              </label>
              <input
                type="text"
                name="title"
                required
                placeholder="e.g. Full-Stack Dev Bootcamp"
                value={form.title}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Custom URL Slug (optional)
              </label>
              <input
                type="text"
                name="slug"
                placeholder="auto-generated-from-title"
                value={form.slug}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Category
              </label>
              <input
                type="text"
                name="category"
                value={form.category}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Mode
              </label>
              <select
                name="mode"
                value={form.mode}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm bg-white"
              >
                <option value="offline">Offline</option>
                <option value="online">Online</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Initial Status
              </label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm bg-white"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Venue / Meeting Link *
            </label>
            <input
              type="text"
              name="venueOrLink"
              required
              placeholder="Auditorium Hall A or https://meet.google.com/..."
              value={form.venueOrLink}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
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
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Registration Deadline
              </label>
              <input
                type="datetime-local"
                name="registrationDeadline"
                value={form.registrationDeadline}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Contact Phone
              </label>
              <input
                type="text"
                name="contactPhone"
                value={form.contactPhone}
                onChange={handleChange}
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
                name="bannerUrl"
                placeholder="https://example.com/banner.jpg"
                value={form.bannerUrl}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Event Logo URL
              </label>
              <input
                type="url"
                name="logoUrl"
                placeholder="https://example.com/logo.png"
                value={form.logoUrl}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Primary Color
              </label>
              <input
                type="color"
                name="primaryColor"
                value={form.theme.primaryColor}
                onChange={handleThemeChange}
                className="h-10 w-full rounded-lg border border-slate-300 p-1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Accent Color
              </label>
              <input
                type="color"
                name="accentColor"
                value={form.theme.accentColor}
                onChange={handleThemeChange}
                className="h-10 w-full rounded-lg border border-slate-300 p-1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Font Family
              </label>
              <select
                name="fontFamily"
                value={form.theme.fontFamily}
                onChange={handleThemeChange}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm bg-white"
              >
                <option value="sans">Sans Serif</option>
                <option value="serif">Serif</option>
                <option value="mono">Monospace</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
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

          {form.ticketCategories.map((t) => (
            <div
              key={t.id}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center border border-slate-200 rounded-xl p-3.5"
            >
              <input
                type="text"
                required
                placeholder="Tier Name"
                value={t.name}
                onChange={(e) => updateTicket(t.id, { name: e.target.value })}
                className="sm:col-span-3 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <input
                type="text"
                placeholder="Description"
                value={t.description}
                onChange={(e) => updateTicket(t.id, { description: e.target.value })}
                className="sm:col-span-5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <input
                type="number"
                min={1}
                required
                placeholder="Capacity"
                value={t.capacity}
                onChange={(e) =>
                  updateTicket(t.id, {
                    capacity: Math.max(1, Number(e.target.value) || 1),
                  })
                }
                className="sm:col-span-3 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <button
                type="button"
                disabled={form.ticketCategories.length <= 1}
                onClick={() => removeTicket(t.id)}
                className="sm:col-span-1 text-rose-600 disabled:opacity-30 justify-self-end"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Registration Form Fields</h2>
            <button
              type="button"
              onClick={addField}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-3.5 py-2 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Field
            </button>
          </div>

          {form.formFields.map((f) => (
            <div
              key={f.id}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center border border-slate-200 rounded-xl p-3.5"
            >
              <input
                type="text"
                required
                placeholder="Field Label"
                value={f.label}
                onChange={(e) => updateField(f.id, { label: e.target.value })}
                className="sm:col-span-3 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Field Key"
                value={f.name}
                onChange={(e) => updateField(f.id, { name: e.target.value })}
                className="sm:col-span-3 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono"
              />
              <select
                value={f.type}
                onChange={(e) => updateField(f.id, { type: e.target.value })}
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
                disabled={f.type !== "select"}
                onChange={(e) =>
                  updateField(f.id, {
                    options: e.target.value
                      .split(",")
                      .map((o) => o.trim())
                      .filter(Boolean),
                  })
                }
                className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs disabled:bg-slate-50"
              />
              <label className="sm:col-span-1 inline-flex items-center gap-1 text-xs">
                <input
                  type="checkbox"
                  checked={Boolean(f.required)}
                  onChange={(e) => updateField(f.id, { required: e.target.checked })}
                />
                Req
              </label>
              <button
                type="button"
                onClick={() => removeField(f.id)}
                className="sm:col-span-1 text-rose-600 justify-self-end"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white px-6 py-2.5 text-sm font-semibold hover:bg-slate-800 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {submitting ? "Creating Event..." : "Create Event"}
          </button>
        </div>
      </form>
    </div>
  );
}