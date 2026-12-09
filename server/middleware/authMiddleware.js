const jwt = require("jsonwebtoken");
const Organization = require("../models/Organization");

const protectOrg = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized, token missing" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const org = await Organization.findById(decoded.id).select("-passwordHash");
    if (!org) {
      return res.status(401).json({ message: "Organization not found" });
    }

    if (org.isActive === false) {
      return res.status(403).json({ message: "Organization account is deactivated" });
    }

    req.org = org;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Not authorized, invalid or expired token" });
  }
};

module.exports = { protectOrg };