const developmentService = require("../services/developmentService");

async function getDevelopmentScores(req, res) {
    try {
        const playerId = req.query.playerId || req.user.userId;
        const scores = await developmentService.getDevelopmentScoresForPlayer(playerId);
        res.json({ success: true, data: scores });
    } catch (error) {
        console.error("Get development scores error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
}

async function createDevelopmentScore(req, res) {
    try {
        const coachId = req.user.userId;
        const { playerId, mentalScore, progressNote } = req.body;

        if (!playerId) {
            return res.status(400).json({ success: false, message: "Player ID is required" });
        }

        const scoreId = await developmentService.createDevelopmentScore({
            playerId,
            coachId,
            mentalScore: mentalScore ?? null,
            progressNote: progressNote || "",
        });

        res.status(201).json({ success: true, scoreId });
    } catch (error) {
        console.error("Create development score error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
}

module.exports = { getDevelopmentScores, createDevelopmentScore };