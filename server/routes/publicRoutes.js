const express = require("express");
const {
  getPublicEventBySlug,
  registerForEvent,
} = require("../controllers/publicController");

const router = express.Router();

router.get("/events/:slug", getPublicEventBySlug);
router.post("/events/:slug/register", registerForEvent);

module.exports = router;