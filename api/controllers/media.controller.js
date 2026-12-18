const mediaService = require("../services/mediaService");
const notificationService = require("../services/notificationService");
const taskService = require("../services/taskService");
const db = require("../config/db");

// Every active admin gets a "Review match video" task so it shows on their
// dashboard's Pending Tasks card until the video is approved or rejected.
async function createVideoReviewTasks(mediaId, matchId, description) {
    try {
        const [admins] = await db.query(
            "SELECT UserID FROM `user` WHERE role = 'Admin' AND isActive = TRUE"
        );
        for (const admin of admins) {
            await taskService.createTask({
                userId: admin.UserID,
                type: taskService.TASK_TYPES.REVIEW_MATCH_VIDEO,
                entityType: taskService.ENTITY_TYPES.MEDIA,
                entityId: mediaId,
                title: "Review match video",
                description,
                relatedId: matchId,
            });
        }
    } catch (error) {
        console.error("Failed to create video review tasks:", error.message);
    }
}

//highlight controller
async function uploadHighlight(req, res) {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a video."
            });
        }

        const filePath = req.file.path.replace(/^uploads[\\/]/, "").replace(/\\/g, "/");
        const mediaId = await mediaService.uploadHighlight({
            coachId: req.user.userId,
            playerId: req.params.playerId,
            title: req.body.title,
            description: req.body.description,
            filePath: filePath
        });

        // --- Send notification to all admins ---
        // Get player name
        const [playerRows] = await db.execute(
            `SELECT CONCAT(u.firstName, ' ', u.lastName) AS playerName
             FROM player p
             JOIN user u ON p.PlayerID = u.UserID
             WHERE p.PlayerID = ?`,
            [req.params.playerId]
        );
        const playerName = playerRows.length > 0 ? playerRows[0].playerName : `Player ${req.params.playerId}`;

        const title = `New highlight uploaded`;
        const message = `A new highlight video "${req.body.title}" was uploaded for ${playerName}.`;
        await notificationService.notifyAdmins(
            'VIDEO_UPLOADED',
            title,
            message,
            mediaId,
            req.params.playerId
        );

        return res.status(201).json({
            success: true,
            mediaId,
            message: "Highlight uploaded and awaiting approval."
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to upload highlight reel."
        });
    }
}
//Get match media
async function getMatchMedia(req, res) {
    try {
        const media = await mediaService.getMatchMedia(
            req.params.matchId,
            req.user.userId,
            req.user.role
        );
        return res.status(200).json({
            success: true,
            data: media
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve match media."
        });
    }
}
//Upload Match controller
async function uploadMatch(req, res) {
    try {
        const filePath = req.file.path.replace(/^uploads[\\/]/, "").replace(/\\/g, "/");
        const mediaId = await mediaService.uploadMatch({
            coachId: req.user.userId,
            matchId: req.body.matchId,
            title: req.body.title,
            description: req.body.description,
            filePath: filePath
        });

        // --- Send notification to all admins ---
        // Get match details
        const [matchRows] = await db.execute(
            `SELECT opponentName, matchDate FROM \`match\` WHERE MatchID = ?`,
            [req.body.matchId]
        );
        let opponent = 'unknown opponent';
        let matchDate = '';
        if (matchRows.length > 0) {
            opponent = matchRows[0].opponentName;
            matchDate = new Date(matchRows[0].matchDate).toLocaleDateString();
        }

        const title = `New match video uploaded`;
        const message = `A new match video "${req.body.title}" for the match against ${opponent} on ${matchDate} was uploaded.`;
        await notificationService.notifyAdmins(
            'VIDEO_UPLOADED',
            title,
            message,
            mediaId,
            null  // no specific player for match videos
        );

        await createVideoReviewTasks(
            mediaId,
            req.body.matchId,
            `"${req.body.title}" vs ${opponent}${matchDate ? ` (${matchDate})` : ""} is awaiting approval.`
        );

        return res.status(201).json({
            success: true,
            mediaId,
            message: "Match video uploaded and awaiting approval."
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to upload match video."
        });
    }
}

//Get player media
async function getPlayerMedia(req, res) {

    try {
        const media = await mediaService.getPlayerMedia(
            req.params.playerId,
            req.user.userId,
            req.user.role
        );
        return res.status(200).json({
            success: true,
            data: media
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve player media."
        });
    }
}

//Get all coach uploads
async function getCoachMedia(req, res) {

    try {
        const media = await mediaService.getCoachMedia(
            req.user.userId
        );
        //HTTP response if all video uploads are returned
        return res.status(200).json({
            success: true,
            data: media
        });
    }

    catch (error) {
        console.error(error);
        //HTTP response if there is an internal server error
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve coach uploads."
        });
    }
}

//Get pending media
async function getPendingMedia(req, res) {

    try {

        const media = await mediaService.getPendingMedia();
        //HTTP response if all pending media was returned
        return res.status(200).json({
            success: true,
            data: media
        });

    }
    catch (error) {
        console.error(error);
        //HTTP response if there is an internal server error
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve pending uploads."
        });
    }
}

//Approve media
async function approveMedia(req, res) {

    try {
        await mediaService.approveMedia(req.params.mediaId);
        await taskService.completeTaskByEntity(
            taskService.ENTITY_TYPES.MEDIA,
            req.params.mediaId,
            taskService.TASK_TYPES.REVIEW_MATCH_VIDEO
        );
        //HTTP response if media was successfully approved
        return res.status(200).json({
            success: true,
            message: "Media approved."
        });

    }
    catch (error) {
        console.error(error);
        //HTTP response if there is an internal server error
        return res.status(500).json({
            success: false,
            message: "Failed to approve media."
        });
    }
}

//Reject media
async function rejectMedia(req, res) {

    try {
        await mediaService.rejectMedia(
            req.params.mediaId,
            req.body.reason
        );
        await taskService.completeTaskByEntity(
            taskService.ENTITY_TYPES.MEDIA,
            req.params.mediaId,
            taskService.TASK_TYPES.REVIEW_MATCH_VIDEO
        );
        //HTTP response if media was successfully rejected
        return res.status(200).json({
            success: true,
            message: "Media rejected."
        });
    }
    catch (error) {
        console.error(error);
        //HTTP response if there is an internal server error
        return res.status(500).json({
            success: false,
            message: "Failed to reject media."
        });
    }
}

//delete media
async function deleteMedia(req, res) {

    try {
        await mediaService.deleteMedia(req.params.mediaId);
        await taskService.cancelTasksByEntity(taskService.ENTITY_TYPES.MEDIA, req.params.mediaId);
        //HTTP response if deletion was successful
        return res.status(200).json({
            success: true,
            message: "Media deleted."

        });
    }
    catch (error) {
        //error handling
        console.error(error);
        //HTTP response if there is an internal server error
        return res.status(500).json({
            success: false,
            message: "Failed to delete media."
        });
    }
}

//Update specific media file
async function updateMedia (req, res) {
    try {
        const { mediaId } = req.params;
        const { title, description } = req.body;

        await mediaService.updateMedia(
            mediaId,
            title,
            description
        );

        res.json({
            success: true,
            message: "Highlight updated successfully."
        });

    } catch (err) {
        console.error(err);
        //HTTP response if there is an internal server error
        res.status(500).json({
            success: false,
            message: err.message
        });

    }
};

//exports
module.exports = {uploadHighlight,uploadMatch,getPlayerMedia,getCoachMedia,getPendingMedia,approveMedia,rejectMedia,deleteMedia,updateMedia,getMatchMedia};


