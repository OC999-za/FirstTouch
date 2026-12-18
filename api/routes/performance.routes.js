const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");
const performanceController = require("../controllers/performance.controller");

router.get("/trend", authMiddleware, performanceController.getPerformanceTrend);
router.put("/:matchId/:playerId", authMiddleware, performanceController.updatePerformance);

module.exports = router;

