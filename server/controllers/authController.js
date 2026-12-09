const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Organization = require("../models/Organization");

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const registerOrg = async (req, res, next) => {
  try {
    const { name, email, phone, password, logoUrl, description } = req.body;

    if (!name || !email || !phone || !password) {
      return res
        .status(400)
        .json({ message: "Organization name, email, phone, and password are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await Organization.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: "An organization with this email already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const org = await Organization.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      passwordHash,
      logoUrl: (logoUrl || "").trim(),
      description: (description || "").trim(),
    });

    const token = signToken(org._id);

    return res.status(201).json({
      message: "Organization registered successfully",
      token,
      organization: {
        id: org._id,
        name: org.name,
        email: org.email,
        phone: org.phone,
        logoUrl: org.logoUrl,
        description: org.description,
      },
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

    const normalizedEmail = email.trim().toLowerCase();
    const org = await Organization.findOne({ email: normalizedEmail }).select("+passwordHash");

    if (!org) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (org.isActive === false) {
      return res.status(403).json({ message: "Organization account is deactivated" });
    }

    const isMatch = await bcrypt.compare(password, org.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = signToken(org._id);

    return res.json({
      message: "Logged in successfully",
      token,
      organization: {
        id: org._id,
        name: org.name,
        email: org.email,
        phone: org.phone,
        logoUrl: org.logoUrl,
        description: org.description,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res) => {
  return res.json({
    organization: {
      id: req.org._id,
      name: req.org.name,
      email: req.org.email,
      phone: req.org.phone,
      logoUrl: req.org.logoUrl,
      description: req.org.description,
    },
  });
};

const logoutOrg = async (req, res) => {
  return res.json({ message: "Logged out successfully" });
};

module.exports = { registerOrg, loginOrg, getMe, logoutOrg };