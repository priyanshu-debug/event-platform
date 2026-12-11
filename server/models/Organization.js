const mongoose = require("mongoose");

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    phone: { type: String, default: "", trim: true },
    description: { type: String, default: "", trim: true },
    logoUrl: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Organization", organizationSchema);