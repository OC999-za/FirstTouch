
const db = require("../config/db");

async function getDrillsByCoach(coachId) {
    const [rows] = await db.query(
        `SELECT 
            DrillID AS id,
            drillName,
            drillCategory,
            targetSkill,
            drillDescription AS description,
            difficultyLevel,
            targetPosition,
            duration,
            equipmentNeeded,
            coachingTips
         FROM trainingdrill
         WHERE CoachID = ?
         ORDER BY drillName`,
        [coachId]
    );
    return rows;
}

async function createDrill(coachId, drillData) {
    const {
        drillName, drillCategory, targetSkill, description,
        difficultyLevel, targetPosition, duration, equipmentNeeded, coachingTips
    } = drillData;
    const [result] = await db.query(
        `INSERT INTO trainingdrill (
            CoachID, drillName, drillCategory, targetSkill,
            drillDescription, difficultyLevel, targetPosition,
            duration, equipmentNeeded, coachingTips
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [coachId, drillName, drillCategory, targetSkill, description,
         difficultyLevel, targetPosition, duration, equipmentNeeded, coachingTips]
    );
    return result.insertId;
}

async function updateDrill(drillId, coachId, drillData) {
    const {
        drillName, drillCategory, targetSkill, description,
        difficultyLevel, targetPosition, duration, equipmentNeeded, coachingTips
    } = drillData;
    const [result] = await db.query(
        `UPDATE trainingdrill
         SET drillName = ?, drillCategory = ?, targetSkill = ?,
             drillDescription = ?, difficultyLevel = ?, targetPosition = ?,
             duration = ?, equipmentNeeded = ?, coachingTips = ?
         WHERE DrillID = ? AND CoachID = ?`,
        [drillName, drillCategory, targetSkill, description,
         difficultyLevel, targetPosition, duration, equipmentNeeded, coachingTips,
         drillId, coachId]
    );
    return result.affectedRows;
}

async function deleteDrill(drillId, coachId) {
    const [result] = await db.query(
        `DELETE FROM trainingdrill WHERE DrillID = ? AND CoachID = ?`,
        [drillId, coachId]
    );
    return result.affectedRows;
}

async function ensureCoachExists(coachId) {
    // Check if the coach record exists
    const [rows] = await db.query('SELECT CoachID FROM coach WHERE CoachID = ?', [coachId]);
    if (rows.length === 0) {
        
        await db.query('INSERT INTO coach (CoachID, schoolName) VALUES (?, ?)', [coachId, 'Default School']);
    }
}

module.exports = {
    getDrillsByCoach,
    createDrill,
    updateDrill,
    deleteDrill,
    ensureCoachExists,
};