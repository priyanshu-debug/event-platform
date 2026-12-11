import { useEffect, useState } from "react";
import { Save, Building2 } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function OrganizationSettings() {
  const { org, setOrg } = useAuth();

  const [form, setForm] = useState({
    name: "",
    phone: "",
    description: "",
    logoUrl: "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (org) {
      setForm({
        name: org.name || "",
        phone: org.phone || "",
        description: org.description || "",
        logoUrl: org.logoUrl || "",
      });
    }
  }, [org]);

  const handleChange = (e) => {
    setMessage("");
    setError("");
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const { data } = await api.put("/auth/profile", form);
      if (data.organization && setOrg) {
        setOrg(data.organization);
      }
      setMessage("Organization profile updated.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Organization Settings</h1>
        <p className="text-sm text-slate-500">
          Update your host profile, branding logo, and public organizer details.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-800">
          {message}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs"
      >
        <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
          {form.logoUrl ? (
            <img
              src={form.logoUrl}
              alt={form.name || "Logo"}
              className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 shrink-0">
              <Building2 className="w-7 h-7" />
            </div>
          )}
          <div>
            <p className="text-base font-bold text-slate-900">{form.name || "Organization"}</p>
            <p className="text-xs text-slate-500">{org?.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Organization Name *
            </label>
            <input
              type="text"
              name="name"
              required
              value={form.name}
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
              name="phone"
              value={form.phone}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Logo URL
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

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Description
          </label>
          <textarea
            name="description"
            rows={4}
            placeholder="Tell participants about your organization..."
            value={form.description}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white px-5 py-2.5 text-sm font-semibold hover:bg-slate-800 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}