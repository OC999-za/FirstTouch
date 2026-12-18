
const notificationModel = require("../models/notificationModel");
//Mangethe
const db = require("../config/db"); 

/**
 * Create a new notification
 */
async function createNotification(data) {
    try {
        const { userId, type, title, message, relatedId, playerId } = data;
        
        if (!userId || !type || !title || !message) {
            console.error("Missing required notification fields:", { userId, type, title, message });
            return null;
        }
        
        console.log(`Creating notification for user ${userId}: ${title}`);
        
        const notificationId = await notificationModel.createNotification(
            userId,
            type,
            title,
            message,
            relatedId || null,
            playerId || null
        );
        
        console.log(`Notification created with ID: ${notificationId}`);
        return notificationId;
    } catch (error) {
        console.error("Failed to create notification:", error);
        return null;
    }
}

/**
 * Get notifications for a user
 */
async function getNotifications(userId, limit = 10, offset = 0) {
    try {
        const notifications = await notificationModel.getNotifications(userId, limit, offset);
        return notifications;
    } catch (error) {
        console.error("Failed to get notifications:", error);
        return [];
    }
}

/**
 * Get unread notification count
 */
async function getUnreadCount(userId) {
    try {
        const count = await notificationModel.getUnreadCount(userId);
        return count;
    } catch (error) {
        console.error("Failed to get unread count:", error);
        return 0;
    }
}

/**
 * Mark a notification as read
 */
async function markAsRead(notificationId, userId) {
    try {
        const result = await notificationModel.markAsRead(notificationId, userId);
        return result;
    } catch (error) {
        console.error("Failed to mark notification as read:", error);
        return false;
    }
}

/**
 * Mark all notifications as read
 */
async function markAllAsRead(userId) {
    try {
        const count = await notificationModel.markAllAsRead(userId);
        return count;
    } catch (error) {
        console.error("Failed to mark all as read:", error);
        return 0;
    }
}

/**
 * Delete a notification
 */
async function deleteNotification(notificationId, userId) {
    try {
        const result = await notificationModel.deleteNotification(notificationId, userId);
        return result;
    } catch (error) {
        console.error("Failed to delete notification:", error);
        return false;
    }
}


/**
 * Notify all active admins about an event
 */
async function notifyAdmins(type, title, message, relatedId = null, playerId = null) {
    try {
        const [admins] = await db.query(
            "SELECT UserID FROM `user` WHERE role = 'Admin' AND isActive = TRUE"
        );
        if (admins.length === 0) {
            console.log("No active admins to notify.");
            return;
        }

        for (const admin of admins) {
            await createNotification({
                userId: admin.UserID,
                type: type,
                title: title,
                message: message,
                relatedId: relatedId,
                playerId: playerId,
            });
        }
        console.log(` Notified ${admins.length} admins about "${title}"`);
    } catch (error) {
        console.error("Failed to notify admins:", error);
    }
}

module.exports = {
    createNotification,
    getNotifications,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    notifyAdmins,
};