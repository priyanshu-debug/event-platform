const jwt = require("jsonwebtoken");
const Organization = require("../models/Organization");

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized, token missing" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "dev_secret_change_in_production"
    );

    const org = await Organization.findById(decoded.id).select("-password");
    if (!org) {
      return res.status(401).json({ message: "Organization not found" });
    }

    req.org = org;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Not authorized, token invalid or expired" });
  }
};

module.exports = { protect };