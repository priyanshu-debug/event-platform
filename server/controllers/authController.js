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
        .json({ message: "Name, email, phone, and password are required" });
    }

    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await Organization.findOne({ email: normalizedEmail });
    if (existing) {
      return res
        .status(409)
        .json({ message: "An organization with this email already exists" });
    }

    const org = await Organization.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: String(phone).trim(),
      password,
      logoUrl: (logoUrl || "").trim(),
      description: (description || "").trim(),
    });

    const token = signToken(org._id);

    return res.status(201).json({
      message: "Organization account created",
      token,
      org: org.toSafeJSON ? org.toSafeJSON() : {
        _id: org._id,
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
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const org = await Organization.findOne({ email: normalizedEmail }).select("+password");

    if (!org || !(await org.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = signToken(org._id);

    return res.json({
      message: "Logged in successfully",
      token,
      org: {
        _id: org._id,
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

const getMe = async (req, res, next) => {
  try {
    const org = await Organization.findById(req.org._id);
    if (!org) {
      return res.status(404).json({ message: "Organization not found" });
    }

    return res.json({
      org: {
        _id: org._id,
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

const updateMe = async (req, res, next) => {
  try {
    const { name, phone, logoUrl, description } = req.body;

    const org = await Organization.findById(req.org._id);
    if (!org) {
      return res.status(404).json({ message: "Organization not found" });
    }

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ message: "Organization name cannot be empty" });
      }
      org.name = String(name).trim();
    }

    if (phone !== undefined) {
      if (!String(phone).trim()) {
        return res.status(400).json({ message: "Phone number cannot be empty" });
      }
      org.phone = String(phone).trim();
    }

    if (logoUrl !== undefined) {
      org.logoUrl = String(logoUrl).trim();
    }

    if (description !== undefined) {
      org.description = String(description).trim();
    }

    await org.save();

    return res.json({
      message: "Organization profile updated",
      org: {
        _id: org._id,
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

module.exports = {
  registerOrg,
  loginOrg,
  getMe,
  updateMe,
};