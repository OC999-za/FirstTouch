const performanceService = require("../services/performanceService");
const coachService = require("../services/coachService");

async function getPerformanceTrend(req, res) {
    try {
        const coachId = req.user.userId;

        const teamId = await coachService.getTeamIdByCoachId(coachId);
        if (!teamId) {
            return res.status(404).json({ 
                message: "You don't have an assigned team yet." 
            });
        }

        const months = parseInt(req.query.months, 10) || 6;
        const finalMonths = Math.min(months, 12);

        const trend = await performanceService.getPerformanceTrend(teamId, finalMonths);

        res.status(200).json(trend);
    } catch (error) {
        console.error("Performance trend error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}

async function updatePerformance(req, res) {
  try {
    const { matchId, playerId } = req.params;
    const updates = req.body;

    // Validate required fields
    if (!matchId || !playerId) {
      return res.status(400).json({
        success: false,
        message: "Match ID and Player ID are required",
      });
    }

    const result = await performanceService.updatePlayerPerformance(matchId, playerId, updates);
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Performance record not found",
      });
    }

    res.json({
      success: true,
      message: "Performance updated successfully",
    });
  } catch (error) {
    console.error("Update performance error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

module.exports = { getPerformanceTrend, updatePerformance };


