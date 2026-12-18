const shortlistService = require("../services/shortlistService");

async function getShortlist(req, res) {
    try {
        const recruiterId = req.user.userId;
        const limit = parseInt(req.query.limit, 10) || 20;
        const finalLimit = Math.min(limit, 100);
        const offset = parseInt(req.query.offset, 10) || 0;

        const players = await shortlistService.getShortlist(recruiterId, finalLimit, offset);

        res.status(200).json({
            success: true,
            count: players.length,
            players: players,
            pagination: {
                limit: finalLimit,
                offset: offset,
            }
        });
    } catch (error) {
        console.error("Get shortlist error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

async function addToShortlist(req, res) {
    try {
        const recruiterId = req.user.userId;
        const { playerId, notes } = req.body;

        if (!playerId) {
            return res.status(400).json({
                success: false,
                message: "Player ID is required"
            });
        }

        const entry = await shortlistService.addToShortlist(recruiterId, playerId, notes || '');

        res.status(201).json({
            success: true,
            message: "Player added to shortlist",
            shortlist: entry
        });
    } catch (error) {
        console.error("Add to shortlist error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

async function removeFromShortlist(req, res) {
    try {
        const recruiterId = req.user.userId;
        const playerId = parseInt(req.params.playerId, 10);

        if (!playerId) {
            return res.status(400).json({
                success: false,
                message: "Player ID is required"
            });
        }

        const deleted = await shortlistService.removeFromShortlist(recruiterId, playerId);

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Player not found in shortlist"
            });
        }

        res.status(200).json({
            success: true,
            message: "Player removed from shortlist"
        });
    } catch (error) {
        console.error("Remove from shortlist error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

async function checkShortlist(req, res) {
    try {
        const recruiterId = req.user.userId;
        const playerId = parseInt(req.params.playerId, 10);

        if (!playerId) {
            return res.status(400).json({
                success: false,
                message: "Player ID is required"
            });
        }

        const isShortlisted = await shortlistService.isShortlisted(recruiterId, playerId);

        res.status(200).json({
            success: true,
            isShortlisted: isShortlisted
        });
    } catch (error) {
        console.error("Check shortlist error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

module.exports = { getShortlist, addToShortlist, removeFromShortlist, checkShortlist };


