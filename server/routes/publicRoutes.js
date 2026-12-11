const express = require("express");
const router = express.Router();
const {
  getPublicEventBySlug,
  registerForEvent,
  lookupRegistration,
} = require("../controllers/publicController");

router.get("/events/:slug", getPublicEventBySlug);
router.post("/events/:slug/register", registerForEvent);
router.get("/events/:slug/registration", lookupRegistration);

module.exports = router;