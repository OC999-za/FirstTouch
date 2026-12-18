const db = require("../config/db");

function parseJsonArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
     
      if (typeof parsed === "string" && parsed.startsWith("[")) {
        return JSON.parse(parsed);
      }
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

async function getRecruiterProfile(userId) {
  const [rows] = await db.query(
    `
        SELECT 
            u.UserID,
            u.firstName,
            u.lastName,
            u.email,
            u.phoneNumber,
            u.isVerified,
            u.isActive,
            (SELECT t.teamName FROM team t WHERE t.recruiterID = r.RecruiterID LIMIT 1) AS teamName,
            r.scoutingFocus,
            r.preferredFormation,
            r.targetAgeMin,
            r.targetAgeMax,
            r.priorityPositions,
            r.secondaryPositions,
            r.positionVersatility,
            r.minOverallRating,
            r.minMatchRating,
            r.recentFormWindow,
            r.minGoals,
            r.minAssists,
            r.minDevelopmentScore,
            r.improvementTrend,
            r.minHeightCM,
            r.maxHeightCM,
            r.minWeightKG,
            r.maxWeightKG,
            r.preferredFoot,
            r.targetRegions,
            r.targetCompetitions,
            r.availability,
            r.boostRecentShortlist,
            r.diversityBoost,
            r.unseenPriority,
            r.teamVariety,
            r.minMatchesPlayed,
            r.minAvgMinutes,
            r.recentAppearances,
            r.createdAt,
            r.updatedAt
        FROM user u
        LEFT JOIN recruiter r ON u.UserID = r.RecruiterID
        WHERE u.UserID = ? AND u.role = 'Recruiter'
        `,
    [userId],
  );

  if (!rows.length) return null;

  const row = rows[0];

  return {
    ...row,
    priorityPositions: parseJsonArray(row.priorityPositions),
    secondaryPositions: parseJsonArray(row.secondaryPositions),
    targetRegions: parseJsonArray(row.targetRegions),
    targetCompetitions: parseJsonArray(row.targetCompetitions),
  };
}

async function updateRecruiterProfile(userId, updates) {
  // ── 1. UPDATE user table ──
  const userFields = ["firstName", "lastName", "email", "phoneNumber"];
  const userUpdates = [];
  const userParams = [];

  for (const field of userFields) {
    if (updates[field] !== undefined) {
      userUpdates.push(`${field} = ?`);
      userParams.push(updates[field]);
    }
  }

  if (userUpdates.length > 0) {
    userParams.push(userId);
    await db.query(
      `UPDATE user SET ${userUpdates.join(", ")} WHERE UserID = ?`,
      userParams,
    );
  }

  // ── 2. UPDATE recruiter table ──
  const recruiterFields = [
    "organisation",
    "scoutingFocus",
    "preferredFormation",
    "targetAgeMin",
    "targetAgeMax",
    "priorityPositions",
    "secondaryPositions",
    "positionVersatility",
    "minOverallRating",
    "minMatchRating",
    "recentFormWindow",
    "minGoals",
    "minAssists",
    "minDevelopmentScore",
    "improvementTrend",
    "minHeightCM",
    "maxHeightCM",
    "minWeightKG",
    "maxWeightKG",
    "preferredFoot",
    "targetRegions",
    "targetCompetitions",
    "availability",
    "boostRecentShortlist",
    "diversityBoost",
    "unseenPriority",
    "teamVariety",
    "minMatchesPlayed",
    "minAvgMinutes",
    "recentAppearances",
  ];

  const recruiterUpdates = [];
  const recruiterParams = [];

  for (const field of recruiterFields) {
    if (updates[field] !== undefined) {
      let value = updates[field];

      // Handle arrays - convert to JSON string
      if (Array.isArray(value)) {
        // Clean and deduplicate
        const cleanArray = [
          ...new Set(value.filter((item) => item && item.trim !== "")),
        ];
        recruiterUpdates.push(`${field} = ?`);
        recruiterParams.push(JSON.stringify(cleanArray));
      } else {
        recruiterUpdates.push(`${field} = ?`);
        recruiterParams.push(value);
      }
    }
  }

  if (recruiterUpdates.length > 0) {
    recruiterParams.push(userId);
    await db.query(
      `UPDATE recruiter SET ${recruiterUpdates.join(", ")} WHERE RecruiterID = ?`,
      recruiterParams,
    );
  }

  // ── 3. Return updated profile ──
  return getRecruiterProfile(userId);
}

//Get number of profiles viewed by the recruiter
async function getProfilesViewed(recruiterId) {
  //Keep track of different playerID to avoid repetition
  const sql = `
        SELECT COUNT(DISTINCT PlayerID) AS total
        FROM recruiterviews         WHERE RecruiterID = ?
    `;

  const [rows] = await db.query(sql, [recruiterId]);

  return rows[0].total;
}

//Get all shortlisted players
async function getShortlistedPlayers(recruiterId) {
  const sql = `
        SELECT COUNT(*) AS total
        FROM recruitershortlist         WHERE RecruiterID = ?
    `;

  const [rows] = await db.query(sql, [recruiterId]);
  //reurn all shortlisted players
  return rows[0].total;
}

//Get number  of messages sent by recruiter
async function getMessagesSent(recruiterId) {
  const [rows] = await db.query(
    `
        SELECT
            COUNT(DISTINCT ReceiverID) AS total
        FROM message m
        INNER JOIN user u
            ON m.ReceiverID = u.UserID
        WHERE
            m.SenderID = ?
            AND u.role = 'Coach'
    `,
    [recruiterId],
  );

  console.log("Rows:", rows);

  return rows[0].total;
}

//Monthly viewed profiles
async function getMonthlyProfileViews(recruiterId) {
  const [rows] = await db.query(
    `
        SELECT
            DATE_FORMAT(viewedAt, '%b') AS month,
            COUNT(*) AS total
        FROM recruiterviews         WHERE RecruiterID = ?
        GROUP BY
            YEAR(viewedAt),
            MONTH(viewedAt),
            DATE_FORMAT(viewedAt, '%b')
        ORDER BY
            YEAR(viewedAt),
            MONTH(viewedAt)
    `,
    [recruiterId],
  );

  return rows;
}
//Monthly coach contacts
async function getMonthlyCoachContacts(recruiterId) {
  const [rows] = await db.query(
    `
        SELECT
            DATE_FORMAT(m.createdAt, '%b') AS month,
            COUNT(DISTINCT ReceiverID) AS total
        FROM message m
        INNER JOIN user u
            ON m.ReceiverID = u.UserID
        WHERE
            m.SenderID = ?
            AND u.role = 'Coach'
        GROUP BY
            YEAR(m.createdAt),
            MONTH(m.createdAt),
            DATE_FORMAT(m.createdAt, '%b')
        ORDER BY
            YEAR(m.createdAt),
            MONTH(m.createdAt)
    `,
    [recruiterId],
  );

  return rows;
}

async function getShortlistedByPosition(recruiterId) {
    const sql = `
        SELECT
            CASE
                WHEN p.primaryPosition IN ('ST', 'CF', 'LW', 'RW') THEN 'Strikers'
                WHEN p.primaryPosition IN ('CM', 'CDM', 'CAM', 'LM', 'RM') THEN 'Midfielders'
                WHEN p.primaryPosition IN ('CB', 'LB', 'RB', 'LWB', 'RWB') THEN 'Defenders'
                WHEN p.primaryPosition = 'GK' THEN 'Goalkeepers'
                ELSE 'Other'
            END AS position_group,
            COUNT(*) AS count
        FROM recruitershortlist rs
        JOIN player p ON rs.PlayerID = p.PlayerID
        WHERE rs.RecruiterID = ?
        GROUP BY position_group
    `;
    const [rows] = await db.execute(sql, [recruiterId]);
    // Format as object
    const groups = { Strikers: 0, Midfielders: 0, Defenders: 0, Goalkeepers: 0, Other: 0 };
    let total = 0;
    rows.forEach(row => {
        groups[row.position_group] = row.count;
        total += row.count;
    });
    return { total, groups };
}

async function getTalentDiscovery(recruiterId) {
    // 1. Players viewed
    const [viewed] = await db.query(`
        SELECT DISTINCT PlayerID FROM recruiterviews WHERE RecruiterID = ?
    `, [recruiterId]);
    const playerIds = viewed.map(r => r.PlayerID);
    if (playerIds.length === 0) {
        return { playersFound: 0, rating80Plus: 0, matchScore85Plus: 0, shortlisted: 0 };
    }

    // 2. Rating ≥ 80 – computed from match performances
    const [rating80] = await db.query(`
        SELECT COUNT(*) AS count
        FROM (
            SELECT p.PlayerID, COALESCE(ROUND(AVG(mp.rating), 1), 0) AS avgRating
            FROM player p
            LEFT JOIN matchplayerperformance mp ON p.PlayerID = mp.PlayerID
            WHERE p.PlayerID IN (?)
            GROUP BY p.PlayerID
        ) AS rated
        WHERE rated.avgRating >= 80
    `, [playerIds]);

    // 3. Match score: compute average rating, goals, assists from MatchPlayerPerformance
    // We'll compute a simple score: avgRating * 10 + goalsPerMatch*5 + assistsPerMatch*3
    const [scores] = await db.query(`
        SELECT
            mp.PlayerID,
            AVG(mp.rating) * 10 + COALESCE(AVG(mp.goals), 0) * 5 + COALESCE(AVG(mp.assists), 0) * 3 AS matchScore
        FROM matchplayerperformance mp
        WHERE mp.PlayerID IN (?)
        GROUP BY mp.PlayerID
    `, [playerIds]);
    const matchScore85Plus = scores.filter(s => s.matchScore >= 85).length;

    // 4. Shortlisted
    const [shortlisted] = await db.query(`
        SELECT COUNT(*) AS count FROM recruitershortlist WHERE RecruiterID = ?
    `, [recruiterId]);

    return {
        playersFound: playerIds.length,
        rating80Plus: rating80[0].count,
        matchScore85Plus,
        shortlisted: shortlisted[0].count,
    };
}

async function getRatingDistribution(recruiterId) {
    const sql = `
        SELECT 
            CASE
                WHEN rated.avgRating >= 90 THEN '90-100'
                WHEN rated.avgRating >= 80 THEN '80-89'
                WHEN rated.avgRating >= 70 THEN '70-79'
                WHEN rated.avgRating >= 60 THEN '60-69'
                ELSE '0-59'
            END AS rating_range,
            COUNT(DISTINCT rv.PlayerID) AS count
        FROM recruiterviews rv
        JOIN player p ON rv.PlayerID = p.PlayerID
        LEFT JOIN (
            SELECT PlayerID, COALESCE(ROUND(AVG(rating), 1), 0) AS avgRating
            FROM matchplayerperformance
            GROUP BY PlayerID
        ) rated ON p.PlayerID = rated.PlayerID
        WHERE rv.RecruiterID = ?
        GROUP BY rating_range
        ORDER BY 
            CASE rating_range
                WHEN '90-100' THEN 1
                WHEN '80-89' THEN 2
                WHEN '70-79' THEN 3
                WHEN '60-69' THEN 4
                ELSE 5
            END
    `;
    const [rows] = await db.execute(sql, [recruiterId]);
    return rows;
}

module.exports = {getRatingDistribution, getShortlistedByPosition, getTalentDiscovery, getRecruiterProfile, updateRecruiterProfile, getProfilesViewed,getShortlistedPlayers,getMessagesSent, getMonthlyProfileViews,getMonthlyCoachContacts};


