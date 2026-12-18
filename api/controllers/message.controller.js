const messageService = require("../services/messageService");
const userService = require("../services/userService");
const notificationService = require("../services/notificationService");
const taskService = require("../services/taskService");

async function getInbox(req, res) {
  try {
    const userId = req.user.userId;
    const limit = parseInt(req.query.limit, 10) || 20;
    const offset = parseInt(req.query.offset, 10) || 0;

    const messages = await messageService.getInbox(userId, limit, offset);
    res
      .status(200)
      .json({ success: true, messages, pagination: { limit, offset } });
  } catch (error) {
    console.error("Get inbox error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

async function getUnreadCount(req, res) {
  try {
    const userId = req.user.userId;
    const count = await messageService.getUnreadCount(userId);
    res.status(200).json({ success: true, unreadCount: count });
  } catch (error) {
    console.error("Unread count error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

async function sendMessage(req, res) {
  try {
    const senderId = req.user.userId;
    const { receiverId, subject, message, playerId } = req.body;

    if (!receiverId || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: "Receiver, subject, and message are required",
      });
    }

    const messageId = await messageService.sendMessage(
      senderId,
      receiverId,
      subject,
      message,
      playerId || null,
    );

    try {
      const sender = await userService.getUserById(senderId);
      const receiver = await userService.getUserById(receiverId);

      if (receiver && sender && (receiver.role === "Coach" || receiver.role === "Recruiter")) {
        const senderName =
          `${sender.firstName || ""} ${sender.lastName || ""}`.trim() ||
          "Someone";
        const preview = `${message.substring(0, 60)}${message.length > 60 ? "..." : ""}`;

        try {
          await notificationService.createNotification({
            userId: receiverId,
            type: "MESSAGE_RECEIVED",
            title: `New message from ${senderName}`,
            message: `${senderName}: ${preview}`,
            relatedId: messageId,
            playerId: playerId || null,
          });
        } catch (notifError) {
          console.error("Failed to create message notification:", notifError.message);
        }

        try {
          await taskService.createTask({
            userId: receiverId,
            type: taskService.TASK_TYPES.UNREAD_MESSAGES,
            entityType: taskService.ENTITY_TYPES.CONVERSATION,
            entityId: senderId,
            title: `Unread messages from ${senderName}`,
            description: `You have unread messages from ${senderName}. Open the conversation to check them.`,
            relatedId: messageId,
            playerId: playerId || null,
          });
        } catch (taskError) {
          console.error("Failed to create unread-messages task:", taskError.message);
        }
      }
    } catch (sideEffectError) {
      console.error("Failed to create message side effects:", sideEffectError);
    }

    res.status(201).json({
      success: true,
      message: "Message sent",
      messageId,
    });
  } catch (error) {
    console.error("Send message error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

async function getMessage(req, res) {
  try {
    const userId = req.user.userId;
    const messageId = parseInt(req.params.id, 10);

    const message = await messageService.getMessage(messageId, userId);
    if (!message || isNaN(messageId)) {
      return res
        .status(404)
        .json({ success: false, message: "Message not found" });
    }

    
    if (message.receiverFirstName && message.receiverLastName) {

    }

    res.status(200).json({ success: true, message });
  } catch (error) {
    console.error("Get message error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

async function markRead(req, res) {
  try {
    const userId = req.user.userId;
    const messageId = parseInt(req.params.id, 10);

    const senderId = await messageService.getMessageSenderId(messageId, userId);

    await messageService.markRead(messageId, userId);

    if (senderId) {
      try {
        await taskService.completeTaskByEntity(
          taskService.ENTITY_TYPES.CONVERSATION,
          senderId,
          taskService.TASK_TYPES.UNREAD_MESSAGES
        );
      } catch (taskError) {
        console.error("Failed to complete unread-messages task:", taskError.message);
      }
    }

    res.status(200).json({ success: true, message: "Message marked as read" });
  } catch (error) {
    console.error("Mark read error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

async function getConversation(req, res) {
  try {
    const userId = req.user.userId;
    const otherUserId = parseInt(req.params.userId, 10);

    if (!otherUserId) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const limit = parseInt(req.query.limit, 10) || 50;

    const messages = await messageService.getConversation(
      userId,
      otherUserId,
      limit,
    );

    res.status(200).json({
      success: true,
      messages,
    });
  } catch (error) {
    console.error("Get conversation error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

async function getAllMessages(req, res) {
  try {
    const userId = req.user.userId;
    const limit = parseInt(req.query.limit, 10) || 50;
    const offset = parseInt(req.query.offset, 10) || 0;

    const messages = await messageService.getAllMessages(userId, limit, offset);
    res.status(200).json({
      success: true,
      messages,
      pagination: { limit, offset },
    });
  } catch (error) {
    console.error("Get all messages error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

module.exports = {
  getInbox,
  getUnreadCount,
  sendMessage,
  getMessage,
  markRead,
  getConversation,
  getAllMessages,
};




