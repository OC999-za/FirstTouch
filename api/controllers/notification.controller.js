
const notificationService = require("../services/notificationService");

/**
 * GET /api/notifications
 * Get notifications for the current user
 */
async function getNotifications(req, res) {
    try {
        const userId = req.user.userId;
        const limit = parseInt(req.query.limit, 10) || 10;
        const offset = parseInt(req.query.offset, 10) || 0;

        const notifications = await notificationService.getNotifications(userId, limit, offset);
        const unreadCount = await notificationService.getUnreadCount(userId);

        res.status(200).json({
            success: true,
            notifications,
            unreadCount,
            pagination: {
                limit,
                offset,
                total: notifications.length,
            },
        });
    } catch (error) {
        console.error("Get notifications error:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Internal server error",
        });
    }
}

/**
 * GET /api/notifications/unread/count
 * Get unread notification count
 */
async function getUnreadCount(req, res) {
    try {
        const userId = req.user.userId;
        const count = await notificationService.getUnreadCount(userId);

        res.status(200).json({
            success: true,
            unreadCount: count,
        });
    } catch (error) {
        console.error("Get unread count error:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Internal server error",
        });
    }
}

/**
 * PUT /api/notifications/:id/read
 * Mark a notification as read
 */
async function markAsRead(req, res) {
    try {
        const userId = req.user.userId;
        const notificationId = parseInt(req.params.id, 10);

        if (!notificationId || isNaN(notificationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID",
            });
        }

        const result = await notificationService.markAsRead(notificationId, userId);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Notification not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Notification marked as read",
        });
    } catch (error) {
        console.error("Mark as read error:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Internal server error",
        });
    }
}

/**
 * PUT /api/notifications/read-all
 * Mark all notifications as read
 */
async function markAllAsRead(req, res) {
    try {
        const userId = req.user.userId;
        const count = await notificationService.markAllAsRead(userId);

        res.status(200).json({
            success: true,
            message: `${count} notifications marked as read`,
            count,
        });
    } catch (error) {
        console.error("Mark all as read error:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Internal server error",
        });
    }
}

/**
 * DELETE /api/notifications/:id
 * Delete a notification
 */
async function deleteNotification(req, res) {
    try {
        const userId = req.user.userId;
        const notificationId = parseInt(req.params.id, 10);

        if (!notificationId || isNaN(notificationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID",
            });
        }

        const result = await notificationService.deleteNotification(notificationId, userId);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Notification not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Notification deleted",
        });
    } catch (error) {
        console.error("Delete notification error:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Internal server error",
        });
    }
}

module.exports = {
    getNotifications,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
};


