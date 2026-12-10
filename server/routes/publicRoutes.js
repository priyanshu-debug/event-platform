const express = require("express");
const {
  getPublicEventBySlug,
  registerForEvent,
  lookupRegistration,
} = require("../controllers/publicController");

const router = express.Router();

router.get("/events/:slug", getPublicEventBySlug);
router.post("/events/:slug/register", registerForEvent);
router.get("/events/:slug/registration", lookupRegistration);

module.exports = router;