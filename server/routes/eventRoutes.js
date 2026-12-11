const express = require("express");
const router = express.Router();
const {
  createEvent,
  getMyEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  getEventParticipants,
  cancelRegistration,
  exportParticipantsCsv,
} = require("../controllers/eventController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.post("/", createEvent);
router.get("/", getMyEvents);
router.get("/:id", getEventById);
router.put("/:id", updateEvent);
router.delete("/:id", deleteEvent);

router.get("/:id/participants/export", exportParticipantsCsv);
router.get("/:id/participants", getEventParticipants);
router.patch("/:id/participants/:regId/cancel", cancelRegistration);

module.exports = router;