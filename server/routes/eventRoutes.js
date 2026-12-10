const express = require("express");
const { protectOrg } = require("../middleware/authMiddleware");
const {
  getDashboardData,
  createEvent,
  getMyEventById,
  updateMyEvent,
  getEventParticipants,
  exportEventParticipantsCsv,
  cancelRegistration,
  deleteMyEvent,
} = require("../controllers/eventController");

const router = express.Router();

router.use(protectOrg);

router.get("/dashboard", getDashboardData);
router.post("/", createEvent);
router.get("/:id", getMyEventById);
router.put("/:id", updateMyEvent);
router.delete("/:id", deleteMyEvent);
router.get("/:id/participants", getEventParticipants);
router.get("/:id/participants/export", exportEventParticipantsCsv);
router.patch("/:id/participants/:regId/cancel", cancelRegistration);

module.exports = router;