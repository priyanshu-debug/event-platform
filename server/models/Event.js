const mongoose = require("mongoose");

const landingSectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: { type: String, default: "custom" },
    title: { type: String, default: "" },
    subtitle: { type: String, default: "" },
    content: { type: String, default: "" },
    imageUrl: { type: String, default: "" },
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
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
    isActive: { type: Boolean, default: true },
    salesStart: { type: Date, default: null },
    salesEnd: { type: Date, default: null },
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
      default: "text",
    },
    placeholder: { type: String, default: "" },
    options: { type: [String], default: [] },
    required: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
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
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: { type: String, default: "General", trim: true },
    mode: { type: String, enum: ["offline", "online", "hybrid"], default: "offline" },
    venueOrLink: { type: String, required: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    registrationDeadline: { type: Date, default: null },
    contactEmail: { type: String, required: true, lowercase: true, trim: true },
    contactPhone: { type: String, default: "", trim: true },
    bannerUrl: { type: String, default: "", trim: true },
    logoUrl: { type: String, default: "", trim: true },
    status: { type: String, enum: ["draft", "published", "closed"], default: "draft" },
    theme: {
      primaryColor: { type: String, default: "#0f172a" },
      accentColor: { type: String, default: "#2563eb" },
      fontFamily: { type: String, enum: ["sans", "serif", "mono"], default: "sans" },
    },
    landingSections: { type: [landingSectionSchema], default: [] },
    ticketCategories: { type: [ticketCategorySchema], default: [] },
    formFields: { type: [formFieldSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Event", eventSchema);