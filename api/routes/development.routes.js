const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");
const developmentController = require("../controllers/development.controller");

router.get("/scores", authMiddleware, developmentController.getDevelopmentScores);
router.post("/scores", authMiddleware, developmentController.createDevelopmentScore);

module.exports = router;