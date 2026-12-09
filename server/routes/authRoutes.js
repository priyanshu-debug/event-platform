const express = require("express");
const { registerOrg, loginOrg, getMe, logoutOrg } = require("../controllers/authController");
const { protectOrg } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", registerOrg);
router.post("/login", loginOrg);
router.post("/logout", logoutOrg);
router.get("/me", protectOrg, getMe);

module.exports = router;