const express = require("express");
const { protectOrg } = require("../middleware/authMiddleware");
const {
  getDashboardData,
  createEvent,
  getMyEventById,
  updateMyEvent,
} = require("../controllers/eventController");

const router = express.Router();

router.use(protectOrg);

router.get("/dashboard", getDashboardData);
router.post("/", createEvent);
router.get("/:id", getMyEventById);
router.put("/:id", updateMyEvent);

module.exports = router;