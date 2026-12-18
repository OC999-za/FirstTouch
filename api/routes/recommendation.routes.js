const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");
const recommendationController = require("../controllers/recommendation.controller");

// GET /api/recruiter/recommendations - Get recommended players
router.get(
    "/recommendations",
    authMiddleware,
    recommendationController.getRecommendations
);

module.exports = router;

