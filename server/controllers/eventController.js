const crypto = require("crypto");
const Event = require("../models/Event");
const Registration = require("../models/Registration");

const slugify = (text) =>
  String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

const ensureUniqueSlug = async (baseSlug, excludeId = null) => {
  const cleanBase = baseSlug || `event-${crypto.randomBytes(3).toString("hex")}`;
  let candidate = cleanBase;
  let counter = 1;

  while (true) {
    const query = { slug: candidate };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }
    const existing = await Event.findOne(query).lean();
    if (!existing) return candidate;
    counter += 1;
    candidate = `${cleanBase}-${counter}`;
  }
};

const escapeCsvValue = (val) => {
  if (val === null || val === undefined) return "";
  const str = typeof val === "object" ? JSON.stringify(val) : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const createEvent = async (req, res, next) => {
  try {
    const {
      title,
      slug,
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
      theme,
      landingSections,
      ticketCategories,
      formFields,
    } = req.body;

    if (!title || !venueOrLink || !startDate || !endDate || !contactEmail) {
      return res.status(400).json({
        message: "Title, venue/link, start date, end date, and contact email are required",
      });
    }

    const finalSlug = await ensureUniqueSlug(slugify(slug || title));

    const event = await Event.create({
      organization: req.org._id,
      title: String(title).trim(),
      slug: finalSlug,
      category: (category || "General").trim(),
      mode: mode || "offline",
      venueOrLink: String(venueOrLink).trim(),
      startDate,
      endDate,
      registrationDeadline: registrationDeadline || null,
      contactEmail: String(contactEmail).trim().toLowerCase(),
      contactPhone: (contactPhone || "").trim(),
      bannerUrl: (bannerUrl || "").trim(),
      logoUrl: (logoUrl || "").trim(),
      status: status || "draft",
      theme: theme || undefined,
      landingSections: Array.isArray(landingSections) ? landingSections : undefined,
      ticketCategories: Array.isArray(ticketCategories) ? ticketCategories : undefined,
      formFields: Array.isArray(formFields) ? formFields : undefined,
    });

    return res.status(201).json({
      message: "Event created successfully",
      event,
    });
  } catch (error) {
    next(error);
  }
};

const getMyEvents = async (req, res, next) => {
  try {
    const events = await Event.find({ organization: req.org._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ events });
  } catch (error) {
    next(error);
  }
};

const getEventById = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    }).lean();

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    return res.json({ event });
  } catch (error) {
    next(error);
  }
};

const updateEvent = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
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
      "ticketCategories",
      "formFields",
    ];

    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        event[key] = req.body[key];
      }
    }

    if (req.body.slug !== undefined && String(req.body.slug).trim()) {
      event.slug = await ensureUniqueSlug(slugify(req.body.slug), event._id);
    }

    await event.save();

    return res.json({
      message: "Event updated successfully",
      event,
    });
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findOneAndDelete({
      _id: req.params.id,
      organization: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    await Registration.deleteMany({ event: event._id });

    return res.json({ message: "Event deleted successfully" });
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
      return res.status(404).json({ message: "Event not found" });
    }

    const { search = "", ticket = "", status = "" } = req.query;
    const query = { event: event._id };

    if (ticket) {
      query.ticketCategoryId = ticket;
    }
    if (status) {
      query.status = status;
    }
    if (String(search).trim()) {
      const regex = new RegExp(String(search).trim(), "i");
      query.$or = [
        { registrationId: regex },
        { participantName: regex },
        { participantEmail: regex },
      ];
    }

    const registrations = await Registration.find(query)
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ registrations });
  } catch (error) {
    next(error);
  }
};

const cancelRegistration = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const registration = await Registration.findOne({
      _id: req.params.regId,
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
      { _id: event._id },
      { $inc: { "ticketCategories.$[elem].registeredCount": -1 } },
      {
        arrayFilters: [
          {
            "elem.id": registration.ticketCategoryId,
            "elem.registeredCount": { $gt: 0 },
          },
        ],
      }
    );

    return res.json({
      message: "Registration cancelled and seat released",
      registration,
    });
  } catch (error) {
    next(error);
  }
};

const exportParticipantsCsv = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    }).lean();

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const registrations = await Registration.find({ event: event._id })
      .sort({ createdAt: -1 })
      .lean();

    const customFieldNames = (event.formFields || [])
      .map((f) => f.name)
      .filter(
        (name) =>
          !["fullName", "name", "participantName", "email", "participantEmail"].includes(name)
      );

    const headers = [
      "Registration ID",
      "Participant Name",
      "Email",
      "Ticket Tier",
      "Status",
      "Registered At",
      ...customFieldNames,
    ];

    const rows = registrations.map((reg) => {
      const respObj =
        reg.responses instanceof Map
          ? Object.fromEntries(reg.responses)
          : reg.responses || {};

      return [
        escapeCsvValue(reg.registrationId),
        escapeCsvValue(reg.participantName),
        escapeCsvValue(reg.participantEmail),
        escapeCsvValue(reg.ticketCategoryName),
        escapeCsvValue(reg.status),
        escapeCsvValue(reg.createdAt ? new Date(reg.createdAt).toISOString() : ""),
        ...customFieldNames.map((field) => escapeCsvValue(respObj[field])),
      ].join(",");
    });

    const csvContent = [headers.map(escapeCsvValue).join(","), ...rows].join("\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${event.slug}-participants.csv"`
    );
    return res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createEvent,
  getMyEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  getEventParticipants,
  cancelRegistration,
  exportParticipantsCsv,
};