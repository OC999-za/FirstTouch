const matchService = require("../services/matchService");
const coachService = require("../services/coachService");
const { exportCSV } = require("../utils/csvExport");

async function getMatches(req, res) {
    try {
        const userId = req.user.userId;
        const role = req.user.role;
       // const isAdmin = role === 'Admin';
       const isAdmin = role?.toLowerCase() === 'admin';
       //console.log("isAdmin:", isAdmin, "teamId:", teamId);
        console.log("Role:", role);
        console.log("isAdmin:", isAdmin);
        let teamId = null;
        if (!isAdmin) {
            teamId = await coachService.getTeamIdByCoachId(userId);
            if (!teamId) {
                return res.status(404).json({
                    success: false,
                    message: "You don't have an assigned team yet. Please contact an admin."
                });
            }
        }

        const limit = parseInt(req.query.limit, 10) || 5;
        const offset = parseInt(req.query.offset, 10) || 0;
        const finalLimit = Math.min(limit, 50);

        const { total, matches } = await matchService.getMatchesWithPerformances(teamId, finalLimit, offset, isAdmin);
        res.status(200).json({ success: true, total, count: matches.length, matches });
    } catch (error) {
        console.error("Error fetching matches:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}

async function createMatch(req, res) {
    try {
        const coachId = req.user.userId;
        const { match, performances } = req.body;

        // Validate request
        if (!match) {
            return res.status(400).json({
                success: false,
                message: "Match data is required"
            });
        }

        if (!performances || !Array.isArray(performances) || performances.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Player performances are required"
            });
        }

        // Validate required fields
        const required = ['opponent', 'date', 'teamScore', 'opponentScore'];
        for (const field of required) {
            if (!match[field]) {
                return res.status(400).json({
                    success: false,
                    message: `Missing required field: ${field}`
                });
            }
        }

        const matchId = await matchService.createMatch(match, performances, coachId);

        res.status(201).json({
            success: true,
            message: "Match recorded successfully",
            matchId: matchId
        });
    } catch (error) {
        console.error("Create match error:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Internal server error"
        });
    }
}

async function getTeamPerformance(req, res) {
    try {
        const coachId = req.user.userId;
        // Use the existing coachService to get the team ID
        const teamId = await coachService.getTeamIdByCoachId(coachId);
        if (!teamId) {
            return res.status(404).json({ success: false, message: "No team found for this coach." });
        }
        const performance = await matchService.getTeamPerformance(teamId);
        res.status(200).json({ success: true, data: performance });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to fetch team performance." });
    }
}



async function exportTeamPerformance(req, res) {
    try {
        const coachId = req.user.userId;
        const teamId = await coachService.getTeamIdByCoachId(coachId);
        if (!teamId) {
            return res.status(404).json({ success: false, message: "No team found for this coach." });
        }
        const performance = await matchService.getTeamPerformance(teamId);
        const data = [{
            'Matches': performance.matches || 0,
            'Wins': performance.wins || 0,
            'Draws': performance.draws || 0,
            'Losses': performance.losses || 0,
            'Goals Scored': performance.goalsScored || 0,
            'Goals Conceded': performance.goalsConceded || 0,
            'Goal Difference': performance.goalDifference || 0,
            'Win Rate (%)': performance.winRate?.toFixed(1) || 0,
        }];
        exportCSV(res, data, 'team_performance');
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to export team performance." });
    }
}

async function getMatchTrend(req, res) {
    try {
        const coachId = req.user.userId;
        const teamId = await coachService.getTeamIdByCoachId(coachId);
        if (!teamId) {
            return res.status(404).json({ success: false, message: "No team found for this coach." });
        }
        const data = await matchService.getMatchTrend(teamId);
        res.status(200).json({ success: true, data });
    } catch (error) {
        console.error("Error in getMatchTrend:", error);
        res.status(500).json({ success: false, message: error.message || "Failed to fetch match trend." });
    }
}

async function approveMatch(req, res) {
    try {
        const matchId = req.params.id;
        await matchService.approveMatch(matchId);
        res.status(200).json({ success: true, message: "Match approved." });
    } catch (error) {
        console.error("Approve match error:", error);
        res.status(500).json({ success: false, message: "Failed to approve match." });
    }
}

async function rejectMatch(req, res) {
    try {
        const matchId = req.params.id;
        const { reason } = req.body;
        await matchService.rejectMatch(matchId, reason);
        res.status(200).json({ success: true, message: "Match rejected." });
    } catch (error) {
        console.error("Reject match error:", error);
        res.status(500).json({ success: false, message: "Failed to reject match." });
    }
}


async function getMatchesForPlayer(req, res) {
    try {
        const playerId = req.params.playerId;

        if (!playerId) {
            return res.status(400).json({
                success: false,
                message: "Player ID is required"
            });
        }

        const matches = await matchService.getMatchesForPlayer(playerId);

        // The coach's comment is the coach's own feedback – other roles
        // keep their own private notes via /:matchId/players/:playerId/notes.
        if (req.user.role !== "Coach") {
            matches.forEach((m) => {
                if (m.playerPerformance) delete m.playerPerformance.coachComment;
            });
        }

        res.status(200).json({
            success: true,
            matches
        });
    } catch (error) {
        console.error("Error fetching player matches:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch player match history"
        });
    }
}

// Private notes: every query is scoped to the logged-in user, so nobody
// (admins included) can read another user's note.
async function getMyMatchNote(req, res) {
    try {
        const { matchId, playerId } = req.params;
        const note = await matchService.getMatchNote(matchId, playerId, req.user.userId);
        res.json({ success: true, ...note });
    } catch (error) {
        console.error("Error fetching match note:", error);
        res.status(500).json({ success: false, message: "Failed to fetch note" });
    }
}

async function saveMyMatchNote(req, res) {
    try {
        const { matchId, playerId } = req.params;
        const { note } = req.body;
        if (typeof note !== "string") {
            return res.status(400).json({ success: false, message: "Note must be text" });
        }
        await matchService.saveMatchNote(matchId, playerId, req.user.userId, note.trim());
        res.json({ success: true, message: "Note saved" });
    } catch (error) {
        console.error("Error saving match note:", error);
        res.status(500).json({ success: false, message: "Failed to save note" });
    }
}

module.exports = {
    getMyMatchNote,
    saveMyMatchNote,
    approveMatch,
    rejectMatch,
    getMatchTrend,
    exportTeamPerformance, 
    getMatches, 
    createMatch,
    getTeamPerformance,
    getMatchesForPlayer
};




