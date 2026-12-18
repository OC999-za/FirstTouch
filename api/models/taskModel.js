const db = require("../config/db");

const TASK_TYPES = {
  UPLOAD_CLEARANCE_LETTER: "UPLOAD_CLEARANCE_LETTER",
  REVIEW_CLEARANCE_LETTER: "REVIEW_CLEARANCE_LETTER",
  UNREAD_MESSAGES: "UNREAD_MESSAGES",
  REVIEW_MATCH_VIDEO: "REVIEW_MATCH_VIDEO",
};

const ENTITY_TYPES = {
  TRANSFER: "transfer",
  CONVERSATION: "conversation",
  MEDIA: "media",
};

async function createTask(userId, type, entityType, entityId, title, description, relatedId = null, playerId = null) {
  const [result] = await db.query(
    `
    INSERT INTO task (UserID, type, entityType, entityId, title, description, relatedId, playerId)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [userId, type, entityType, entityId, title, description, relatedId, playerId]
  );
  return result.insertId;
}

async function findPendingTask(userId, type, entityType, entityId) {
  const [rows] = await db.query(
    `
    SELECT TaskID FROM task
    WHERE UserID = ? AND type = ? AND entityType = ? AND entityId = ? AND status = 'pending'
    LIMIT 1
    `,
    [userId, type, entityType, entityId]
  );
  return rows.length > 0 ? rows[0].TaskID : null;
}

async function getPendingTasksForUser(userId, limit = 10, offset = 0) {
  const [rows] = await db.query(
    `
    SELECT TaskID, type, entityType, entityId, title, description, status, relatedId, playerId, createdAt
    FROM task
    WHERE UserID = ? AND status = 'pending'
    ORDER BY createdAt DESC
    LIMIT ? OFFSET ?
    `,
    [userId, limit, offset]
  );
  return rows;
}

async function getPendingTaskCount(userId) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS count FROM task WHERE UserID = ? AND status = 'pending'`,
    [userId]
  );
  return rows[0].count;
}

async function completeTasksByEntity(entityType, entityId, type) {
  const [result] = await db.query(
    `
    UPDATE task
    SET status = 'completed', completedAt = NOW()
    WHERE entityType = ? AND entityId = ? AND type = ? AND status = 'pending'
    `,
    [entityType, entityId, type]
  );
  return result.affectedRows;
}

async function cancelTasksByEntity(entityType, entityId) {
  const [result] = await db.query(
    `
    UPDATE task
    SET status = 'cancelled', cancelledAt = NOW()
    WHERE entityType = ? AND entityId = ? AND status = 'pending'
    `,
    [entityType, entityId]
  );
  return result.affectedRows;
}

module.exports = {
  TASK_TYPES,
  ENTITY_TYPES,
  createTask,
  findPendingTask,
  getPendingTasksForUser,
  getPendingTaskCount,
  completeTasksByEntity,
  cancelTasksByEntity,
};
