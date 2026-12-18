const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/auth.middleware");
const imageUpload = require("../middleware/imageUpload.middleware");
const playerController = require("../controllers/player.Controller");

router.get("/dashboard-stats", authMiddleware, playerController.getDashboardStats);

router.get("/top", authMiddleware, playerController.getTopPlayers);
router.get("/me", authMiddleware, playerController.getMyPlayer);
router.get("/:id/profile", authMiddleware, playerController.getPlayerProfile);
router.get("/search", authMiddleware, playerController.searchPlayers);
router.post("/register", authMiddleware, imageUpload.fields([  { name: "playerImage", maxCount: 1 },  { name: "popiaComplianceFormURL", maxCount: 1 }  ]),  playerController.registerPlayer);
//public
router.get("/public", playerController.getAvailablePlayers);

router.get("/", authMiddleware, playerController.getSquad);

router.get(
  "/:id/availability",
  authMiddleware,
  playerController.checkAvailability,
);

// PUT /api/players/:id/availability - UPDATE player availability
router.put(
  "/:id/availability",
  authMiddleware,
  playerController.updateAvailability,
);

router.get("/training-recommendations", authMiddleware, playerController.getTrainingRecommendations);
router.get("/training-sessions", authMiddleware, playerController.getTrainingSessions);
router.put("/training-sessions/:id/status", authMiddleware, playerController.updateTrainingStatus);

router.get("/:id/strengths", authMiddleware, playerController.getPlayerStrengths);
router.get("/strengths", authMiddleware, playerController.getPlayerStrengths);

// Performance metrics
router.get("/:id/performance-metrics", authMiddleware, playerController.getPerformanceMetrics);
router.get("/performance-metrics", authMiddleware, playerController.getPerformanceMetrics);


router.get("/ranking", authMiddleware, playerController.getRankingPlayers);

router.put("/:id/profile", authMiddleware, playerController.updatePlayerProfile);


router.get("/dashboard", authMiddleware, playerController.getDashboard);

router.get('/:id/stats', authMiddleware, playerController.getPlayerStats);

router.get("/team-recommendations", authMiddleware,playerController.getTeamRecommendations);

router.post('/express-interest', authMiddleware, playerController.expressInterest);

router.get("/matches", authMiddleware, playerController.getPlayerMatches);
//consistency report
router.get("/reports/performance-consistency", authMiddleware, playerController.getPerformanceConsistency);

router.get(
  '/:playerId/notes',
  authMiddleware,
  playerController.getPlayerNotes
);

router.post(
  '/:playerId/notes',
  authMiddleware,
  playerController.savePlayerNotes
);

module.exports = router;


