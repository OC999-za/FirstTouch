const progressService = require("../services/progressService");

async function createCheckpoint(req, res) {
    try {
        const coachId = req.user.userId;
        const { playerId, title, category, description, targetDate, linkedDrillId } = req.body;

        if (!playerId || !title || !category) {
            return res.status(400).json({ success: false, message: "Player, title and category are required." });
        }

        const checkpointId = await progressService.createCheckpoint({
            playerId,
            coachId,
            title,
            category,
            description,
            targetDate,
            linkedDrillId,
        });

        res.status(201).json({ success: true, checkpointId });
    } catch (error) {
        console.error("Create checkpoint error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
}

async function getCheckpoints(req, res) {
    try {
        const coachId = req.user.userId;
        const checkpoints = await progressService.getCheckpointsForCoach(coachId);
        res.json({ success: true, data: checkpoints });
    } catch (error) {
        console.error("Get checkpoints error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
}

async function updateCheckpointStatus(req, res) {
    try {
        const coachId = req.user.userId;
        const checkpointId = req.params.id;
        const { status } = req.body;

        if (!status) {
            return res.status(400).json({
                success: false,
                message: 'Status is required'
            });
        }

        await progressService.updateCheckpointStatus(checkpointId, coachId, status);

        res.json({
            success: true,
            message: 'Checkpoint status updated successfully'
        });
    } catch (error) {
        console.error('Update checkpoint status error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Internal server error'
        });
    }
}

async function deleteCheckpoint(req, res) {
    try {
        const coachId = req.user.userId;
        const checkpointId = req.params.id;

        await progressService.deleteCheckpoint(checkpointId, coachId);

        res.json({
            success: true,
            message: 'Checkpoint deleted successfully'
        });
    } catch (error) {
        console.error('Delete checkpoint error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Internal server error'
        });
    }
}

async function getPlayerCheckpoints(req, res) {
    console.log("getPlayerCheckpoints called!");
    try {
        const playerId = req.query.playerId? Number(req.query.playerId) : req.user.userId;
        console.log("Fetching checkpoints for playerId:", playerId);
        const checkpoints = await progressService.getCheckpointsForPlayer(playerId);
        console.log(" Checkpoints found:", checkpoints.length);
        res.json({ success: true, data: checkpoints });
    } catch (error) {
        console.error("Get player checkpoints error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
}

module.exports = { 
    createCheckpoint, 
    getCheckpoints,
    updateCheckpointStatus,
    deleteCheckpoint,
    getPlayerCheckpoints 
};