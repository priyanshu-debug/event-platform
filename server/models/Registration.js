const mongoose = require("mongoose");

const registrationSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    registrationId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    ticketCategoryId: { type: String, required: true },
    ticketCategoryName: { type: String, required: true },
    participantName: { type: String, required: true, trim: true },
    participantEmail: { type: String, required: true, lowercase: true, trim: true },
    responses: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: { type: String, enum: ["confirmed", "cancelled"], default: "confirmed" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Registration", registrationSchema);