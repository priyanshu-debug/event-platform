const crypto = require("crypto");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const { sendRegistrationConfirmation } = require("../utils/mailer");

const getPublicEventBySlug = async (req, res, next) => {
  try {
    const slug = req.params.slug.toLowerCase().trim();
    const event = await Event.findOne({ slug })
      .populate("organization", "name logoUrl description email phone")
      .lean();

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.status === "draft") {
      return res.status(403).json({ message: "This event is not published yet" });
    }

    const now = new Date();
    const deadlinePassed =
      event.registrationDeadline && new Date(event.registrationDeadline) < now;

    const ticketsWithAvailability = (event.ticketCategories || []).map((t) => {
      const remaining = Math.max(0, t.capacity - (t.registeredCount || 0));
      const notStarted = t.salesStart && new Date(t.salesStart) > now;
      const ended = t.salesEnd && new Date(t.salesEnd) < now;
      const available =
        event.status === "published" &&
        !deadlinePassed &&
        t.isActive !== false &&
        !notStarted &&
        !ended &&
        remaining > 0;

      return {
        id: t.id,
        name: t.name,
        description: t.description,
        capacity: t.capacity,
        registeredCount: t.registeredCount || 0,
        remaining,
        available,
      };
    });

    return res.json({
      event: {
        ...event,
        deadlinePassed: Boolean(deadlinePassed),
        ticketCategories: ticketsWithAvailability,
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
      return res.status(400).json({ message: `Registration is ${event.status}` });
    }

    const now = new Date();
    if (event.registrationDeadline && new Date(event.registrationDeadline) < now) {
      return res.status(400).json({ message: "Registration deadline has passed" });
    }

    if (!ticketCategoryId) {
      return res.status(400).json({ message: "Please select a ticket category" });
    }

    const ticket = event.ticketCategories.find((t) => t.id === ticketCategoryId);
    if (!ticket || ticket.isActive === false) {
      return res.status(400).json({ message: "Selected ticket category is unavailable" });
    }

    if (ticket.salesStart && new Date(ticket.salesStart) > now) {
      return res.status(400).json({ message: "Ticket registration has not started yet" });
    }

    if (ticket.salesEnd && new Date(ticket.salesEnd) < now) {
      return res.status(400).json({ message: "Ticket registration window has ended" });
    }

    if ((ticket.registeredCount || 0) >= ticket.capacity) {
      return res.status(400).json({ message: "Sorry, this ticket category is sold out" });
    }

    // Validate dynamic required fields
    for (const field of event.formFields || []) {
      const val = responses[field.name];
      if (field.required) {
        if (field.type === "checkbox") {
          if (val !== true) {
            return res.status(400).json({ message: `${field.label} is required` });
          }
        } else if (val === undefined || val === null || String(val).trim() === "") {
          return res.status(400).json({ message: `${field.label} is required` });
        }
      }
    }

    // Extract standard participant name & email
    const emailField = (event.formFields || []).find((f) => f.type === "email");
    const nameField = (event.formFields || []).find(
      (f) => f.name === "fullName" || f.label.toLowerCase().includes("name")
    );

    const participantEmail = String(
      (emailField && responses[emailField.name]) || responses.email || ""
    )
      .trim()
      .toLowerCase();

    const participantName = String(
      (nameField && responses[nameField.name]) || responses.fullName || responses.name || "Participant"
    ).trim();

    if (!participantEmail || !/^\S+@\S+\.\S+$/.test(participantEmail)) {
      return res.status(400).json({ message: "A valid email address is required" });
    }

    // Prevent duplicate registration with same email for the same event
    const duplicate = await Registration.findOne({
      event: event._id,
      participantEmail,
      status: "confirmed",
    });

    if (duplicate) {
      return res.status(409).json({
        message: "This email is already registered for this event",
        registrationId: duplicate.registrationId,
      });
    }

    // Atomically reserve a seat
    const seatUpdate = await Event.updateOne(
      {
        _id: event._id,
        ticketCategories: {
          $elemMatch: {
            id: ticket.id,
            isActive: { $ne: false },
            $expr: { $lt: ["$registeredCount", "$capacity"] },
          },
        },
      },
      {
        $inc: { "ticketCategories.$.registeredCount": 1 },
      }
    );

    if (seatUpdate.modifiedCount === 0) {
      return res.status(400).json({ message: "No seats remaining for this ticket category" });
    }

    const registrationId = `REG-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const registration = await Registration.create({
      event: event._id,
      organization: event.organization,
      registrationId,
      participantName,
      participantEmail,
      ticketCategoryId: ticket.id,
      ticketCategoryName: ticket.name,
      responses,
      status: "confirmed",
    });

    // Send email asynchronously without blocking response failure
    sendRegistrationConfirmation({
      to: participantEmail,
      participantName,
      eventTitle: event.title,
      registrationId,
      ticketCategoryName: ticket.name,
      startDate: event.startDate,
      venueOrLink: event.venueOrLink,
      mode: event.mode,
      contactEmail: event.contactEmail,
    }).catch((err) => console.error("Confirmation email error:", err.message));

    return res.status(201).json({
      message: "Registration confirmed!",
      registration: {
        registrationId: registration.registrationId,
        participantName: registration.participantName,
        participantEmail: registration.participantEmail,
        ticketCategoryName: registration.ticketCategoryName,
        createdAt: registration.createdAt,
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


module.exports = { getPublicEventBySlug, registerForEvent };