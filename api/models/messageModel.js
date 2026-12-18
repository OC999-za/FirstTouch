const db = require("../config/db");

async function createMessage(senderId, receiverId, subject, message, playerId = null) {
    const [result] = await db.query(
        `
        INSERT INTO message (SenderID, ReceiverID, PlayerID, subject, message)
        VALUES (?, ?, ?, ?, ?)
        `,
        [senderId, receiverId, playerId, subject, message]
    );
    return result.insertId;
}

async function getConversation(userId, otherUserId, limit = 50) {
    const [rows] = await db.query(
        `
        SELECT 
            m.MessageID,
            m.SenderID,
            m.ReceiverID,
            m.subject,
            m.message,
            m.isRead,
            m.createdAt,
            m.updatedAt,
            u_sender.firstName AS senderFirstName,
            u_sender.lastName AS senderLastName,
            u_sender.email AS senderEmail,
            u_sender.role AS senderRole,
            u_receiver.firstName AS receiverFirstName,
            u_receiver.lastName AS receiverLastName,
            u_receiver.email AS receiverEmail,
             u_receiver.role AS receiverRole 
        FROM message m
        JOIN user u_sender ON m.SenderID = u_sender.UserID
        JOIN user u_receiver ON m.ReceiverID = u_receiver.UserID
        WHERE (m.SenderID = ? AND m.ReceiverID = ?)
           OR (m.SenderID = ? AND m.ReceiverID = ?)
        ORDER BY m.createdAt DESC
        LIMIT ?
        `,
        [userId, otherUserId, otherUserId, userId, limit]
    );

    return rows.reverse();
}

async function getMessagesForUser(userId, limit = 20, offset = 0) {
    const [rows] = await db.query(
        `
        SELECT 
            m.MessageID,
            m.SenderID,
            m.ReceiverID,
            m.subject,
            m.message,
            m.isRead,
            m.createdAt,
            u_sender.firstName AS senderFirstName,
            u_sender.lastName AS senderLastName,
            u_sender.email AS senderEmail,
            u_receiver.firstName AS receiverFirstName,
            u_receiver.lastName AS receiverLastName,
            p.firstName AS playerFirstName,
            p.lastName AS playerLastName
        FROM message m
        JOIN user u_sender ON m.SenderID = u_sender.UserID
        JOIN user u_receiver ON m.ReceiverID = u_receiver.UserID
        LEFT JOIN player pl ON m.PlayerID = pl.PlayerID
        LEFT JOIN user p ON pl.PlayerID = p.UserID
        WHERE m.SenderID = ? OR m.ReceiverID = ?   
        ORDER BY m.createdAt DESC
        LIMIT ? OFFSET ?
        `,
        [userId, userId, limit, offset]
    );
    return rows;
}

async function getMessageById(messageId, userId) {

    if (!messageId || isNaN(messageId) || !userId || isNaN(userId)) {
        return null;
    }
    const [rows] = await db.query(
        `
        SELECT 
            m.MessageID,
            m.subject,
            m.message,
            m.isRead,
            m.createdAt,
            u_sender.firstName AS senderFirstName,
            u_sender.lastName AS senderLastName,
            u_receiver.firstName AS receiverFirstName,
            u_receiver.lastName AS receiverLastName,
            p.firstName AS playerFirstName,
            p.lastName AS playerLastName
        FROM message m
        JOIN user u_sender ON m.SenderID = u_sender.UserID
        JOIN user u_receiver ON m.ReceiverID = u_receiver.UserID
        LEFT JOIN player pl ON m.PlayerID = pl.PlayerID
        LEFT JOIN user p ON pl.PlayerID = p.UserID
        WHERE m.MessageID = ? AND (m.SenderID = ? OR m.ReceiverID = ?)
        `,
        [messageId, userId, userId]
    );
    return rows.length ? rows[0] : null;
}


async function getMessageSenderId(messageId, userId) {
    if (!messageId || isNaN(messageId) || !userId || isNaN(userId)) {
        return null;
    }
    const [rows] = await db.query(
        `SELECT SenderID FROM message WHERE MessageID = ? AND ReceiverID = ?`,
        [messageId, userId]
    );
    return rows.length ? rows[0].SenderID : null;
}

async function markAsRead(messageId, userId) {
    if (!messageId || isNaN(messageId) || !userId || isNaN(userId)) {
        return null;
    }

    await db.query(
        `
        UPDATE message 
        SET isRead = TRUE 
        WHERE MessageID = ? AND ReceiverID = ?
        `,
        [messageId, userId]
    );
}

async function getUnreadCount(userId) {
    const [rows] = await db.query(
        `
        SELECT COUNT(*) AS unreadCount 
        FROM message 
        WHERE ReceiverID = ? AND isRead = FALSE
        `,
        [userId]
    );
    return rows[0].unreadCount;
}

async function getAllMessagesForUser(userId, limit = 50, offset = 0) {
    const [rows] = await db.query(
        `
        SELECT 
            m.MessageID,
            m.SenderID,
            m.ReceiverID,
            m.subject,
            m.message,
            m.isRead,
            m.createdAt,
            u_sender.firstName AS senderFirstName,
            u_sender.lastName AS senderLastName,
            u_sender.email AS senderEmail,
            u_receiver.firstName AS receiverFirstName,
            u_receiver.lastName AS receiverLastName,
            p.firstName AS playerFirstName,
            p.lastName AS playerLastName
        FROM message m
        JOIN user u_sender ON m.SenderID = u_sender.UserID
        JOIN user u_receiver ON m.ReceiverID = u_receiver.UserID
        LEFT JOIN player pl ON m.PlayerID = pl.PlayerID
        LEFT JOIN user p ON pl.PlayerID = p.UserID
        WHERE m.SenderID = ? OR m.ReceiverID = ?
        ORDER BY m.createdAt DESC
        LIMIT ? OFFSET ?
        `,
        [userId, userId, limit, offset]
    );
    return rows;
}

module.exports = {
    createMessage,
    getMessagesForUser,
    getMessageById,
    getMessageSenderId,
    markAsRead,
    getUnreadCount,
    getConversation,
    getAllMessagesForUser, 
};


