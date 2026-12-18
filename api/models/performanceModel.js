const db = require("../config/db");

async function getPerformanceTrend(teamId, months = 6) {
    const [rows] = await db.query(
        `
        SELECT 
            DATE_FORMAT(m.matchDate, '%Y-%m') AS month,
            ROUND(AVG(mp.rating), 1) AS rating
        FROM matchplayerperformance mp
        JOIN \`match\` m ON mp.MatchID = m.MatchID
        WHERE m.TeamID = ?
        GROUP BY month
        ORDER BY month ASC
        LIMIT ?
        `,
        [teamId, months]
    );
    return rows;
}

async function getPerformanceByMatchAndPlayer(matchId, playerId) {
  const [rows] = await db.query(
    `SELECT * FROM matchplayerperformance WHERE MatchID = ? AND PlayerID = ?`,
    [matchId, playerId]
  );
  return rows[0] || null;
}

async function updatePlayerPerformance(matchId, playerId, updates) {

  const keys = Object.keys(updates);
  if (keys.length === 0) {
    return { affectedRows: 0 };
  }

  const setClause = keys.map(key => `${key} = ?`).join(", ");
  const values = keys.map(key => updates[key]);
  values.push(matchId, playerId); 

  const sql = `
    UPDATE matchplayerperformance
    SET ${setClause}
    WHERE MatchID = ? AND PlayerID = ?
  `;

  const [result] = await db.query(sql, values);
  return result;
}

module.exports = { getPerformanceTrend, updatePlayerPerformance, getPerformanceByMatchAndPlayer };


