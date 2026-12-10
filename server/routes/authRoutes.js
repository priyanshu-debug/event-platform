const express = require("express");
const { protectOrg } = require("../middleware/authMiddleware");
const {
  registerOrg,
  loginOrg,
  getMe,
  updateMe,
} = require("../controllers/authController");

const router = express.Router();

router.post("/register", registerOrg);
router.post("/login", loginOrg);
router.get("/me", protectOrg, getMe);
router.patch("/me", protectOrg, updateMe);

module.exports = router;