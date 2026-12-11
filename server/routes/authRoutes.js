const express = require("express");
const router = express.Router();
const {
  registerOrg,
  loginOrg,
  getMe,
  updateProfile,
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

router.post("/register", registerOrg);
router.post("/login", loginOrg);
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);

module.exports = router;