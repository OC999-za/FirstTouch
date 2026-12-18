// backend/services/teamService.js
const db = require("../config/db");

/**
 * Create a team for a coach using their schoolName as the teamName.
 * If a team already exists, do nothing.
 * @param {number} coachId - The CoachID from the Coach table.
 * @returns {Promise<number>} The TeamID of the created or existing team.
 */
async function ensureTeamForCoach(coachId) {
    // 1. Check if the coach already has a team
    const [existing] = await db.execute(
        "SELECT TeamID FROM team WHERE CoachID = ?",
        [coachId]
    );
    if (existing.length > 0) {
        return existing[0].TeamID;
    }

    // 2. Fetch coach details to get schoolName
    const [coachRows] = await db.execute(
        "SELECT schoolName FROM coach WHERE CoachID = ?",
        [coachId]
    );
    if (coachRows.length === 0) {
        throw new Error(`Coach with ID ${coachId} not found.`);
    }

    const schoolName = coachRows[0].schoolName || "Unnamed Team";

    // 3. Insert new team
    const [result] = await db.execute(
        `INSERT INTO team (CoachID, teamName, region, division) 
         VALUES (?, ?, ?, ?)`,
        [coachId, schoolName, "Unknown", "Unassigned"]
    );

    return result.insertId;
}

module.exports = { ensureTeamForCoach };


