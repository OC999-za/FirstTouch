const db = require("../config/db");
const {
  computeDevelopmentScores,
  DEVELOPMENT_STATS_SELECT,
  RECENT_MATCHES_WINDOW,
} = require("../utils/developmentCalculator");


async function getPlayerSessionsWithDetails(playerId) {
    const [rows] = await db.query(
        `SELECT 
            ps.PlayerSessionID AS id,
            ps.PlayerID AS playerId,
            ps.SessionID AS sessionId,
            ps.status,
            ps.coachNotes,
            s.title AS sessionTitle,
            s.date AS sessionDate
         FROM playersession ps
         JOIN trainingsession s ON ps.SessionID = s.SessionID
         WHERE ps.PlayerID = ?
         ORDER BY s.date DESC`,
        [playerId]
    );
    return rows;
}

async function getLatestDevelopment(playerId) {
  const [statRows] = await db.query(
    `SELECT ${DEVELOPMENT_STATS_SELECT}
     FROM (
       SELECT * FROM matchplayerperformance
       WHERE PlayerID = ?
       ORDER BY createdAt DESC
       LIMIT ${RECENT_MATCHES_WINDOW}
     ) mp`,
    [playerId]
  );

  const [manualRows] = await db.query(
    `SELECT mentalScore, progressNote, progressDate
     FROM developmentprogress
     WHERE PlayerID = ?
     ORDER BY progressDate DESC
     LIMIT 1`,
    [playerId]
  );
  const manual = manualRows[0] || {};

  return {
    ...computeDevelopmentScores(statRows[0] || {}),
    mentalScore: manual.mentalScore ?? null,
    progressNote: manual.progressNote ?? null,
    progressDate: manual.progressDate ?? null,
  };
}

// ── NEW: Recommendations ──
async function createPlayerRecommendation(data) {
  const { playerId, drillId, recommendation, priorityLevel, focusArea } = data;
  const [result] = await db.query(
    `INSERT INTO playertrainingrecommendation (PlayerID, TrainingDrillID, recommendation, PriorityLevel, focusArea, status)
     VALUES (?, ?, ?, ?, ?, 'Active')`,
    [playerId, drillId, recommendation, priorityLevel || 'Medium', focusArea]
  );
  return result.insertId;
}

async function createTeamRecommendation(data) {
  const { teamId, drillId, recommendation, priorityLevel, focusArea } = data;
  await db.query(
    `INSERT INTO teamtrainingrecommendation (TeamID, TrainingDrillID, recommendation, PriorityLevel, focusArea, status)
     VALUES (?, ?, ?, ?, ?, 'Active')`,
    [teamId, drillId, recommendation, priorityLevel || 'Medium', focusArea]
  );
}

async function getPlayerRecommendations(playerId) {
  const [rows] = await db.query(
    `SELECT 
       r.RecommendationID AS id,
       r.recommendation,
       r.PriorityLevel AS priorityLevel,
       r.focusArea,
       r.createdAt,
       r.status,
       d.DrillID AS drillId,
       d.drillName,
       d.drillCategory,
       d.duration,
       d.coachingTips
     FROM playertrainingrecommendation r
     JOIN trainingdrill d ON r.TrainingDrillID = d.DrillID
     WHERE r.PlayerID = ?
     ORDER BY 
       FIELD(r.PriorityLevel, 'Critical', 'High', 'Medium', 'Low'),
       r.createdAt DESC`,
    [playerId]
  );
  return rows;
}

async function getTeamRecommendations(teamId) {
  const [rows] = await db.query(
    `SELECT 
       r.RecommendationID AS id,
       r.recommendation,
       r.PriorityLevel AS priorityLevel,
       r.focusArea,
       r.createdAt,
       d.DrillID AS drillId,
       d.drillName,
       d.drillCategory,
       d.duration,
       d.coachingTips
     FROM teamtrainingrecommendation r
     JOIN trainingdrill d ON r.TrainingDrillID = d.DrillID
     WHERE r.TeamID = ?
     ORDER BY 
       FIELD(r.PriorityLevel, 'Critical', 'High', 'Medium', 'Low'),
       r.createdAt DESC`,
    [teamId]
  );
  return rows;
}

async function getTeamDevelopmentScores(teamId) {
  const [rows] = await db.query(
    `SELECT
       p.PlayerID,
       ${DEVELOPMENT_STATS_SELECT},
       (SELECT dp.mentalScore FROM developmentprogress dp
         WHERE dp.PlayerID = p.PlayerID ORDER BY dp.progressDate DESC LIMIT 1) AS mentalScore,
       (SELECT dp.progressNote FROM developmentprogress dp
         WHERE dp.PlayerID = p.PlayerID ORDER BY dp.progressDate DESC LIMIT 1) AS progressNote,
       (SELECT dp.progressDate FROM developmentprogress dp
         WHERE dp.PlayerID = p.PlayerID ORDER BY dp.progressDate DESC LIMIT 1) AS progressDate
     FROM player p
     LEFT JOIN (
       SELECT mp.*, ROW_NUMBER() OVER (
         PARTITION BY mp.PlayerID ORDER BY mp.createdAt DESC
       ) AS rn
       FROM matchplayerperformance mp
     ) mp ON mp.PlayerID = p.PlayerID AND mp.rn <= ${RECENT_MATCHES_WINDOW}
     WHERE p.TeamID = ?
     GROUP BY p.PlayerID`,
    [teamId]
  );
  return rows.map((row) => ({
    PlayerID: row.PlayerID,
    ...computeDevelopmentScores(row),
    mentalScore: row.mentalScore ?? null,
    progressNote: row.progressNote ?? null,
    progressDate: row.progressDate ?? null,
  }));
}

const getTeamDevelopment = getTeamDevelopmentScores;

// ── Get all active player recommendations for a team ──
async function getTeamPlayerRecommendations(teamId) {
  const [rows] = await db.query(
    `SELECT 
       r.RecommendationID AS id,
       r.PlayerID,
       CONCAT(u.firstName, ' ', u.lastName) AS playerName,
       r.recommendation,
       r.PriorityLevel AS priorityLevel,
       r.focusArea,
       r.createdAt,
       d.DrillID AS drillId,
       d.drillName,
       d.drillCategory,
       d.duration,
       d.coachingTips
     FROM playertrainingrecommendation r
     JOIN player p ON r.PlayerID = p.PlayerID
     JOIN user u ON p.PlayerID = u.UserID
     JOIN trainingdrill d ON r.TrainingDrillID = d.DrillID
     WHERE p.TeamID = ? AND r.status = 'Active'
     ORDER BY FIELD(r.PriorityLevel, 'Critical', 'High', 'Medium', 'Low'), r.createdAt DESC`,
    [teamId]
  );
  return rows;
}

async function getTeamCooldownMap(teamId, days = 30) {
  const [rows] = await db.query(
    `SELECT 
       p.PlayerID,
       r.focusArea,
       r.completedAt
     FROM player p
     JOIN playertrainingrecommendation r ON p.PlayerID = r.PlayerID
     WHERE p.TeamID = ? 
       AND r.status = 'Completed'
       AND r.completedAt >= DATE_SUB(NOW(), INTERVAL ? DAY)`,
    [teamId, days]
  );

  const map = {};
  rows.forEach(row => {
    if (!map[row.PlayerID]) map[row.PlayerID] = {};
    map[row.PlayerID][row.focusArea] = row.completedAt;
  });
  return map;
}

async function getLatestProgressDatePerPlayer(teamId) {
  const [rows] = await db.query(
    `SELECT PlayerID, MAX(progressDate) AS latestDate
     FROM developmentprogress
     WHERE PlayerID IN (SELECT PlayerID FROM player WHERE TeamID = ?)
     GROUP BY PlayerID`,
    [teamId]
  );
  const map = {};
  rows.forEach(row => {
    map[row.PlayerID] = row.latestDate;
  });
  return map;
}

async function updateRecommendationStatus(id, status) {
  const completedAt = status === 'Completed' ? new Date() : null;
  await db.query(
    `UPDATE playertrainingrecommendation 
     SET status = ?, completedAt = ? 
     WHERE RecommendationID = ?`,
    [status, completedAt, id]
  );
}



module.exports = {
  getPlayerSessionsWithDetails,
  getLatestDevelopment,
  getTeamDevelopment,
  createPlayerRecommendation,
  createTeamRecommendation,
  getPlayerRecommendations,
  getTeamRecommendations,
  getTeamPlayerRecommendations,
  getTeamDevelopmentScores,
  getTeamCooldownMap,
  getLatestProgressDatePerPlayer,
  updateRecommendationStatus,
};