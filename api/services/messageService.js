const messageModel = require("../models/messageModel");
//Mangethe
const db = require("../config/db");

async function sendMessage(senderId, receiverId, subject, message, playerId = null) {
    return await messageModel.createMessage(senderId, receiverId, subject, message, playerId);
}

async function getInbox(userId, limit, offset) {
    return await messageModel.getMessagesForUser(userId, limit, offset);
}

async function getMessage(messageId, userId) {
    return await messageModel.getMessageById(messageId, userId);
}

async function markRead(messageId, userId) {
    return await messageModel.markAsRead(messageId, userId);
}

async function getMessageSenderId(messageId, userId) {
    return await messageModel.getMessageSenderId(messageId, userId);
}

async function getUnreadCount(userId) {
    return await messageModel.getUnreadCount(userId);
}

async function getConversation(userId, otherUserId, limit) {
    return await messageModel.getConversation(userId, otherUserId, limit);
}

async function getAllMessages(userId, limit, offset) {
    return await messageModel.getAllMessagesForUser(userId, limit, offset);
}


// Check health of the messaging system
async function checkMessagingHealth() {
    try {
        //Check if we can query the Message table
        const [testQuery] = await db.query("SELECT 1 FROM message LIMIT 1");
        if (!testQuery) {
            return { status: 'Critical', details: 'Message table not accessible' };
        }

        //Check for recent message activity last 24 hours
        const [recent] = await db.query(
            `SELECT COUNT(*) AS count FROM message WHERE createdAt > DATE_SUB(NOW(), INTERVAL 24 HOUR)`
        );
        if (recent[0].count === 0) {
            return {
                status: 'Review needed',
                details: 'No message activity in the last 24 hours'
            };
        }

        return {
            status: 'Stable',
            details: `Messages are flowing (${recent[0].count} in last 24h)`
        };
    } catch (error) {
        console.error("Messaging health check error:", error);
        return {
            status: 'Critical',
            details: error.message || 'Messaging service error'
        };
    }
}

module.exports = {
    sendMessage,
    getInbox,
    getMessage,
    markRead,
    getMessageSenderId,
    getUnreadCount,
    getConversation,
    checkMessagingHealth,
    getAllMessages, 
};


