
const db = require("../config/db");
const notificationService = require("../services/notificationService");
const taskService = require("../services/taskService");


async function getAdminUserId() {
  try {
    const [rows] = await db.query(
      `
      SELECT UserID FROM user 
      WHERE role = 'Admin' 
      ORDER BY UserID ASC 
      LIMIT 1
      `
    );
    return rows.length > 0 ? rows[0].UserID : null;
  } catch (error) {
    console.error("Error fetching admin ID:", error);
    return null;
  }
}

// ── Get transfer status ──
async function getTransferStatus(req, res) {
  try {
    const playerId = parseInt(req.params.playerId, 10);
    const recruiterId = req.user.userId;
    
    if (!playerId || isNaN(playerId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid player ID",
      });
    }

    const [transfers] = await db.query(
      `
      SELECT 
        t.TransferID,
        t.playerId,
        t.recruiterId,
        t.coachId,
        t.status,
        t.notes,
        t.requestedAt,
        t.clearanceFileName,
        t.clearanceFileSize,
        t.clearanceFilePath AS clearanceLocalUrl,
        t.clearanceUploadedAt,
        t.adminNote,
        t.completedAt,
        u_recruiter.firstName AS recruiterFirstName,
        u_recruiter.lastName AS recruiterLastName,
        u_coach.firstName AS coachFirstName,
        u_coach.lastName AS coachLastName,
        p.firstName AS playerFirstName,
        p.lastName AS playerLastName,
        CASE WHEN t.recruiterId = ? THEN TRUE ELSE FALSE END AS isMyTransfer
      FROM transfer t
      JOIN user u_recruiter ON t.recruiterId = u_recruiter.UserID
      JOIN user u_coach ON t.coachId = u_coach.UserID
      JOIN user p ON t.playerId = p.UserID
      WHERE t.playerId = ?
      ORDER BY t.requestedAt DESC
      `,
      [recruiterId, playerId]
    );

    res.status(200).json({
      success: true,
      transfers: transfers || [],
      transfer: transfers.length > 0 ? transfers[0] : null,
    });
  } catch (error) {
    console.error("Get transfer status error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

// ── Initiate transfer ──
async function initiateTransfer(req, res) {
  try {
    const recruiterId = req.user.userId;
    const { playerId, coachId, notes } = req.body;

    console.log("Initiating transfer:", { playerId, coachId, recruiterId });

    if (!playerId || !coachId) {
      return res.status(400).json({
        success: false,
        message: "Player ID and Coach ID are required",
      });
    }

    // Check if THIS RECRUITER already has an active transfer
    const [existing] = await db.query(
      `
      SELECT TransferID, status FROM transfer 
      WHERE playerId = ? 
        AND recruiterId = ? 
        AND status NOT IN ('approved', 'rejected')
      `,
      [playerId, recruiterId]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: "You already have an active transfer request for this player.",
      });
    }

    // Create transfer
    const [result] = await db.query(
      `
      INSERT INTO transfer (playerId, recruiterId, coachId, status, notes, requestedAt)
      VALUES (?, ?, ?, 'clearance_requested', ?, NOW())
      `,
      [playerId, recruiterId, coachId, notes || null]
    );

    // Get player details for notification
    const [playerDetails] = await db.query(
      `
      SELECT firstName, lastName FROM user WHERE UserID = ?
      `,
      [playerId]
    );
    const playerName = playerDetails.length > 0 
      ? `${playerDetails[0].firstName} ${playerDetails[0].lastName}` 
      : "a player";

    console.log(`Creating notifications for player ${playerName} (ID: ${playerId})`);

    // Send notification to coach
    try {
      const result = await notificationService.createNotification({
        userId: coachId,
        type: "TRANSFER_REQUEST",
        title: "New Transfer Request",
        message: `A recruiter has initiated a transfer request for ${playerName}. Please upload a clearance letter.`,
        relatedId: playerId, 
        playerId: playerId,   //
      });
      console.log(`Notification sent to coach ${coachId} with playerId: ${playerId}, notificationId: ${result}`);
    } catch (notifError) {
      console.error("Failed to send notification to coach:", notifError.message);
    }

    try {
      await taskService.createTask({
        userId: coachId,
        type: taskService.TASK_TYPES.UPLOAD_CLEARANCE_LETTER,
        entityType: taskService.ENTITY_TYPES.TRANSFER,
        entityId: result.insertId,
        title: "Upload clearance letter",
        description: `Upload a clearance letter for ${playerName} to proceed with the transfer.`,
        relatedId: playerId,
        playerId: playerId,
      });
    } catch (taskError) {
      console.error("Failed to create clearance task for coach:", taskError.message);
    }

    // Send notification to admin
    const adminId = await getAdminUserId();
    if (adminId) {
      try {
        const result = await notificationService.createNotification({
          userId: adminId,
          type: "TRANSFER_REQUEST",
          title: "New Transfer Request",
          message: `A new transfer request has been initiated for ${playerName}. Awaiting coach clearance letter.`,
          relatedId: playerId,
          playerId: playerId,
        });
        console.log(`Notification sent to admin ${adminId} with playerId: ${playerId}, notificationId: ${result}`);
      } catch (notifError) {
        console.error("Failed to send notification to admin:", notifError.message);
      }
    }

    // Send notification to recruiter (confirmation)
    try {
      const result = await notificationService.createNotification({
        userId: recruiterId,
        type: "TRANSFER_REQUEST",
        title: "Transfer Request Sent",
        message: `Your transfer request for ${playerName} has been sent to the coach. You will be notified when they respond.`,
        relatedId: playerId,
        playerId: playerId,
      });
      console.log(`Notification sent to recruiter ${recruiterId} with playerId: ${playerId}, notificationId: ${result}`);
    } catch (notifError) {
      console.error("Failed to send notification to recruiter:", notifError.message);
    }

    res.status(201).json({
      success: true,
      transferId: result.insertId,
      message: "Transfer request initiated successfully",
    });
  } catch (error) {
    console.error("Initiate transfer error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

// ── Upload clearance letter (coach only) ──
async function uploadClearance(req, res) {
  try {
    const transferId = parseInt(req.params.transferId, 10);
    const coachId = req.user.userId;
    
    console.log("Upload clearance request:", { transferId, coachId });
    console.log("File:", req.file);

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file was uploaded. Please select a PDF, JPG, or PNG file.",
      });
    }

    const file = req.file;
    const fileName = file.originalname;
    const fileSize = (file.size / (1024 * 1024)).toFixed(1) + " MB";
    const filePath = `/uploads/clearance/${file.filename}`;

    // UPDATE transfer with clearance info
    const [result] = await db.query(
      `
      UPDATE transfer 
      SET 
        status = 'clearance_uploaded',
        clearanceFileName = ?,
        clearanceFileSize = ?,
        clearanceFilePath = ?,
        clearanceUploadedAt = NOW()
      WHERE TransferID = ? AND coachId = ?
      `,
      [fileName, fileSize, filePath, transferId, coachId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Transfer not found or you don't have permission to upload.",
      });
    }

    try {
      await taskService.completeTaskByEntity(
        taskService.ENTITY_TYPES.TRANSFER,
        transferId,
        taskService.TASK_TYPES.UPLOAD_CLEARANCE_LETTER
      );
    } catch (taskError) {
      console.error("Failed to complete clearance task:", taskError.message);
    }

    const [details] = await db.query(
      `
      SELECT 
        t.recruiterId,
        t.playerId,
        p.firstName AS playerFirstName,
        p.lastName AS playerLastName,
        p.UserID AS PlayerID
      FROM transfer t
      JOIN user p ON t.playerId = p.UserID
      WHERE t.TransferID = ?
      `,
      [transferId]
    );

    const playerName = details.length > 0 
      ? `${details[0].playerFirstName} ${details[0].playerLastName}` 
      : "a player";
    const playerId = details.length > 0 ? details[0].playerId : null;

    console.log(`Upload clearance - Using playerId: ${playerId} for notifications`);

    // Send notification to admin
    const adminId = await getAdminUserId();
    if (adminId && playerId) {
      try {
        const result = await notificationService.createNotification({
          userId: adminId,
          type: "CLEARANCE_UPLOADED",
          title: "Clearance Letter Uploaded",
          message: `A coach has uploaded a clearance letter for ${playerName}. Please review and approve.`,
          relatedId: playerId,
          playerId: playerId,
        });
        console.log(` Notification sent to admin ${adminId} with playerId: ${playerId}, notificationId: ${result}`);
      } catch (notifError) {
        console.error("Failed to send notification to admin:", notifError.message);
      }

      try {
        await taskService.createTask({
          userId: adminId,
          type: taskService.TASK_TYPES.REVIEW_CLEARANCE_LETTER,
          entityType: taskService.ENTITY_TYPES.TRANSFER,
          entityId: transferId,
          title: "Review clearance letter",
          description: `Review the clearance letter uploaded for ${playerName} and approve or reject the transfer.`,
          relatedId: playerId,
          playerId: playerId,
        });
      } catch (taskError) {
        console.error("Failed to create review task for admin:", taskError.message);
      }
    }

    // Send notification to recruiter
    if (details.length > 0 && details[0].recruiterId && playerId) {
      try {
        const result = await notificationService.createNotification({
          userId: details[0].recruiterId,
          type: "CLEARANCE_UPLOADED",
          title: "Clearance Letter Uploaded",
          message: `The coach has uploaded the clearance letter for ${playerName}. Waiting for admin approval.`,
          relatedId: playerId,
          playerId: playerId,
        });
        console.log(`Notification sent to recruiter ${details[0].recruiterId} with playerId: ${playerId}, notificationId: ${result}`);
      } catch (notifError) {
        console.error("Failed to send notification to recruiter:", notifError.message);
      }
    }

    res.status(200).json({
      success: true,
      message: "Clearance letter uploaded successfully",
      file: {
        name: fileName,
        size: fileSize,
      },
    });
  } catch (error) {
    console.error("Upload clearance error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

// ── Approve transfer (admin only) ──
async function approveTransfer(req, res) {
  try {
    const transferId = parseInt(req.params.transferId, 10);

    await db.query(
      `
      UPDATE transfer 
      SET status = 'approved', completedAt = NOW()
      WHERE TransferID = ?
      `,
      [transferId]
    );

    try {
      await taskService.completeTaskByEntity(
        taskService.ENTITY_TYPES.TRANSFER,
        transferId,
        taskService.TASK_TYPES.REVIEW_CLEARANCE_LETTER
      );
    } catch (taskError) {
      console.error("Failed to complete review task:", taskError.message);
    }

    try {
      await taskService.cancelTasksByEntity(taskService.ENTITY_TYPES.TRANSFER, transferId);
    } catch (taskError) {
      console.error("Failed to cancel outstanding tasks for transfer:", taskError.message);
    }

    const [details] = await db.query(
      `
      SELECT 
        t.recruiterId,
        t.coachId,
        t.playerId,
        p.firstName AS playerFirstName,
        p.lastName AS playerLastName,
        p.UserID AS PlayerID
      FROM transfer t
      JOIN user p ON t.playerId = p.UserID
      WHERE t.TransferID = ?
      `,
      [transferId]
    );

    if (details.length > 0) {
      const { recruiterId, coachId, playerFirstName, playerLastName, playerId } = details[0];
      const playerName = `${playerFirstName} ${playerLastName}`;

      console.log(`Approving transfer - Using playerId: ${playerId} for notifications`);

      // Send notification to recruiter
      await notificationService.createNotification({
        userId: recruiterId,
        type: "TRANSFER_APPROVED",
        title: "Transfer Approved",
        message: `The transfer for ${playerName} has been approved. The player is now cleared to transfer.`,
        relatedId: playerId,
        playerId: playerId,
      });

      // Send notification to coach
      await notificationService.createNotification({
        userId: coachId,
        type: "TRANSFER_APPROVED",
        title: "Transfer Approved",
        message: `The transfer for ${playerName} has been approved. The player is now cleared to transfer.`,
        relatedId: playerId,
        playerId: playerId,
      });

      console.log(`Transfer approved for ${playerName} (Player ID: ${playerId})`);
    }

    res.status(200).json({
      success: true,
      message: "Transfer approved successfully",
    });
  } catch (error) {
    console.error("Approve transfer error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

// ── Reject transfer (admin only) ──
async function rejectTransfer(req, res) {
  try {
    const transferId = parseInt(req.params.transferId, 10);
    const { reason } = req.body;

    await db.query(
      `
      UPDATE transfer 
      SET status = 'rejected', adminNote = ?, completedAt = NOW()
      WHERE TransferID = ?
      `,
      [reason || "No reason provided", transferId]
    );

    try {
      await taskService.cancelTasksByEntity(taskService.ENTITY_TYPES.TRANSFER, transferId);
    } catch (taskError) {
      console.error("Failed to cancel outstanding tasks for transfer:", taskError.message);
    }

    const [details] = await db.query(
      `
      SELECT 
        t.recruiterId,
        t.coachId,
        t.playerId,
        p.firstName AS playerFirstName,
        p.lastName AS playerLastName,
        p.UserID AS PlayerID
      FROM transfer t
      JOIN user p ON t.playerId = p.UserID
      WHERE t.TransferID = ?
      `,
      [transferId]
    );

    if (details.length > 0) {
      const { recruiterId, coachId, playerFirstName, playerLastName, playerId } = details[0];
      const playerName = `${playerFirstName} ${playerLastName}`;
      const rejectionReason = reason || "No reason provided";

      console.log(`Rejecting transfer - Using playerId: ${playerId} for notifications`);

      // Send notification to recruiter
      await notificationService.createNotification({
        userId: recruiterId,
        type: "TRANSFER_REJECTED",
        title: "Transfer Rejected",
        message: `The transfer for ${playerName} has been rejected. Reason: ${rejectionReason}`,
        relatedId: playerId,
        playerId: playerId,
      });

      // Send notification to coach
      await notificationService.createNotification({
        userId: coachId,
        type: "TRANSFER_REJECTED",
        title: "Transfer Rejected",
        message: `The transfer for ${playerName} has been rejected.`,
        relatedId: playerId,
        playerId: playerId,
      });

      console.log(`Transfer rejected for ${playerName} (Player ID: ${playerId})`);
    }

    res.status(200).json({
      success: true,
      message: "Transfer rejected successfully",
    });
  } catch (error) {
    console.error("Reject transfer error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}

// ── Export all functions ──
module.exports = {
  getTransferStatus,
  initiateTransfer,
  uploadClearance,
  approveTransfer,
  rejectTransfer,
};


