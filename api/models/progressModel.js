const db = require("../config/db");
const { updateTrainingStatus } = require("../controllers/player.Controller");

async function createCheckpoint(checkpointData) {
    const { playerId, coachId, title, category, description, targetDate, linkedDrillId } = checkpointData;
    const [result] = await db.query(
        `INSERT INTO progress_checkpoints 
         (playerId, coachId, title, category, description, targetDate, linkedDrillId) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [playerId, coachId, title, category, description, targetDate, linkedDrillId || null]
    );
    return result.insertId;
}

async function getCheckpointsByCoach(coachId) {
    const [rows] = await db.query(
        `SELECT 
            c.id,
            c.playerId,
            c.coachId,
            c.title,
            c.category,
            c.description,
            c.targetDate,
            c.linkedDrillId,
            c.status,
            c.achievedAt,
            c.createdAt,
            c.updatedAt,
            CONCAT(u.firstName, ' ', u.lastName) AS playerName,
            d.drillName AS linkedDrillName
         FROM progress_checkpoints c
         LEFT JOIN player p ON c.playerId = p.PlayerID
         LEFT JOIN user u ON p.PlayerID = u.UserID
         LEFT JOIN trainingdrill d ON c.linkedDrillId = d.DrillID
         WHERE c.coachId = ?
         ORDER BY c.createdAt DESC`,
        [coachId]
    );
    return rows;
}

async function updateCheckpointStatus(checkpointId, coachId, status) {
    const validStatuses = ['Not Started', 'In Progress', 'Achieved'];
    if (!validStatuses.includes(status)) {
        throw new Error('Invalid status. Must be: Not Started, In Progress, Achieved');
    }

    // If status is 'Achieved', set achievedAt timestamp
    const achievedAt = status === 'Achieved' ? new Date() : null;

    const [result] = await db.query(
        `UPDATE progress_checkpoints 
         SET status = ?, achievedAt = ? 
         WHERE id = ? AND coachId = ?`,
        [status, achievedAt, checkpointId, coachId]
    );
    return result.affectedRows;
}

async function deleteCheckpoint(checkpointId, coachId) {
    const [result] = await db.query(
        `DELETE FROM progress_checkpoints 
         WHERE id = ? AND coachId = ?`,
        [checkpointId, coachId]
    );
    return result.affectedRows;
}

async function getCheckpointsByPlayer(playerId) {
    console.log(" Model query with playerId:", playerId);
    const [rows] = await db.query(
        `SELECT 
            c.id,
            c.playerId,
            c.coachId,
            c.title,
            c.category,
            c.description,
            c.targetDate,
            c.linkedDrillId,
            c.status,
            c.achievedAt,
            c.createdAt,
            c.updatedAt,
            CONCAT(u.firstName, ' ', u.lastName) AS coachName,
            d.drillName AS linkedDrillName
         FROM progress_checkpoints c
         LEFT JOIN coach co ON c.coachId = co.CoachID
         LEFT JOIN user u ON co.CoachID = u.UserID
         LEFT JOIN trainingdrill d ON c.linkedDrillId = d.DrillID
         WHERE c.playerId = ?
         ORDER BY c.createdAt DESC`,
        [playerId]
    );
     console.log("Rows returned:", rows.length);
    return rows;
}

module.exports = { 
    createCheckpoint, 
    getCheckpointsByCoach,
    updateCheckpointStatus,
    deleteCheckpoint,
    getCheckpointsByPlayer 
};