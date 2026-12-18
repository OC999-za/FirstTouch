// routes/transfer.routes.js
const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");
const clearanceUpload = require("../middleware/clearanceUpload.middleware");
const transferController = require("../controllers/transfer.controller");

// Recruiter routes
router.get("/:playerId", authMiddleware, transferController.getTransferStatus);
router.post("/", authMiddleware, transferController.initiateTransfer);

// Coach routes
router.post(
  "/:transferId/clearance",
  authMiddleware,
  clearanceUpload.single("clearance"),
  transferController.uploadClearance
);

// Admin routes
router.put("/:transferId/approve", authMiddleware, transferController.approveTransfer);
router.put("/:transferId/reject", authMiddleware, transferController.rejectTransfer);

module.exports = router;

