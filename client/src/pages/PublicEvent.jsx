import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Calendar,
  MapPin,
  Globe,
  CheckCircle2,
  Ticket,
  Mail,
  Phone,
  Search,
  Building2,
} from "lucide-react";
import api from "../services/api";

export default function PublicEvent() {
  const { slug } = useParams();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedTicketId, setSelectedTicketId] = useState("");
  const [responses, setResponses] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmation, setConfirmation] = useState(null);

  const [lookupId, setLookupId] = useState("");
  const [lookupEmail, setLookupEmail] = useState("");
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState("");
  const [lookingUp, setLookingUp] = useState(false);

  useEffect(() => {
    const fetchPublicEvent = async () => {
      setLoading(true);
      setError("");
      setConfirmation(null);
      setLookupResult(null);
      setLookupError("");

      try {
        const { data } = await api.get(`/public/events/${slug}`);
        setEvent(data.event);

        const initialResponses = {};
        for (const f of data.event.formFields || []) {
          initialResponses[f.name] = f.type === "checkbox" ? false : "";
        }
        setResponses(initialResponses);

        const firstAvailable = (data.event.ticketCategories || []).find((t) => t.available);
        setSelectedTicketId(firstAvailable ? firstAvailable.id : "");
      } catch (err) {
        setError(err.response?.data?.message || "Event not available");
      } finally {
        setLoading(false);
      }
    };

    fetchPublicEvent();
  }, [slug]);

  const handleFieldChange = (name, value) => {
    setResponses((prev) => ({ ...prev, [name]: value }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setSubmitError("");
    setSubmitting(true);

    try {
      const { data } = await api.post(`/public/events/${slug}/register`, {
        ticketCategoryId: selectedTicketId,
        responses,
      });
      setConfirmation(data.registration);

      setEvent((prev) => ({
        ...prev,
        ticketCategories: prev.ticketCategories.map((t) => {
          if (t.id !== selectedTicketId) return t;
          const nextRemaining = Math.max(0, t.remaining - 1);
          return {
            ...t,
            registeredCount: (t.registeredCount || 0) + 1,
            remaining: nextRemaining,
            available: nextRemaining > 0 && t.available,
          };
        }),
      }));
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    setLookupError("");
    setLookupResult(null);
    setLookingUp(true);

    try {
      const { data } = await api.get(`/public/events/${slug}/registration`, {
        params: {
          registrationId: lookupId.trim(),
          email: lookupEmail.trim(),
        },
      });
      setLookupResult(data.registration);
    } catch (err) {
      setLookupError(err.response?.data?.message || "Registration not found");
    } finally {
      setLookingUp(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-600">
        Loading event page...
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center shadow-xs">
          <h1 className="text-xl font-bold text-slate-900">Event Unavailable</h1>
          <p className="text-sm text-slate-600 mt-2">{error || "This event does not exist."}</p>
        </div>
      </div>
    );
  }

  const primaryColor = event.theme?.primaryColor || "#0f172a";
  const accentColor = event.theme?.accentColor || "#2563eb";
  const fontClass =
    event.theme?.fontFamily === "serif"
      ? "font-serif"
      : event.theme?.fontFamily === "mono"
      ? "font-mono"
      : "font-sans";

  const visibleSections = [...(event.landingSections || [])]
    .filter((s) => s.visible)
    .sort((a, b) => a.order - b.order);

  const sortedFields = [...(event.formFields || [])].sort((a, b) => a.order - b.order);
  const canRegister =
    event.status === "published" &&
    !event.deadlinePassed &&
    (event.ticketCategories || []).some((t) => t.available);

  const orgLogo = event.logoUrl || event.organization?.logoUrl;

  return (
    <div className={`min-h-screen bg-slate-50 text-slate-900 ${fontClass}`}>
      {event.bannerUrl && (
        <div className="w-full h-60 sm:h-80 bg-slate-900 overflow-hidden">
          <img
            src={event.bannerUrl}
            alt={event.title}
            className="w-full h-full object-cover opacity-90"
          />
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div
          className="rounded-2xl p-6 sm:p-8 text-white shadow-sm mb-8"
          style={{ backgroundColor: primaryColor }}
        >
          <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wider opacity-85 mb-2">
            <span className="px-2.5 py-1 rounded-full bg-white/15">{event.category}</span>
            <span className="px-2.5 py-1 rounded-full bg-white/15">{event.mode}</span>
            {event.status !== "published" && (
              <span className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 font-semibold">
                {event.status}
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            {orgLogo && (
              <img
                src={orgLogo}
                alt={event.title}
                className="w-14 h-14 rounded-xl object-cover bg-white p-1 shrink-0"
              />
            )}
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold leading-tight">{event.title}</h1>
              {event.organization?.name && (
                <p className="text-sm opacity-85 mt-1">Hosted by {event.organization.name}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-white/15 text-sm">
            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 mt-0.5 shrink-0 opacity-85" />
              <div>
                <p className="text-xs opacity-75">Starts</p>
                <p className="font-medium">{new Date(event.startDate).toLocaleString()}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              {event.mode === "online" ? (
                <Globe className="w-4 h-4 mt-0.5 shrink-0 opacity-85" />
              ) : (
                <MapPin className="w-4 h-4 mt-0.5 shrink-0 opacity-85" />
              )}
              <div>
                <p className="text-xs opacity-75">Venue / Link</p>
                <p className="font-medium break-all">{event.venueOrLink}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 mt-0.5 shrink-0 opacity-85" />
              <div>
                <p className="text-xs opacity-75">Organizer Contact</p>
                <p className="font-medium">{event.contactEmail}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            {visibleSections.map((sec) => (
              <section
                key={sec.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs"
              >
                <h2 className="text-xl font-bold text-slate-900">{sec.title}</h2>
                {sec.subtitle && <p className="text-sm text-slate-500 mt-1">{sec.subtitle}</p>}
                {sec.content && (
                  <p className="text-sm text-slate-700 mt-3 whitespace-pre-line leading-relaxed">
                    {sec.content}
                  </p>
                )}
                {sec.imageUrl && (
                  <img
                    src={sec.imageUrl}
                    alt={sec.title}
                    className="w-full max-h-80 object-cover rounded-xl mt-4"
                  />
                )}
              </section>
            ))}

            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              <h2 className="text-lg font-bold mb-3">Event Information</h2>
              <div className="space-y-2 text-sm text-slate-700">
                <p>
                  <span className="font-medium">Ends:</span>{" "}
                  {new Date(event.endDate).toLocaleString()}
                </p>
                {event.registrationDeadline && (
                  <p>
                    <span className="font-medium">Registration Deadline:</span>{" "}
                    {new Date(event.registrationDeadline).toLocaleString()}
                  </p>
                )}
                {event.contactPhone && (
                  <p className="flex items-center gap-1.5">
                    <Phone className="w-4 h-4 text-slate-400" />
                    <span>{event.contactPhone}</span>
                  </p>
                )}
              </div>
            </section>

            {event.organization && (
              <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
                <h2 className="text-lg font-bold mb-3">About the Organizer</h2>
                <div className="flex items-start gap-3.5">
                  {event.organization.logoUrl ? (
                    <img
                      src={event.organization.logoUrl}
                      alt={event.organization.name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 shrink-0">
                      <Building2 className="w-6 h-6" />
                    </div>
                  )}
                  <div>
                    <p className="text-base font-semibold text-slate-900">
                      {event.organization.name}
                    </p>
                    {event.organization.description ? (
                      <p className="text-sm text-slate-600 mt-1 whitespace-pre-line leading-relaxed">
                        {event.organization.description}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500 mt-1">
                        Official event host
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              {confirmation ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5 text-emerald-700">
                    <CheckCircle2 className="w-6 h-6 shrink-0" />
                    <h2 className="text-xl font-bold">Registration Confirmed</h2>
                  </div>
                  <p className="text-sm text-slate-600">
                    Your pass has been reserved. Keep your registration ID handy:
                  </p>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm">
                    <p>
                      <span className="text-slate-500">Registration ID:</span>{" "}
                      <span className="font-mono font-bold text-slate-900">
                        {confirmation.registrationId}
                      </span>
                    </p>
                    <p>
                      <span className="text-slate-500">Name:</span>{" "}
                      <span className="font-medium">{confirmation.participantName}</span>
                    </p>
                    <p>
                      <span className="text-slate-500">Email:</span>{" "}
                      <span className="font-medium">{confirmation.participantEmail}</span>
                    </p>
                    <p>
                      <span className="text-slate-500">Ticket Tier:</span>{" "}
                      <span className="font-medium">{confirmation.ticketCategoryName}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmation(null)}
                    className="w-full rounded-lg border border-slate-300 py-2 text-sm font-medium hover:bg-slate-50"
                  >
                    Register Another Participant
                  </button>
                </div>
              ) : (
                <>
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Ticket className="w-5 h-5" style={{ color: accentColor }} />
                    Register for Event
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Free registration • Instant confirmation
                  </p>

                  {event.status !== "published" && (
                    <div className="mt-4 rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800">
                      This event is currently {event.status}. Registrations are not open.
                    </div>
                  )}

                  {event.deadlinePassed && (
                    <div className="mt-4 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800">
                      Registration deadline has passed.
                    </div>
                  )}

                  {submitError && (
                    <div className="mt-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                      {submitError}
                    </div>
                  )}

                  <form onSubmit={handleRegister} className="mt-5 space-y-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                        Select Ticket Category
                      </label>
                      <div className="space-y-2">
                        {(event.ticketCategories || []).map((t) => {
                          const isSelected = selectedTicketId === t.id;
                          return (
                            <label
                              key={t.id}
                              className={`flex items-start justify-between gap-3 rounded-xl border p-3 cursor-pointer transition ${
                                !t.available
                                  ? "bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed"
                                  : isSelected
                                  ? "border-slate-900 bg-slate-50"
                                  : "border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              <div className="flex items-start gap-2.5">
                                <input
                                  type="radio"
                                  name="ticketCategoryId"
                                  value={t.id}
                                  disabled={!t.available}
                                  checked={isSelected}
                                  onChange={() => setSelectedTicketId(t.id)}
                                  className="mt-1"
                                />
                                <div>
                                  <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                                  {t.description && (
                                    <p className="text-xs text-slate-500">{t.description}</p>
                                  )}
                                </div>
                              </div>
                              <span className="text-xs font-medium whitespace-nowrap text-slate-700">
                                {t.remaining > 0 ? `${t.remaining} left` : "Sold out"}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {sortedFields.map((field) => {
                      const val = responses[field.name] ?? "";
                      return (
                        <div key={field.id}>
                          {field.type === "checkbox" ? (
                            <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                              <input
                                type="checkbox"
                                checked={Boolean(val)}
                                required={field.required}
                                onChange={(e) => handleFieldChange(field.name, e.target.checked)}
                              />
                              <span>
                                {field.label}
                                {field.required && <span className="text-red-500 ml-0.5">*</span>}
                              </span>
                            </label>
                          ) : (
                            <>
                              <label className="block text-sm font-medium text-slate-700 mb-1">
                                {field.label}
                                {field.required && <span className="text-red-500 ml-0.5">*</span>}
                              </label>
                              {field.type === "textarea" ? (
                                <textarea
                                  rows={3}
                                  required={field.required}
                                  placeholder={field.placeholder}
                                  value={val}
                                  onChange={(e) => handleFieldChange(field.name, e.target.value)}
                                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                                />
                              ) : field.type === "select" ? (
                                <select
                                  required={field.required}
                                  value={val}
                                  onChange={(e) => handleFieldChange(field.name, e.target.value)}
                                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                                >
                                  <option value="">Select an option</option>
                                  {(field.options || []).map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  type={field.type === "phone" ? "tel" : field.type}
                                  required={field.required}
                                  placeholder={field.placeholder}
                                  value={val}
                                  onChange={(e) => handleFieldChange(field.name, e.target.value)}
                                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                                />
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}

                    <button
                      type="submit"
                      disabled={!canRegister || submitting}
                      style={{ backgroundColor: canRegister ? accentColor : undefined }}
                      className="w-full rounded-lg bg-slate-900 text-white py-2.5 text-sm font-semibold hover:opacity-95 disabled:opacity-50"
                    >
                      {submitting ? "Submitting..." : "Complete Registration"}
                    </button>
                  </form>
                </>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Search className="w-4 h-4 text-slate-600" />
                Already Registered? Check Pass
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Enter your Registration ID or email to view your pass status.
              </p>

              <form onSubmit={handleLookup} className="mt-4 space-y-3">
                <input
                  type="text"
                  value={lookupId}
                  onChange={(e) => setLookupId(e.target.value)}
                  placeholder="Registration ID (e.g. REG-2026-A1B2C3)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="email"
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                  placeholder="Registered Email"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={lookingUp}
                  className="w-full rounded-lg border border-slate-300 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                >
                  {lookingUp ? "Checking..." : "Check Registration"}
                </button>
              </form>

              {lookupError && <p className="text-xs text-red-600 mt-3">{lookupError}</p>}

              {lookupResult && (
                <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1">
                  <p>
                    <strong>ID:</strong>{" "}
                    <span className="font-mono">{lookupResult.registrationId}</span>
                  </p>
                  <p>
                    <strong>Name:</strong> {lookupResult.participantName}
                  </p>
                  <p>
                    <strong>Email:</strong> {lookupResult.participantEmail}
                  </p>
                  <p>
                    <strong>Tier:</strong> {lookupResult.ticketCategoryName}
                  </p>
                  <p>
                    <strong>Status:</strong>{" "}
                    <span className="uppercase font-semibold">{lookupResult.status}</span>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}