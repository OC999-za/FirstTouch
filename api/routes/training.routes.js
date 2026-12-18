const express = require('express');
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");
const trainingController = require('../controllers/training.controller');
const drillController = require("../controllers/drill.controller");

// Coach routes
router.get('/drills', authMiddleware, trainingController.getAllDrills);
router.get('/roster', authMiddleware, trainingController.getTeamRoster);
router.post('/sessions', authMiddleware, trainingController.createSession);
router.get('/sessions', authMiddleware, trainingController.getCoachSessions);

router.get('/player-sessions', authMiddleware, trainingController.getPlayerSessions);
router.put('/player-sessions/:id', authMiddleware, trainingController.updatePlayerSession);

// Player routes
router.get('/my-sessions', authMiddleware, trainingController.getMyTrainingSessions);
router.get('/my-recommendations', authMiddleware, trainingController.getMyRecommendations);

router.get("/drillsbycoach", authMiddleware, drillController.getDrills);
router.post("/drills", authMiddleware, drillController.createDrill);
router.put("/drills/:id", authMiddleware, drillController.updateDrill);
router.delete("/drills/:id", authMiddleware, drillController.deleteDrill);

router.post('/recommendations/generate/player', authMiddleware, trainingController.generatePlayerRecommendation);
router.post('/recommendations/generate/team', authMiddleware, trainingController.generateTeamRecommendation);
router.get('/recommendations/player/:playerId', authMiddleware, trainingController.getPlayerRecommendations);
router.get('/recommendations/team/:teamId', authMiddleware, trainingController.getTeamRecommendations);
//router.put('/recommendations/:id/status', authMiddleware, trainingController.updateRecommendationStatus);
router.get('/players/:playerId/development', authMiddleware, trainingController.getPlayerDevelopment);

router.get('/teams/:teamId/development', authMiddleware, trainingController.getTeamDevelopment);
router.get('/teams/:teamId/recommendations/players', authMiddleware, trainingController.getTeamPlayerRecommendations);

router.get('/coach/team', authMiddleware, trainingController.getCoachTeamData);

router.put('/recommendations/:id/status', authMiddleware, trainingController.updateRecommendationStatus);

module.exports = router;