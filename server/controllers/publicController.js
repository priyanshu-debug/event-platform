const crypto = require("crypto");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const { sendRegistrationConfirmation } = require("../utils/mailer");

const generateRegistrationId = () => {
  const year = new Date().getFullYear();
  const code = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `REG-${year}-${code}`;
};

const getPublicEventBySlug = async (req, res, next) => {
  try {
    const slug = req.params.slug.toLowerCase().trim();
    const event = await Event.findOne({ slug })
      .populate("organization", "name logoUrl description")
      .lean();

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const now = new Date();
    const deadlinePassed = event.registrationDeadline
      ? now > new Date(event.registrationDeadline)
      : false;

    const ticketsWithAvailability = (event.ticketCategories || []).map((t) => {
      const remaining = Math.max(0, t.capacity - (t.registeredCount || 0));
      const withinWindow =
        (!t.salesStart || now >= new Date(t.salesStart)) &&
        (!t.salesEnd || now <= new Date(t.salesEnd));
      const available =
        event.status === "published" &&
        !deadlinePassed &&
        t.isActive !== false &&
        withinWindow &&
        remaining > 0;

      return {
        ...t,
        remaining,
        available,
      };
    });

    return res.json({
      event: {
        ...event,
        ticketCategories: ticketsWithAvailability,
        deadlinePassed,
      },
    });
  } catch (error) {
    next(error);
  }
};

const registerForEvent = async (req, res, next) => {
  try {
    const slug = req.params.slug.toLowerCase().trim();
    const { ticketCategoryId, responses = {} } = req.body;

    const event = await Event.findOne({ slug });
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.status !== "published") {
      return res.status(400).json({ message: "Registrations are not open for this event" });
    }

    if (event.registrationDeadline && new Date() > new Date(event.registrationDeadline)) {
      return res.status(400).json({ message: "Registration deadline has passed" });
    }

    const ticket = (event.ticketCategories || []).find((t) => t.id === ticketCategoryId);
    if (!ticket || ticket.isActive === false) {
      return res.status(400).json({ message: "Invalid or inactive ticket category" });
    }

    const now = new Date();
    if (ticket.salesStart && now < new Date(ticket.salesStart)) {
      return res.status(400).json({ message: "Registration window for this ticket has not started" });
    }
    if (ticket.salesEnd && now > new Date(ticket.salesEnd)) {
      return res.status(400).json({ message: "Registration window for this ticket has closed" });
    }

    for (const field of event.formFields || []) {
      const val = responses[field.name];
      if (field.required) {
        const isEmpty =
          val === undefined ||
          val === null ||
          (typeof val === "string" && val.trim() === "") ||
          (field.type === "checkbox" && val !== true);
        if (isEmpty) {
          return res.status(400).json({ message: `${field.label} is required` });
        }
      }
    }

    const participantName = String(
      responses.fullName || responses.name || responses.participantName || ""
    ).trim();
    const participantEmail = String(
      responses.email || responses.participantEmail || ""
    )
      .trim()
      .toLowerCase();

    if (!participantName || !participantEmail) {
      return res.status(400).json({
        message: "Participant name and email address are required",
      });
    }

    const existing = await Registration.findOne({
      event: event._id,
      participantEmail,
      status: "confirmed",
    });

    if (existing) {
      return res.status(409).json({
        message: "This email is already registered for this event",
      });
    }

    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: event._id,
        ticketCategories: {
          $elemMatch: {
            id: ticketCategoryId,
            isActive: { $ne: false },
          },
        },
        $expr: {
          $let: {
            vars: {
              matchedTicket: {
                $first: {
                  $filter: {
                    input: { $ifNull: ["$ticketCategories", []] },
                    as: "t",
                    cond: {
                      $and: [
                        { $eq: ["$$t.id", ticketCategoryId] },
                        { $ne: ["$$t.isActive", false] },
                      ],
                    },
                  },
                },
              },
            },
            in: {
              $lt: [
                { $ifNull: ["$$matchedTicket.registeredCount", 0] },
                "$$matchedTicket.capacity",
              ],
            },
          },
        },
      },
      {
        $inc: { "ticketCategories.$[elem].registeredCount": 1 },
      },
      {
        arrayFilters: [
          {
            "elem.id": ticketCategoryId,
            "elem.isActive": { $ne: false },
          },
        ],
        returnDocument: "after",
      }
    );

    if (!updatedEvent) {
      return res.status(409).json({
        message: "Selected ticket category is sold out",
      });
    }

    const registrationId = generateRegistrationId();
    const registration = await Registration.create({
      event: event._id,
      organization: event.organization,
      registrationId,
      ticketCategoryId: ticket.id,
      ticketCategoryName: ticket.name,
      participantName,
      participantEmail,
      responses,
      status: "confirmed",
    });

    if (typeof sendRegistrationConfirmation === "function") {
      sendRegistrationConfirmation({
        to: participantEmail,
        participantName,
        eventTitle: event.title,
        registrationId,
        ticketCategoryName: ticket.name,
        startDate: event.startDate,
        venueOrLink: event.venueOrLink,
      }).catch(() => {});
    }

    return res.status(201).json({
      message: "Registration confirmed",
      registration,
    });
  } catch (error) {
    next(error);
  }
};

const lookupRegistration = async (req, res, next) => {
  try {
    const slug = req.params.slug.toLowerCase().trim();
    const { registrationId = "", email = "" } = req.query;

    if (!registrationId.trim() && !email.trim()) {
      return res
        .status(400)
        .json({ message: "Provide a Registration ID or registered email address" });
    }

    const event = await Event.findOne({ slug }).lean();
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const filter = { event: event._id };
    if (registrationId.trim()) {
      filter.registrationId = registrationId.trim().toUpperCase();
    }
    if (email.trim()) {
      filter.participantEmail = email.trim().toLowerCase();
    }

    const reg = await Registration.findOne(filter).lean();
    if (!reg) {
      return res.status(404).json({ message: "No matching registration found" });
    }

    return res.json({
      registration: {
        registrationId: reg.registrationId,
        participantName: reg.participantName,
        participantEmail: reg.participantEmail,
        ticketCategoryName: reg.ticketCategoryName,
        status: reg.status,
        createdAt: reg.createdAt,
        eventTitle: event.title,
        startDate: event.startDate,
        venueOrLink: event.venueOrLink,
        mode: event.mode,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicEventBySlug,
  registerForEvent,
  lookupRegistration,
};