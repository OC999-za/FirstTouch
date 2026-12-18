const db = require("../config/db");
const { getStrengthThresholds, computeStrengths } = require("../utils/strengthsCalculator");

async function getTopPlayers(limit = 10, teamId = null) {
  let sql = `
    SELECT 
      u.firstName,
      u.lastName,
      p.primaryPosition AS position,
      COALESCE(ROUND(AVG(mp.rating), 1), 0) AS overallRating
    FROM player p
    JOIN user u ON p.PlayerID = u.UserID
    LEFT JOIN matchplayerperformance mp ON p.PlayerID = mp.PlayerID
    WHERE u.isActive = TRUE
  `;
  const params = [];
  if (teamId) {
    sql += " AND p.TeamID = ?";
    params.push(teamId);
  }
  sql += " GROUP BY p.PlayerID, u.firstName, u.lastName, p.primaryPosition";
  sql += " ORDER BY overallRating DESC LIMIT ?";
  params.push(limit);

  const [rows] = await db.query(sql, params);
  return rows;
}

async function getAvailablePlayers(limit = 10, teamId = null) {
  let sql = `
    SELECT
      u.UserID,
      u.firstName,
      u.lastName,
      u.email,
      p.PlayerID,
      p.primaryPosition AS position,
      COALESCE(ROUND(AVG(mp.rating), 1), 0) AS overallRating,
      p.WeightinKg,
      p.heightinCM,
      p.preferredFoot,
      p.jerseyNumber,
      p.playStyle,
      t.TeamID,
      t.teamName,
      t.region,
      TIMESTAMPDIFF(YEAR, u.dateOfBirth, CURDATE()) AS age
    FROM player p
    JOIN user u ON p.PlayerID = u.UserID
    LEFT JOIN team t ON p.TeamID = t.TeamID
    LEFT JOIN matchplayerperformance mp ON p.PlayerID = mp.PlayerID
    WHERE u.isActive = TRUE
  `;
  const params = [];

  if (teamId) {
    sql += " AND p.TeamID = ?";
    params.push(teamId);
  }

  sql += `
    GROUP BY 
      u.UserID, u.firstName, u.lastName, u.email, 
      p.PlayerID, p.primaryPosition, p.WeightinKg, p.heightinCM,
      p.preferredFoot, p.jerseyNumber, p.playStyle,
      t.TeamID, t.teamName, t.region,
      u.dateOfBirth
    ORDER BY overallRating DESC
    LIMIT ?
  `;
  params.push(limit);

  const [rows] = await db.query(sql, params);
  return rows;
}

async function searchPlayers(filters, limit = 20, offset = 0) {
  let sql = `
    SELECT 
        u.UserID,
        u.firstName,
        u.lastName,
        u.email,
        u.phoneNumber,
        p.PlayerID,
        p.primaryPosition AS position,
        COALESCE(rating_stats.avgRating, 0) AS overallRating,
        p.jerseyNumber,
        p.heightinCM,
        p.WeightinKg,
        p.preferredFoot,
        p.playStyle,
        t.TeamID,
        t.teamName,
        t.region,
        TIMESTAMPDIFF(YEAR, u.dateOfBirth, CURDATE()) AS age,
        COALESCE(
            (
                SELECT ROUND(AVG(sub.rating) * 10, 1)
                FROM (
                    SELECT mp.rating
                    FROM matchplayerperformance mp
                    WHERE mp.PlayerID = p.PlayerID
                    ORDER BY mp.createdAt DESC
                    LIMIT 5
                ) AS sub
            ), 
            0
        ) AS formScore
    FROM player p
    JOIN user u ON p.PlayerID = u.UserID
    LEFT JOIN team t ON p.TeamID = t.TeamID
    LEFT JOIN (
        SELECT PlayerID, ROUND(AVG(rating), 1) AS avgRating
        FROM matchplayerperformance
        GROUP BY PlayerID
    ) rating_stats ON p.PlayerID = rating_stats.PlayerID
    WHERE u.isActive = TRUE
  `;
  const params = [];

  // ── Search query (word splitting) ──
  if (filters.query && filters.query.trim() !== "") {
    const words = filters.query.trim().split(/\s+/);
    const conditions = words.map(() => `(u.firstName LIKE ? OR u.lastName LIKE ? OR t.teamName LIKE ?)`);
    sql += ` AND (${conditions.join(' AND ')})`;
    words.forEach(word => {
      const term = `%${word}%`;
      params.push(term, term, term);
    });
  }

  // ── Position filter ──
  if (filters.position && filters.position.trim() !== "") {
    sql += ` AND p.primaryPosition = ?`;
    params.push(filters.position.trim());
  }

  // ── Team filter ──
  if (filters.team && filters.team.trim() !== "") {
    sql += ` AND t.teamName LIKE ?`;
    params.push(`%${filters.team.trim()}%`);
  }

  // ── Min rating filter (using the dynamic rating) ──
  if (filters.minRating) {
    const min = parseFloat(filters.minRating);
    if (!isNaN(min)) {
      sql += ` AND COALESCE(rating_stats.avgRating, 0) >= ?`;
      params.push(min);
    }
  }

  // ── Order and pagination ──
  sql += ` ORDER BY overallRating DESC`;
  sql += ` LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const [rows] = await db.query(sql, params);
  return rows;
}

async function getPlayersByTeam(teamId) {
  const [rows] = await db.query(
    `
    SELECT 
      u.UserID,
      u.firstName,
      u.lastName,
      p.PlayerID,
      p.primaryPosition,
      COALESCE(ROUND(AVG(mp.rating), 1), 0) AS overallRating
    FROM player p
    JOIN user u ON p.PlayerID = u.UserID
    LEFT JOIN matchplayerperformance mp ON p.PlayerID = mp.PlayerID
    WHERE p.TeamID = ? AND u.isActive = TRUE
    GROUP BY 
      u.UserID, u.firstName, u.lastName, 
      p.PlayerID, p.primaryPosition
    ORDER BY u.firstName
    `,
    [teamId]
  );
  return rows;
}

async function getPositionsByPlayerIds(playerIds) {
  const ids = [...new Set(playerIds)].filter(Boolean);
  if (!ids.length) return {};

  const [rows] = await db.query(
    `SELECT PlayerID, primaryPosition FROM player WHERE PlayerID IN (${ids.map(() => "?").join(",")})`,
    ids
  );

  const positionsById = {};
  for (const row of rows) {
    positionsById[row.PlayerID] = row.primaryPosition;
  }
  return positionsById;
}

async function countSearchPlayers(filters) {
  let sql = `
    SELECT COUNT(*) AS total
    FROM player p
    JOIN user u ON p.PlayerID = u.UserID
    LEFT JOIN team t ON p.TeamID = t.TeamID
    LEFT JOIN (
        SELECT PlayerID, ROUND(AVG(rating), 1) AS avgRating
        FROM matchplayerperformance
        GROUP BY PlayerID
    ) rating_stats ON p.PlayerID = rating_stats.PlayerID
    WHERE u.isActive = TRUE
  `;
  const params = [];

  if (filters.query && filters.query.trim() !== "") {
    const words = filters.query.trim().split(/\s+/);
    const conditions = words.map(() => `(u.firstName LIKE ? OR u.lastName LIKE ? OR t.teamName LIKE ?)`);
    sql += ` AND (${conditions.join(' AND ')})`;
    words.forEach(word => {
      const term = `%${word}%`;
      params.push(term, term, term);
    });
  }

  if (filters.position && filters.position.trim() !== "") {
    sql += ` AND p.primaryPosition = ?`;
    params.push(filters.position.trim());
  }

  if (filters.team && filters.team.trim() !== "") {
    sql += ` AND t.teamName LIKE ?`;
    params.push(`%${filters.team.trim()}%`);
  }

  if (filters.minRating) {
    const min = parseFloat(filters.minRating);
    if (!isNaN(min)) {
      sql += ` AND COALESCE(rating_stats.avgRating, 0) >= ?`;
      params.push(min);
    }
  }

  const [rows] = await db.query(sql, params);
  return rows[0].total;
}

async function getSquad(teamId) {
  const [rows] = await db.query(
    `
    SELECT 
      u.UserID,
      u.firstName,
      u.lastName,
      p.PlayerID,
      p.primaryPosition,
      COALESCE(ROUND(AVG(mp.rating), 1), 0) AS overallRating,
      TIMESTAMPDIFF(YEAR, u.dateOfBirth, CURDATE()) AS age
    FROM player p
    JOIN user u ON p.PlayerID = u.UserID
    LEFT JOIN matchplayerperformance mp ON p.PlayerID = mp.PlayerID
    WHERE p.TeamID = ? AND u.isActive = TRUE
    GROUP BY 
      u.UserID, u.firstName, u.lastName, 
      p.PlayerID, p.primaryPosition, u.dateOfBirth
    ORDER BY u.firstName
    `,
    [teamId]
  );
  return rows;
}


async function getPlayerProfile(playerId) {
  const [rows] = await db.query(
    `
    SELECT
      u.UserID,
      u.firstName,
      u.lastName,
      u.email,
      u.phoneNumber,
      TIMESTAMPDIFF(YEAR, p.dateOfBirth, CURDATE()) AS age,
      p.PlayerID,
      p.playerImageURL,
      p.popiaComplianceFormURL,
      p.bio,
      p.nationality,
      p.dateOfBirth,
      p.primaryPosition,
      COALESCE((
        SELECT ROUND(AVG(mp.rating), 1)
        FROM matchplayerperformance mp
        WHERE mp.PlayerID = p.PlayerID
      ), 0) AS overallRating,
      p.jerseyNumber,
      p.heightinCM,
      p.WeightinKg,
      p.preferredFoot,
      p.weakfootRating,
      p.playStyle,
      p.CoachID,
      CONCAT(coachUser.firstName, ' ', coachUser.lastName) AS coachName,
      t.TeamID,
      t.teamName,
      t.region,
      t.ageGroup,
      t.division,
      t.formation
    FROM player p
    JOIN user u ON u.UserID = p.PlayerID
    LEFT JOIN team t ON t.TeamID = p.TeamID
    LEFT JOIN coach c ON c.CoachID = p.CoachID
    LEFT JOIN user coachUser ON coachUser.UserID = c.CoachID
    WHERE p.PlayerID = ? AND u.isActive = TRUE
    `,
    [playerId]
  );

  if (!rows.length) return null;
  const player = rows[0];

  const [statsRows] = await db.query(
    `
    SELECT
      ROUND(AVG(goals), 1) AS goals,
      ROUND(AVG(shotsOnTarget), 1) AS shotsOnTarget,
      ROUND(AVG(passAccuracy), 1) AS passAccuracy,
      ROUND(AVG(dribblesCompleted), 1) AS dribbles,
      ROUND(AVG(interceptions), 1) AS interceptions,
      ROUND(AVG(tackles), 1) AS tackles,
      ROUND(AVG(aerialDuelsWon), 1) AS aerialDuelsWon,
      ROUND(AVG(keyPasses), 1) AS keyPasses,
      ROUND(AVG(saves), 1) AS saves,
      ROUND(AVG(cleanSheets), 1) AS cleanSheets,
      ROUND(AVG(claims), 1) AS claims,
      ROUND(AVG(rating), 1) AS rating
    FROM matchplayerperformance
    WHERE PlayerID = ?
    `,
    [playerId]
  );

  player.strengths = computeStrengths(
    statsRows[0] || {},
    getStrengthThresholds(player.primaryPosition)
  );

  return player;
}


async function updatePlayerStatus(playerId, status) {
  const validStatuses = [
    "Available",
    "Recommended",
    "Shortlisted",
    "Loaned",
    "Injured",
    "Unavailable",
  ];
  if (!validStatuses.includes(status)) {
    throw new Error(
      `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
    );
  }

  await db.query(
    `
        UPDATE player 
        SET status = ? 
        WHERE PlayerID = ?
        `,
    [status, playerId],
  );

  const [rows] = await db.query(
    `
        SELECT 
            p.PlayerID,
            p.primaryPosition,
            COALESCE((
                SELECT ROUND(AVG(mp.rating), 1)
                FROM matchplayerperformance mp
                WHERE mp.PlayerID = p.PlayerID
            ), 0) AS overallRating,
            p.status,
            u.firstName,
            u.lastName,
            u.email
        FROM player p
        JOIN user u ON p.PlayerID = u.UserID
        WHERE p.PlayerID = ?
        `,
    [playerId],
  );
  return rows[0];
}

async function updatePlayerAvailability(playerId, availabilityStatus) {
  const validStatuses = ["Available", "Loaned", "Injured", "Unavailable"];
  if (!validStatuses.includes(availabilityStatus)) {
    throw new Error(
      `Invalid availability status. Must be one of: ${validStatuses.join(", ")}`,
    );
  }

  await db.query(
    `
        UPDATE player 
        SET availabilityStatus = ? 
        WHERE PlayerID = ?
        `,
    [availabilityStatus, playerId],
  );

  const [rows] = await db.query(
    `
        SELECT 
            p.PlayerID,
            p.availabilityStatus,
            u.firstName,
            u.lastName
        FROM player p
        JOIN user u ON p.PlayerID = u.UserID
        WHERE p.PlayerID = ?
        `,
    [playerId],
  );
  return rows[0];
}

async function updatePlayer(playerId, data) {
  const {
    firstName, lastName, email, phoneNumber,
    primaryPosition, overallRating, jerseyNumber,
    heightinCM, WeightinKg, preferredFoot,
    weakfootRating, playStyle, bio, nationality, TeamID
  } = data;

  await db.query(
    `
    UPDATE user 
    SET firstName = ?, lastName = ?, email = ?, phoneNumber = ?
    WHERE UserID = ?
    `,
    [firstName, lastName, email, phoneNumber, playerId]
  );

  await db.query(
    `
    UPDATE player 
    SET primaryPosition = ?, overallRating = ?, jerseyNumber = ?,
        heightinCM = ?, WeightinKg = ?, preferredFoot = ?,
        weakfootRating = ?, playStyle = ?, bio = ?, 
        nationality = ?, TeamID = ?
    WHERE PlayerID = ?
    `,
    [
      primaryPosition, overallRating, jerseyNumber,
      heightinCM, WeightinKg, preferredFoot, weakfootRating,
      playStyle, bio, nationality, TeamID, playerId
    ]
  );
}

async function getPerformanceConsistency(playerId) {
    const sql = `
        SELECT
            ROUND(AVG(rating), 2) AS avgRating,
            MAX(rating) AS maxRating,
            MIN(rating) AS minRating,
            SUM(CASE WHEN rating >= 7 THEN 1 ELSE 0 END) AS rated7Plus,
            SUM(CASE WHEN rating >= 8 THEN 1 ELSE 0 END) AS rated8Plus
        FROM matchplayerperformance
        WHERE PlayerID = ?
    `;
    const [rows] = await db.execute(sql, [playerId]);
    return rows[0] || { avgRating: 0, maxRating: 0, minRating: 0, rated7Plus: 0, rated8Plus: 0 };
}

// Get a player note for a specific user
async function getPlayerNote(playerId, userId) {
  const [rows] = await db.query(
    `SELECT note FROM player_notes WHERE player_id = ? AND user_id = ?`,
    [playerId, userId]
  );
  return rows.length ? rows[0].note : '';
}

// Save (upsert) a player note
async function savePlayerNote(playerId, userId, note) {
  await db.query(
    `INSERT INTO player_notes (player_id, user_id, note) 
     VALUES (?, ?, ?) 
     ON DUPLICATE KEY UPDATE note = VALUES(note)`,
    [playerId, userId, note]
  );
}

module.exports = { getPlayerNote, savePlayerNote };

module.exports = {
  getSquad,
  getTopPlayers,
  searchPlayers,
  getAvailablePlayers,
  getPlayersByTeam,
  getPositionsByPlayerIds,
  countSearchPlayers,
  updatePlayerStatus,
  updatePlayerAvailability,
  getPlayerProfile,
  getPerformanceConsistency,
  savePlayerNote,
  getPlayerNote,
};
