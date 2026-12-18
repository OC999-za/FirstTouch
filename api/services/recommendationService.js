const db = require("../config/db");

const FORMATION_POSITIONS = {
  "4-3-3": { priority: ["RW", "LW", "ST", "CM"], secondary: ["CDM", "CAM"] },
  "4-2-3-1": { priority: ["ST", "CAM", "CDM", "CDM"], secondary: ["LW", "RW"] },
  "4-4-2": { priority: ["ST", "ST", "CM", "CM"], secondary: ["LM", "RM"] },
  "3-5-2": { priority: ["CB", "CB", "CB", "LM", "RM"], secondary: ["ST", "ST"] },
  "5-3-2": { priority: ["CB", "CB", "CB", "LWB", "RWB"], secondary: ["ST", "ST"] },
  "4-1-4-1": { priority: ["ST", "CDM", "CM", "CM"], secondary: ["LM", "RM"] },
};


function getRegionMatch(playerRegion, targetRegions) {
  if (!playerRegion || !targetRegions) return false;
  const regions = Array.isArray(targetRegions)
    ? targetRegions
    : JSON.parse(targetRegions || "[]");
  return regions.some((r) => r.toLowerCase() === playerRegion.toLowerCase());
}

function getPositionMatchType(position, preferences) {
  if (!preferences) return "partial";
  const hasPriority = preferences?.priorityPositions?.length > 0;
  const hasSecondary = preferences?.secondaryPositions?.length > 0;
  if (!hasPriority && !hasSecondary) return "partial";

  const priority = Array.isArray(preferences.priorityPositions)
    ? preferences.priorityPositions
    : JSON.parse(preferences.priorityPositions || "[]");
  const secondary = Array.isArray(preferences.secondaryPositions)
    ? preferences.secondaryPositions
    : JSON.parse(preferences.secondaryPositions || "[]");

  if (priority.includes(position)) return "priority";
  if (secondary.includes(position)) return "secondary";
  return "none";
}

function checkCompetitionMatch(playerCompetitions, targetCompetitions) {
  if (!targetCompetitions?.length || !playerCompetitions) return false;
  const target = Array.isArray(targetCompetitions)
    ? targetCompetitions
    : JSON.parse(targetCompetitions || "[]");
  const playerCompList = playerCompetitions.split(",").map((s) => s.trim());
  return target.some((comp) =>
    playerCompList.some((pc) => pc.toLowerCase() === comp.toLowerCase())
  );
}


function calculateScore(player, preferences) {
  let score = 0;
  let maxScore = 0;

  maxScore += 30;
  const hasPriority = preferences?.priorityPositions?.length > 0;
  const hasSecondary = preferences?.secondaryPositions?.length > 0;

  if (hasPriority) {
    const positions = Array.isArray(preferences.priorityPositions)
      ? preferences.priorityPositions
      : JSON.parse(preferences.priorityPositions || "[]");
    if (positions.includes(player.position)) {
      score += 30;
    } else if (hasSecondary) {
      const secondary = Array.isArray(preferences.secondaryPositions)
        ? preferences.secondaryPositions
        : JSON.parse(preferences.secondaryPositions || "[]");
      if (secondary.includes(player.position)) {
        score += preferences?.positionVersatility === "Versatile" ? 20 : 15;
      }
    }
  } else {
    score += 15;
  }

  if (preferences?.preferredFormation) {
    maxScore += 5;
    const formationData = FORMATION_POSITIONS[preferences.preferredFormation];
    if (formationData) {
      if (formationData.priority.includes(player.position)) score += 5;
      else if (formationData.secondary.includes(player.position)) score += 2;
    }
  }

  maxScore += 20;
  const rating = parseFloat(player.overallRating) || 0;
  score += Math.min((rating / 10) * 20, 20);

  maxScore += 15;
  const formScore = parseFloat(player.formScore) || 0;
  score += Math.min((formScore / 100) * 15, 15);

  maxScore += 10;
  if (preferences?.targetAgeMin && preferences?.targetAgeMax) {
    const age = parseInt(player.age) || 0;
    const min = parseInt(preferences.targetAgeMin);
    const max = parseInt(preferences.targetAgeMax);
    if (age >= min && age <= max) score += 10;
    else if (age > max) score += Math.max(0, 10 - (age - max) * 2);
    else score += Math.max(0, 10 - (min - age) * 2);
  } else {
    score += 5;
  }

  maxScore += 10;
  const matches = parseInt(player.matchesPlayed) || 0;
  score += Math.min((matches / 10) * 10, 10);

  maxScore += 10;
  if (preferences?.targetRegions?.length) {
    const regions = Array.isArray(preferences.targetRegions)
      ? preferences.targetRegions
      : JSON.parse(preferences.targetRegions || "[]");
    if (regions.length && player.region) {
      const regionMatch = regions.some(
        (r) => r.toLowerCase() === player.region.toLowerCase()
      );
      score += regionMatch ? 10 : 2;
    } else {
      score += 5;
    }
  } else {
    score += 5;
  }

  maxScore += 5;
  if (preferences?.preferredFoot && preferences.preferredFoot !== "ANY") {
    if (player.preferredFoot === preferences.preferredFoot) score += 5;
  } else {
    score += 2.5;
  }

  maxScore += 5;
  if (preferences?.targetCompetitions?.length) {
    const competitionMatch = checkCompetitionMatch(
      player.competitions,
      preferences.targetCompetitions
    );
    score += competitionMatch ? 5 : 0;
  } else {
    score += 2.5;
  }

  maxScore += 5;
  if (preferences?.minHeightCM && preferences?.maxHeightCM) {
    const height = parseFloat(player.heightinCM) || 0;
    const min = parseFloat(preferences.minHeightCM);
    const max = parseFloat(preferences.maxHeightCM);
    if (height >= min && height <= max) score += 5;
    else if (height > max) score += Math.max(0, 5 - (height - max) * 0.5);
    else if (height < min) score += Math.max(0, 5 - (min - height) * 0.5);
  } else {
    score += 2.5;
  }

  maxScore += 5;
  if (preferences?.minWeightKG && preferences?.maxWeightKG) {
    const weight = parseFloat(player.WeightinKg) || 0;
    const min = parseFloat(preferences.minWeightKG);
    const max = parseFloat(preferences.maxWeightKG);
    if (weight >= min && weight <= max) score += 5;
    else if (weight > max) score += Math.max(0, 5 - (weight - max) * 0.5);
    else if (weight < min) score += Math.max(0, 5 - (min - weight) * 0.5);
  } else {
    score += 2.5;
  }

  const percentage = Math.round((score / maxScore) * 100);
  return Math.min(percentage, 100);
}


async function getRecommendations(
  recruiterId,
  preferences,
  limit = 10,
  offset = 0,
  filters = {}
) {

  const [shortlistedRows] = await db.query(
    `SELECT PlayerID FROM recruitershortlist WHERE RecruiterID = ?`,
    [recruiterId]
  );
  const shortlistedIds = new Set(shortlistedRows.map((r) => r.PlayerID));

  let recentShortlistPlayers = [];
  if (preferences?.boostRecentShortlist) {
    const [recent] = await db.query(
      `SELECT s.PlayerID FROM recruitershortlist s
       WHERE s.RecruiterID = ? ORDER BY s.createdAt DESC LIMIT 5`,
      [recruiterId]
    );
    if (recent.length) {
      const ids = recent.map((r) => r.PlayerID);
      const [players] = await db.query(
        `SELECT p.PlayerID, p.primaryPosition, t.region
         FROM player p
         LEFT JOIN team t ON p.TeamID = t.TeamID
         WHERE p.PlayerID IN (${ids.map(() => "?").join(",")})`,
        ids
      );
      recentShortlistPlayers = players;
    }
  }

  let viewedIds = new Set();
  if (preferences?.unseenPriority) {
    const [viewed] = await db.query(
      `SELECT PlayerID FROM recruiterviews WHERE RecruiterID = ?`,
      [recruiterId]
    );
    viewedIds = new Set(viewed.map((r) => r.PlayerID));
  }

  const [windows] = await db.query(
    `SELECT region FROM transferwindow 
     WHERE isActive = TRUE AND startDate <= NOW() AND endDate >= NOW()`
  );
  const openRegions = new Set(windows.map((w) => w.region).concat(["All"]));

  let dateCondition = "";
  if (preferences?.recentAppearances && preferences.recentAppearances !== "All") {
    let days;
    if (preferences.recentAppearances === "30 Days") days = 30;
    else if (preferences.recentAppearances === "90 Days") days = 90;
    else if (preferences.recentAppearances === "Season") {
      const now = new Date();
      const seasonStart = new Date(now.getFullYear(), 0, 1);
      days = Math.floor((now - seasonStart) / (1000 * 60 * 60 * 24));
    }
    if (days) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      const cutoff = cutoffDate.toISOString().split('T')[0];
      dateCondition = `AND m.matchDate >= '${cutoff}'`;
    }
  }

  let sql = `
    SELECT 
      u.UserID,
      u.firstName,
      u.lastName,
      u.dateOfBirth,
      p.PlayerID,
      p.primaryPosition AS position,
      -- Dynamic overall rating (average of all matches, no date filter)
      COALESCE((
        SELECT ROUND(AVG(mp_all.rating), 1)
        FROM matchplayerperformance mp_all
        WHERE mp_all.PlayerID = p.PlayerID
      ), 0) AS overallRating,
      p.availabilityStatus,
      t.teamName,
      t.region,
      TIMESTAMPDIFF(YEAR, u.dateOfBirth, CURDATE()) AS age,
      -- Form score (capped at 100)
      LEAST(
        COALESCE((
          SELECT ROUND(AVG(sub.rating) * 10, 1)
          FROM (
            SELECT mp.rating
            FROM matchplayerperformance mp
            JOIN \`match\` m ON mp.MatchID = m.MatchID
            WHERE mp.PlayerID = p.PlayerID ${dateCondition}
            ORDER BY m.matchDate DESC
            LIMIT ${preferences?.recentFormWindow || 5}
          ) AS sub
        ), 0),
        100
      ) AS formScore,
      -- Number of matches played (within date window)
      COALESCE((
        SELECT COUNT(*)
        FROM matchplayerperformance mp
        JOIN \`match\` m ON mp.MatchID = m.MatchID
        WHERE mp.PlayerID = p.PlayerID ${dateCondition}
      ), 0) AS matchesPlayed,
      -- Average match rating (within date window)
      COALESCE((
        SELECT ROUND(AVG(mp.rating), 1)
        FROM matchplayerperformance mp
        JOIN \`match\` m ON mp.MatchID = m.MatchID
        WHERE mp.PlayerID = p.PlayerID ${dateCondition}
      ), 0) AS averageRating,
      -- Total goals (within date window)
      COALESCE((
        SELECT SUM(mp.goals)
        FROM matchplayerperformance mp
        JOIN \`match\` m ON mp.MatchID = m.MatchID
        WHERE mp.PlayerID = p.PlayerID ${dateCondition}
      ), 0) AS totalGoals,
      -- Total assists (within date window)
      COALESCE((
        SELECT SUM(mp.assists)
        FROM matchplayerperformance mp
        JOIN \`match\` m ON mp.MatchID = m.MatchID
        WHERE mp.PlayerID = p.PlayerID ${dateCondition}
      ), 0) AS totalAssists,
      -- Average minutes per match (within date window)
      COALESCE((
        SELECT ROUND(AVG(mp.minutesPlayed), 1)
        FROM matchplayerperformance mp
        JOIN \`match\` m ON mp.MatchID = m.MatchID
        WHERE mp.PlayerID = p.PlayerID ${dateCondition}
      ), 0) AS avgMinutes,
      -- Competitions (within date window)
      COALESCE((
        SELECT GROUP_CONCAT(DISTINCT m.competition)
        FROM matchplayerperformance mp
        JOIN \`match\` m ON mp.MatchID = m.MatchID
        WHERE mp.PlayerID = p.PlayerID ${dateCondition}
        LIMIT 10
      ), '') AS competitions,
      -- Development score (average of four scores from the latest record)
      COALESCE((
        SELECT ROUND((technicalScore + tacticalScore + physicalScore + mentalScore) / 4, 1)
        FROM developmentprogress
        WHERE PlayerID = p.PlayerID
        ORDER BY progressDate DESC
        LIMIT 1
      ), 0) AS developmentScore,
      -- Improvement trend (compare latest vs previous total)
      COALESCE((
        SELECT
          CASE
            WHEN prev.score IS NULL OR latest.score = prev.score THEN 'Stable'
            WHEN latest.score > prev.score THEN 'Rising'
            ELSE 'Declining'
          END
        FROM (
          SELECT technicalScore + tacticalScore + physicalScore + mentalScore AS score
          FROM developmentprogress
          WHERE PlayerID = p.PlayerID
          ORDER BY progressDate DESC
          LIMIT 1
        ) latest
        LEFT JOIN (
          SELECT technicalScore + tacticalScore + physicalScore + mentalScore AS score
          FROM developmentprogress
          WHERE PlayerID = p.PlayerID
          ORDER BY progressDate DESC
          LIMIT 1 OFFSET 1
        ) prev ON TRUE
      ), 'Stable') AS improvementTrend,
      p.WeightinKg,
      p.heightinCM,
      p.preferredFoot
    FROM player p
    JOIN user u ON p.PlayerID = u.UserID
    LEFT JOIN team t ON p.TeamID = t.TeamID
    WHERE u.isActive = TRUE
  `;

  const params = [];

  //  base filters (overall rating, age, foot, height, weight, matches played) 
  if (preferences?.minOverallRating) {
    sql += ` AND COALESCE((
      SELECT ROUND(AVG(mp_all.rating), 1)
      FROM matchplayerperformance mp_all
      WHERE mp_all.PlayerID = p.PlayerID
    ), 0) >= ?`;
    params.push(preferences.minOverallRating);
  }
  if (preferences?.targetAgeMin) {
    sql += ` AND TIMESTAMPDIFF(YEAR, u.dateOfBirth, CURDATE()) >= ?`;
    params.push(preferences.targetAgeMin);
  }
  if (preferences?.targetAgeMax) {
    sql += ` AND TIMESTAMPDIFF(YEAR, u.dateOfBirth, CURDATE()) <= ?`;
    params.push(preferences.targetAgeMax);
  }
  if (preferences?.preferredFoot && preferences.preferredFoot !== "ANY") {
    sql += ` AND p.preferredFoot = ?`;
    params.push(preferences.preferredFoot);
  }
  if (preferences?.minHeightCM) {
    sql += ` AND p.heightinCM >= ?`;
    params.push(preferences.minHeightCM);
  }
  if (preferences?.maxHeightCM) {
    sql += ` AND p.heightinCM <= ?`;
    params.push(preferences.maxHeightCM);
  }
  if (preferences?.minWeightKG) {
    sql += ` AND p.WeightinKg >= ?`;
    params.push(preferences.minWeightKG);
  }
  if (preferences?.maxWeightKG) {
    sql += ` AND p.WeightinKg <= ?`;
    params.push(preferences.maxWeightKG);
  }
  if (preferences?.minMatchesPlayed) {
    sql += ` AND COALESCE((SELECT COUNT(*) FROM matchplayerperformance mp WHERE mp.PlayerID = p.PlayerID), 0) >= ?`;
    params.push(preferences.minMatchesPlayed);
  }

  //  Position filter (priority + secondary) 
  let allowedPositions = [];
  if (preferences?.priorityPositions?.length) {
    const pri = Array.isArray(preferences.priorityPositions)
      ? preferences.priorityPositions
      : JSON.parse(preferences.priorityPositions || "[]");
    allowedPositions.push(...pri);
  }
  if (preferences?.secondaryPositions?.length) {
    const sec = Array.isArray(preferences.secondaryPositions)
      ? preferences.secondaryPositions
      : JSON.parse(preferences.secondaryPositions || "[]");
    allowedPositions.push(...sec);
  }
  if (allowedPositions.length) {
    allowedPositions = [...new Set(allowedPositions)];
    sql += ` AND p.primaryPosition IN (${allowedPositions.map(() => "?").join(",")})`;
    params.push(...allowedPositions);
  }

  //  Filters from request (position, age range, rating, status, region, foot, search) 
  if (filters.position) {
    sql += ` AND p.primaryPosition = ?`;
    params.push(filters.position);
  }
  if (filters.ageMin) {
    sql += ` AND TIMESTAMPDIFF(YEAR, u.dateOfBirth, CURDATE()) >= ?`;
    params.push(parseInt(filters.ageMin));
  }
  if (filters.ageMax) {
    sql += ` AND TIMESTAMPDIFF(YEAR, u.dateOfBirth, CURDATE()) <= ?`;
    params.push(parseInt(filters.ageMax));
  }
  if (filters.ratingMin) {
    sql += ` AND COALESCE((
      SELECT ROUND(AVG(mp_all.rating), 1)
      FROM matchplayerperformance mp_all
      WHERE mp_all.PlayerID = p.PlayerID
    ), 0) >= ?`;
    params.push(parseFloat(filters.ratingMin));
  }
  if (filters.status) {
    sql += ` AND p.availabilityStatus = ?`;
    params.push(filters.status);
  }
  if (filters.region) {
    sql += ` AND t.region = ?`;
    params.push(filters.region);
  }
  if (filters.preferredFoot) {
    sql += ` AND p.preferredFoot = ?`;
    params.push(filters.preferredFoot);
  }
  if (filters.query) {
    const searchTerm = `%${filters.query}%`;
    sql += ` AND (u.firstName LIKE ? OR u.lastName LIKE ? OR t.teamName LIKE ?)`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  //  Filters from preferences (match rating, goals, assists, avg minutes, dev score, trend) 
  if (preferences?.minMatchRating) {
    sql += ` AND COALESCE((
      SELECT ROUND(AVG(mp.rating), 1)
      FROM matchplayerperformance mp
      JOIN \`match\` m ON mp.MatchID = m.MatchID
      WHERE mp.PlayerID = p.PlayerID ${dateCondition}
    ), 0) >= ?`;
    params.push(preferences.minMatchRating);
  }
  if (preferences?.minGoals) {
    sql += ` AND COALESCE((
      SELECT SUM(mp.goals)
      FROM matchplayerperformance mp
      JOIN \`match\` m ON mp.MatchID = m.MatchID
      WHERE mp.PlayerID = p.PlayerID ${dateCondition}
    ), 0) >= ?`;
    params.push(preferences.minGoals);
  }
  if (preferences?.minAssists) {
    sql += ` AND COALESCE((
      SELECT SUM(mp.assists)
      FROM matchplayerperformance mp
      JOIN \`match\` m ON mp.MatchID = m.MatchID
      WHERE mp.PlayerID = p.PlayerID ${dateCondition}
    ), 0) >= ?`;
    params.push(preferences.minAssists);
  }
  if (preferences?.minAvgMinutes) {
    sql += ` AND COALESCE((
      SELECT ROUND(AVG(mp.minutesPlayed), 1)
      FROM matchplayerperformance mp
      JOIN \`match\` m ON mp.MatchID = m.MatchID
      WHERE mp.PlayerID = p.PlayerID ${dateCondition}
    ), 0) >= ?`;
    params.push(preferences.minAvgMinutes);
  }
  if (preferences?.minDevelopmentScore) {
    sql += ` AND COALESCE((
      SELECT ROUND((technicalScore + tacticalScore + physicalScore + mentalScore) / 4, 1)
      FROM developmentprogress
      WHERE PlayerID = p.PlayerID
      ORDER BY progressDate DESC
      LIMIT 1
    ), 0) >= ?`;
    params.push(preferences.minDevelopmentScore);
  }
  if (preferences?.improvementTrend && preferences.improvementTrend !== "Any") {
    sql += ` AND COALESCE((
      SELECT
        CASE
          WHEN prev.score IS NULL OR latest.score = prev.score THEN 'Stable'
          WHEN latest.score > prev.score THEN 'Rising'
          ELSE 'Declining'
        END
      FROM (
        SELECT technicalScore + tacticalScore + physicalScore + mentalScore AS score
        FROM developmentprogress
        WHERE PlayerID = p.PlayerID
        ORDER BY progressDate DESC
        LIMIT 1
      ) latest
      LEFT JOIN (
        SELECT technicalScore + tacticalScore + physicalScore + mentalScore AS score
        FROM developmentprogress
        WHERE PlayerID = p.PlayerID
        ORDER BY progressDate DESC
        LIMIT 1 OFFSET 1
      ) prev ON TRUE
    ), 'Stable') = ?`;
    params.push(preferences.improvementTrend);
  }

  //  Order and limit 
  const fetchLimit = limit * 3;
  sql += ` ORDER BY COALESCE((
    SELECT ROUND(AVG(mp_all.rating), 1)
    FROM matchplayerperformance mp_all
    WHERE mp_all.PlayerID = p.PlayerID
  ), 0) DESC LIMIT ?`;
  params.push(fetchLimit);

  const [rows] = await db.query(sql, params);

  //  Cap formScore in JavaScript 
  for (const player of rows) {
    player.formScore = Math.min(parseFloat(player.formScore) || 0, 100);
  }

  //  Score and process each player 
  const scored = [];
  for (const player of rows) {
    let score = calculateScore(player, preferences);

    // Boost Recent Shortlist
    if (preferences?.boostRecentShortlist && recentShortlistPlayers.length) {
      let similarity = 0;
      for (const rp of recentShortlistPlayers) {
        if (player.position === rp.primaryPosition) similarity += 0.3;
        if (player.region === rp.region) similarity += 0.2;
      }
      const boost = 1 + Math.min(similarity / recentShortlistPlayers.length, 0.5);
      score *= boost;
    }

    // Unseen Priority
    if (preferences?.unseenPriority && !viewedIds.has(player.PlayerID)) {
      score *= 1.3;
    }

    score = Math.min(score, 100);

    // Determine status
    let status;
    const isShortlisted = shortlistedIds.has(player.PlayerID);
    if (isShortlisted) {
      status = "Shortlisted";
    } else {
      const windowOpen = openRegions.has(player.region) || openRegions.has("All");
      if (!windowOpen) {
        status = "Unavailable";
      } else if (player.availabilityStatus === "Loaned") {
        status = "Loaned";
      } else if (player.availabilityStatus === "Injured") {
        status = "Injured";
      } else if (player.availabilityStatus === "Unavailable") {
        status = "Unavailable";
      } else if (score >= 70) {
        status = "Recommended";
      } else {
        status = "Available";
      }
    }

    scored.push({
      ...player,
      rawScore: score,
      recommendationScore: Math.min(Math.round(score), 100),
      status,
      isShortlisted,
      positionMatchType: getPositionMatchType(player.position, preferences),
      regionMatch: getRegionMatch(player.region, preferences?.targetRegions),
      competitionMatch: checkCompetitionMatch(
        player.competitions,
        preferences?.targetCompetitions
      ),
    });
  }

  //  4. Apply diversity and team variety 
  scored.sort((a, b) => b.rawScore - a.rawScore);

  const finalList = [];
  const teamCount = {};
  const regionCount = {};
  const MAX_PER_TEAM = 3;

  for (const player of scored) {
    let adjustedScore = player.rawScore;

    if (preferences?.diversityBoost) {
      const tCount = teamCount[player.TeamID] || 0;
      const rCount = regionCount[player.region] || 0;
      const teamPenalty = 1 - Math.min(tCount * 0.1, 0.3);
      const regionPenalty = 1 - Math.min(rCount * 0.05, 0.2);
      adjustedScore *= teamPenalty * regionPenalty;
    }

    if (preferences?.teamVariety) {
      const tCount = teamCount[player.TeamID] || 0;
      if (tCount >= MAX_PER_TEAM) continue;
    }

    adjustedScore = Math.min(adjustedScore, 100);

    teamCount[player.TeamID] = (teamCount[player.TeamID] || 0) + 1;
    regionCount[player.region] = (regionCount[player.region] || 0) + 1;
    finalList.push({
      ...player,
      recommendationScore: Math.min(Math.round(adjustedScore), 100),
    });
  }

  //  5. Final sort (Shortlisted first, then score) 
  finalList.sort((a, b) => {
    if (a.isShortlisted && !b.isShortlisted) return -1;
    if (!a.isShortlisted && b.isShortlisted) return 1;
    return b.recommendationScore - a.recommendationScore;
  });



const [allPlayers] = await db.query(`
  SELECT
    p.PlayerID,
    COALESCE(ROUND(AVG(mp.rating), 1), 0) AS overallRating
  FROM player p
  JOIN user u ON p.PlayerID = u.UserID
  LEFT JOIN team t ON p.TeamID = t.TeamID
  LEFT JOIN matchplayerperformance mp ON p.PlayerID = mp.PlayerID
  WHERE u.isActive = TRUE
  GROUP BY 
    u.UserID, u.firstName, u.lastName, u.email, 
    p.PlayerID, p.primaryPosition, p.WeightinKg, p.heightinCM,
    p.preferredFoot, p.jerseyNumber, p.playStyle,
    t.TeamID, t.teamName, t.region,
    u.dateOfBirth
  ORDER BY overallRating DESC
  LIMIT 100
`);

const rankMap = {};
allPlayers.forEach((p, index) => {
  rankMap[p.PlayerID] = index + 1;
});

finalList.forEach(player => {
  player.globalRank = rankMap[player.PlayerID] || 0;
});

  return finalList.slice(0, limit);
}

module.exports = { getRecommendations, calculateScore };