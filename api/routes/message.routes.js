const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");
const messageController = require("../controllers/message.controller");

router.use(authMiddleware);
router.get("/all", messageController.getAllMessages);
router.get("/", messageController.getInbox);
router.get("/unread", messageController.getUnreadCount);
router.post("/", messageController.sendMessage);

router.get("/conversation/:userId", messageController.getConversation);

router.get("/:id", messageController.getMessage);
router.put("/:id/read", messageController.markRead);

module.exports = router;

