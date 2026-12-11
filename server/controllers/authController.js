const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Organization = require("../models/Organization");

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || "dev_secret_change_in_production", {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const sanitizeOrg = (orgDoc) => {
  const obj = orgDoc.toObject ? orgDoc.toObject() : { ...orgDoc };
  delete obj.password;
  return obj;
};

const registerOrg = async (req, res, next) => {
  try {
    const { name, email, password, phone, description, logoUrl } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Organization name, email, and password are required",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const exists = await Organization.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).json({
        message: "An organization with this email already exists",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const org = await Organization.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: (phone || "").trim(),
      description: (description || "").trim(),
      logoUrl: (logoUrl || "").trim(),
    });

    const token = signToken(org._id);
    return res.status(201).json({
      message: "Organization registered successfully",
      token,
      organization: sanitizeOrg(org),
    });
  } catch (error) {
    next(error);
  }
};

const loginOrg = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const org = await Organization.findOne({ email: normalizedEmail });
    if (!org) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, org.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = signToken(org._id);
    return res.json({
      message: "Logged in successfully",
      token,
      organization: sanitizeOrg(org),
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    return res.json({ organization: req.org });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, description, logoUrl } = req.body;
    const org = await Organization.findById(req.org._id);

    if (!org) {
      return res.status(404).json({ message: "Organization not found" });
    }

    if (name !== undefined) org.name = String(name).trim();
    if (phone !== undefined) org.phone = String(phone).trim();
    if (description !== undefined) org.description = String(description).trim();
    if (logoUrl !== undefined) org.logoUrl = String(logoUrl).trim();

    await org.save();

    return res.json({
      message: "Organization profile updated",
      organization: sanitizeOrg(org),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerOrg,
  loginOrg,
  getMe,
  updateProfile,
};