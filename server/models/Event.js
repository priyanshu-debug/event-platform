const mongoose = require("mongoose");

const landingSectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      enum: ["hero", "about", "agenda", "speakers", "faq", "custom"],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: "", trim: true },
    content: { type: String, default: "" },
    imageUrl: { type: String, default: "" },
    order: { type: Number, required: true },
    visible: { type: Boolean, default: true },
  },
  { _id: false }
);

const formFieldSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["text", "email", "phone", "number", "textarea", "select", "checkbox"],
      required: true,
    },
    placeholder: { type: String, default: "", trim: true },
    options: [{ type: String, trim: true }],
    required: { type: Boolean, default: false },
    order: { type: Number, required: true },
  },
  { _id: false }
);

const ticketCategorySchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    capacity: { type: Number, required: true, min: 1 },
    registeredCount: { type: Number, default: 0, min: 0 },
    salesStart: { type: Date },
    salesEnd: { type: Date },
    isActive: { type: Boolean, default: true },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    category: {
      type: String,
      default: "General",
      trim: true,
    },
    mode: {
      type: String,
      enum: ["online", "offline", "hybrid"],
      default: "offline",
    },
    venueOrLink: {
      type: String,
      required: [true, "Venue or meeting link is required"],
      trim: true,
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },
    endDate: {
      type: Date,
      required: [true, "End date is required"],
    },
    registrationDeadline: {
      type: Date,
    },
    contactEmail: {
      type: String,
      required: [true, "Contact email is required"],
      trim: true,
      lowercase: true,
    },
    contactPhone: {
      type: String,
      default: "",
      trim: true,
    },
    bannerUrl: {
      type: String,
      default: "",
    },
    logoUrl: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["draft", "published", "closed", "cancelled"],
      default: "draft",
      index: true,
    },
    theme: {
      primaryColor: { type: String, default: "#0f172a" },
      accentColor: { type: String, default: "#2563eb" },
      fontFamily: { type: String, default: "sans" },
    },
    landingSections: {
      type: [landingSectionSchema],
      default: [],
    },
    formFields: {
      type: [formFieldSchema],
      default: [],
    },
    ticketCategories: {
      type: [ticketCategorySchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Event", eventSchema);