const coachService = require("../services/coachService");

exports.getDashboard = async (req, res) => {
    try {
        const coachId = req.user.userId;
        const playersThisMonth = await coachService.getPlayersThisMonth(coachId);
        const coachName = await coachService.getCoachName(coachId);
        const totalPlayers = await coachService.getRegisteredPlayers(coachId);
        const unreadMessages = await coachService.getUnreadMessages(coachId);
        const lastMatch = await coachService.getLastMatch(coachId);
        const totalMatches = await coachService.getTotalMatches(coachId);
        const averageRating = await coachService.getAverageRating(coachId);
        const topPlayers = await coachService.getTopPlayers(coachId);
        const recentActivity = await coachService.getRecentActivity(coachId);

        res.json({
            coachName,
            totalPlayers,
            totalMatches,
            averageRating,
            unreadMessages,
            lastMatch,
            topPlayers,
            recentActivity,
            playersThisMonth
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Failed to load dashboard",
        });
    }
};