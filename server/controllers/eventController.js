const crypto = require("crypto");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const { makeSlug } = require("../utils/slugify");

const getDefaultSections = (title, venueOrLink) => [
  {
    id: crypto.randomUUID(),
    type: "hero",
    title,
    subtitle: "Join us and reserve your spot today.",
    content: `Location / Link: ${venueOrLink}`,
    imageUrl: "",
    order: 0,
    visible: true,
  },
  {
    id: crypto.randomUUID(),
    type: "about",
    title: "About the Event",
    subtitle: "What to expect",
    content: "Add event overview, highlights, and key takeaways here.",
    imageUrl: "",
    order: 1,
    visible: true,
  },
];

const getDefaultFormFields = () => [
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
    placeholder: "+91 9876543210",
    options: [],
    required: true,
    order: 2,
  },
];

const getDefaultTickets = () => [
  {
    id: crypto.randomUUID(),
    name: "General Admission",
    description: "Standard free entry pass",
    capacity: 100,
    registeredCount: 0,
    isActive: true,
  },
];

const getDashboardData = async (req, res, next) => {
  try {
    const orgId = req.org._id;
    const events = await Event.find({ organization: orgId }).sort({ createdAt: -1 }).lean();
    const eventIds = events.map((e) => e._id);

    const [totalRegistrations, recentRegistrations] = await Promise.all([
      Registration.countDocuments({ event: { $in: eventIds }, status: "confirmed" }),
      Registration.find({ event: { $in: eventIds } })
        .populate("event", "title slug")
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
    ]);

    const now = new Date();
    const totalEvents = events.length;
    const activeEvents = events.filter((e) => e.status === "published").length;
    const upcomingEvents = events.filter((e) => new Date(e.startDate) >= now).length;
    const pastEvents = events.filter((e) => new Date(e.endDate) < now).length;

    return res.json({
      stats: {
        totalEvents,
        activeEvents,
        totalRegistrations,
        upcomingEvents,
        pastEvents,
      },
      events,
      recentRegistrations,
    });
  } catch (error) {
    next(error);
  }
};

const createEvent = async (req, res, next) => {
  try {
    const {
      title,
      category,
      mode,
      venueOrLink,
      startDate,
      endDate,
      registrationDeadline,
      contactEmail,
      contactPhone,
      bannerUrl,
      logoUrl,
      status,
      ticketCategories,
    } = req.body;

    if (!title || !venueOrLink || !startDate || !endDate || !contactEmail) {
      return res.status(400).json({
        message: "Title, venue/link, start date, end date, and contact email are required",
      });
    }

    if (new Date(endDate) < new Date(startDate)) {
      return res.status(400).json({ message: "End date cannot be earlier than start date" });
    }

    const baseSlug = makeSlug(title) || "event";
    const uniqueSuffix = crypto.randomBytes(3).toString("hex");
    const slug = `${baseSlug}-${uniqueSuffix}`;

    const sanitizedTickets =
      Array.isArray(ticketCategories) && ticketCategories.length > 0
        ? ticketCategories.map((t, idx) => ({
            id: t.id || crypto.randomUUID(),
            name: (t.name || `Tier ${idx + 1}`).trim(),
            description: (t.description || "").trim(),
            capacity: Math.max(1, Number(t.capacity) || 50),
            registeredCount: 0,
            salesStart: t.salesStart || undefined,
            salesEnd: t.salesEnd || undefined,
            isActive: t.isActive !== false,
          }))
        : getDefaultTickets();

    const event = await Event.create({
      organization: req.org._id,
      title: title.trim(),
      slug,
      category: (category || "General").trim(),
      mode: mode || "offline",
      venueOrLink: venueOrLink.trim(),
      startDate,
      endDate,
      registrationDeadline: registrationDeadline || undefined,
      contactEmail: contactEmail.trim().toLowerCase(),
      contactPhone: (contactPhone || "").trim(),
      bannerUrl: (bannerUrl || "").trim(),
      logoUrl: (logoUrl || "").trim(),
      status: status === "published" ? "published" : "draft",
      landingSections: getDefaultSections(title.trim(), venueOrLink.trim()),
      formFields: getDefaultFormFields(),
      ticketCategories: sanitizedTickets,
    });

    return res.status(201).json({
      message: "Event created successfully",
      event,
    });
  } catch (error) {
    next(error);
  }
};

const getMyEventById = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found or access denied" });
    }

    return res.json({ event });
  } catch (error) {
    next(error);
  }
};

const updateMyEvent = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found or access denied" });
    }

    const allowedFields = [
      "title",
      "category",
      "mode",
      "venueOrLink",
      "startDate",
      "endDate",
      "registrationDeadline",
      "contactEmail",
      "contactPhone",
      "bannerUrl",
      "logoUrl",
      "status",
      "theme",
      "landingSections",
      "formFields",
      "ticketCategories",
    ];

    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        event[key] = req.body[key];
      }
    }

    await event.save();
    return res.json({ message: "Event updated successfully", event });
  } catch (error) {
    next(error);
  }
};

const getEventParticipants = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    }).lean();

    if (!event) {
      return res.status(404).json({ message: "Event not found or access denied" });
    }

    const { search = "", ticket = "" } = req.query;
    const query = { event: event._id };

    if (ticket) {
      query.ticketCategoryId = ticket;
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [
        { participantName: regex },
        { participantEmail: regex },
        { registrationId: regex },
      ];
    }

    const registrations = await Registration.find(query).sort({ createdAt: -1 }).lean();

    return res.json({
      registrations,
      total: registrations.length,
    });
  } catch (error) {
    next(error);
  }
};

const exportEventParticipantsCsv = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    }).lean();

    if (!event) {
      return res.status(404).json({ message: "Event not found or access denied" });
    }

    const registrations = await Registration.find({ event: event._id })
      .sort({ createdAt: -1 })
      .lean();

    const dynamicKeys = (event.formFields || []).map((f) => f.name);
    const headers = [
      "Registration ID",
      "Participant Name",
      "Participant Email",
      "Ticket Category",
      "Status",
      "Registered At",
      ...dynamicKeys,
    ];

    const escapeCsv = (val) => {
      if (val === undefined || val === null) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = registrations.map((r) => {
      const resp = r.responses || {};
      return [
        r.registrationId,
        r.participantName,
        r.participantEmail,
        r.ticketCategoryName,
        r.status,
        new Date(r.createdAt).toISOString(),
        ...dynamicKeys.map((k) => resp[k] ?? ""),
      ]
        .map(escapeCsv)
        .join(",");
    });

    const csv = [headers.map(escapeCsv).join(","), ...rows].join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${event.slug}-participants.csv"`
    );
    return res.send(csv);
  } catch (error) {
    next(error);
  }
};

const cancelRegistration = async (req, res, next) => {
  try {
    const { id: eventId, regId } = req.params;

    const event = await Event.findOne({
      _id: eventId,
      organization: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found or access denied" });
    }

    const registration = await Registration.findOne({
      _id: regId,
      event: event._id,
    });

    if (!registration) {
      return res.status(404).json({ message: "Registration not found" });
    }

    if (registration.status === "cancelled") {
      return res.status(400).json({ message: "Registration is already cancelled" });
    }

    registration.status = "cancelled";
    await registration.save();

    await Event.updateOne(
      { _id: event._id, "ticketCategories.id": registration.ticketCategoryId },
      { $inc: { "ticketCategories.$.registeredCount": -1 } }
    );

    return res.json({
      message: "Registration cancelled and seat released",
      registration,
    });
  } catch (error) {
    next(error);
  }
};

const deleteMyEvent = async (req, res, next) => {
  try {
    const event = await Event.findOneAndDelete({
      _id: req.params.id,
      organization: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found or access denied" });
    }

    await Registration.deleteMany({ event: event._id });
    return res.json({ message: "Event deleted successfully" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardData,
  createEvent,
  getMyEventById,
  updateMyEvent,
  getEventParticipants,
  exportEventParticipantsCsv,
  cancelRegistration,
  deleteMyEvent,
};