// routes/notification.routes.js
const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");
const notificationController = require("../controllers/notification.controller");

// All routes require authentication
router.use(authMiddleware);

// GET /api/notifications - Get all notifications
router.get("/", notificationController.getNotifications);

// GET /api/notifications/unread/count - Get unread count
router.get("/unread/count", notificationController.getUnreadCount);

// PUT /api/notifications/read-all - Mark all as read
router.put("/read-all", notificationController.markAllAsRead);

// PUT /api/notifications/:id/read - Mark single as read
router.put("/:id/read", notificationController.markAsRead);

// DELETE /api/notifications/:id - Delete a notification
router.delete("/:id", notificationController.deleteNotification);

module.exports = router;

