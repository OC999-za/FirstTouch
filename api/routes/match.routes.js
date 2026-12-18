const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");
const matchController = require("../controllers/match.Controller");

router.get("/coach", authMiddleware, matchController.getMatches);

router.post("/", authMiddleware, matchController.createMatch);

router.get("/reports/teamPerformance", authMiddleware, matchController.getTeamPerformance);
router.get("/export/teamPerformance", authMiddleware, matchController.exportTeamPerformance);
router.get("/trend", authMiddleware, matchController.getMatchTrend);
router.put("/:id/approve", authMiddleware, matchController.approveMatch);
router.put("/:id/reject", authMiddleware, matchController.rejectMatch);
router.get("/player/:playerId", authMiddleware, matchController.getMatchesForPlayer);
router.get("/:matchId/players/:playerId/notes", authMiddleware, matchController.getMyMatchNote);
router.put("/:matchId/players/:playerId/notes", authMiddleware, matchController.saveMyMatchNote);
module.exports = router;

