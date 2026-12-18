
const db = require("../config/db");




async function createNotification(userId, type, title, message, relatedId = null, playerId = null) {
    if (!userId || isNaN(userId)) {
        console.error("Invalid userId:", userId);
        return null;
    }

    console.log("Inserting notification:", { userId, type, title, relatedId, playerId });

    const [result] = await db.query(
        `
        INSERT INTO notification (UserID, type, title, message, relatedId, playerId)
        VALUES (?, ?, ?, ?, ?, ?)
        `,
        [userId, type, title, message, relatedId, playerId]
    );
    console.log(`Notification inserted with ID: ${result.insertId}, playerId: ${playerId}`);
    return result.insertId;
}
/**
 * Get notifications for a user with pagination
 */
async function getNotifications(userId, limit = 10, offset = 0) {
    const [rows] = await db.query(
        `
        SELECT 
            NotificationID,
            type,
            title,
            message,
            isRead,
            relatedId,
            playerId,
            createdAt
        FROM notification         WHERE UserID = ?
        ORDER BY createdAt DESC
        LIMIT ? OFFSET ?
        `,
        [userId, limit, offset]
    );
    return rows;
}

/**
 * Get unread notification count for a user
 */
async function getUnreadCount(userId) {
    const [rows] = await db.query(
        `
        SELECT COUNT(*) AS count
        FROM notification         WHERE UserID = ? AND isRead = FALSE
        `,
        [userId]
    );
    return rows[0].count;
}

/**
 * Mark a notification as read
 */
async function markAsRead(notificationId, userId) {
    const [result] = await db.query(
        `
        UPDATE notification         SET isRead = TRUE
        WHERE NotificationID = ? AND UserID = ?
        `,
        [notificationId, userId]
    );
    return result.affectedRows > 0;
}

/**
 * Mark all notifications as read for a user
 */
async function markAllAsRead(userId) {
    const [result] = await db.query(
        `
        UPDATE notification         SET isRead = TRUE
        WHERE UserID = ? AND isRead = FALSE
        `,
        [userId]
    );
    return result.affectedRows;
}

/**
 * Delete a notification
 */
async function deleteNotification(notificationId, userId) {
    const [result] = await db.query(
        `
        DELETE FROM notification         WHERE NotificationID = ? AND UserID = ?
        `,
        [notificationId, userId]
    );
    return result.affectedRows > 0;
}

module.exports = {
    createNotification,
    getNotifications,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
};


