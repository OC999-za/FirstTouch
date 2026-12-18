const db = require("../config/db");
const {
  computeDevelopmentScores,
  DEVELOPMENT_STATS_SELECT,
  RECENT_MATCHES_WINDOW,
} = require("../utils/developmentCalculator");

async function getWindowedDevelopmentScores(playerId, offset) {
  const [rows] = await db.query(
    `SELECT ${DEVELOPMENT_STATS_SELECT}, COUNT(*) AS matchCount
     FROM (
       SELECT * FROM matchplayerperformance
       WHERE PlayerID = ?
       ORDER BY createdAt DESC
       LIMIT ${RECENT_MATCHES_WINDOW} OFFSET ${offset}
     ) mp`,
    [playerId]
  );
  const matchCount = rows[0]?.matchCount || 0;
  if (matchCount === 0) return null;
  return { matchCount, ...computeDevelopmentScores(rows[0]) };
}

async function getDevelopmentScoresByPlayer(playerId) {
  const current = (await getWindowedDevelopmentScores(playerId, 0)) || {
    matchCount: 0,
    ...computeDevelopmentScores({}),
  };
  const previousWindow = await getWindowedDevelopmentScores(playerId, RECENT_MATCHES_WINDOW);

  const trend = {
    technicalScorePrevious: previousWindow?.technicalScore ?? null,
    tacticalScorePrevious: previousWindow?.tacticalScore ?? null,
    physicalScorePrevious: previousWindow?.physicalScore ?? null,
    hasTrendData: previousWindow !== null,
  };

  const [manualRows] = await db.query(
    `SELECT
        DevelopmentID AS id,
        PlayerID AS playerId,
        recordedByCoach AS coachId,
        progressDate,
        mentalScore,
        progressNote
     FROM developmentprogress
     WHERE PlayerID = ?
     ORDER BY progressDate DESC`,
    [playerId]
  );

  if (manualRows.length === 0) {
    return [
      {
        id: null,
        playerId: Number(playerId),
        coachId: null,
        progressDate: new Date(),
        mentalScore: null,
        progressNote: null,
        technicalScore: current.technicalScore,
        tacticalScore: current.tacticalScore,
        physicalScore: current.physicalScore,
        ...trend,
      },
    ];
  }

  return manualRows.map((row) => ({
    ...row,
    technicalScore: current.technicalScore,
    tacticalScore: current.tacticalScore,
    physicalScore: current.physicalScore,
    ...trend,
  }));
}

async function createDevelopmentScore(scoreData) {
  const { playerId, coachId, mentalScore, progressNote } = scoreData;
  const [result] = await db.query(
    `INSERT INTO developmentprogress
     (PlayerID, recordedByCoach, mentalScore, progressNote)
     VALUES (?, ?, ?, ?)`,
    [playerId, coachId, mentalScore ?? null, progressNote ?? null]
  );
  return result.insertId;
}

module.exports = { getDevelopmentScoresByPlayer, createDevelopmentScore };
