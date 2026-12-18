const db = require("../config/db");
const { calculateScore } = require("../services/recommendationService");

async function addToShortlist(recruiterId, playerId, notes = '') {
    await db.query(
        `
        INSERT INTO recruitershortlist (RecruiterID, PlayerID, notes)
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE
            notes = VALUES(notes),
            updatedAt = CURRENT_TIMESTAMP
        `,
        [recruiterId, playerId, notes]
    );
    
    const [rows] = await db.query(
        `
        SELECT * FROM recruitershortlist WHERE RecruiterID = ? AND PlayerID = ?
        `,
        [recruiterId, playerId]
    );
    return rows[0];
}

async function removeFromShortlist(recruiterId, playerId) {
    const [result] = await db.query(
        `
        DELETE FROM recruitershortlist WHERE RecruiterID = ? AND PlayerID = ?
        `,
        [recruiterId, playerId]
    );
    return result.affectedRows > 0;
}

function scoreToPriority(score) {
    if (score >= 80) return "Critical Priority";
    if (score >= 70) return "High Priority";
    if (score >= 50) return "Medium Priority";
    return "Low Priority";
}

async function getShortlist(recruiterId, limit = 20, offset = 0) {
    // recruiter preferences
    const [prefRows] = await db.query(
        `SELECT 
            priorityPositions, 
            secondaryPositions, 
            minOverallRating, 
            targetAgeMin, 
            targetAgeMax,
            preferredFoot, 
            targetRegions, 
            targetCompetitions,
            minHeightCM,
            maxHeightCM,
            minWeightKG,
            maxWeightKG,
            minDevelopmentScore,
            improvementTrend,
            minMatchRating,
            minGoals,
            minAssists,
            minAvgMinutes,
            minMatchesPlayed,
            recentFormWindow,
            positionVersatility,
            boostRecentShortlist,
            diversityBoost,
            unseenPriority,
            teamVariety
        FROM recruiter 
        WHERE RecruiterID = ?`,
        [recruiterId]
    );
    const preferences = prefRows[0] || {};

    // shortlisted players with all required fields, including dynamic overallRating
    const [rows] = await db.query(
        `
        SELECT 
            s.ShortlistID,
            s.notes,
            s.createdAt AS shortlistedAt,
            u.UserID,
            u.firstName,
            u.lastName,
            u.email,
            u.phoneNumber,
            u.dateOfBirth,
            p.PlayerID,
            p.primaryPosition AS position,
            COALESCE(rated.avgRating, 0) AS overallRating,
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
                (SELECT ROUND(AVG(sub.rating) * 10, 1)
                 FROM (SELECT mp.rating
                       FROM matchplayerperformance mp
                       WHERE mp.PlayerID = p.PlayerID
                       ORDER BY mp.createdAt DESC
                       LIMIT 5) AS sub),
                0
            ) AS formScore,
            COALESCE(
                (SELECT COUNT(*)
                 FROM matchplayerperformance mp
                 WHERE mp.PlayerID = p.PlayerID),
                0
            ) AS matchesPlayed,
            COALESCE(
                (SELECT GROUP_CONCAT(DISTINCT m.competition)
                 FROM matchplayerperformance mp
                 JOIN \`match\` m ON mp.MatchID = m.MatchID
                 WHERE mp.PlayerID = p.PlayerID
                 LIMIT 10),
                ''
            ) AS competitions,
            COALESCE(
                (SELECT ROUND((technicalScore + tacticalScore + physicalScore + mentalScore) / 4, 1)
                 FROM developmentprogress
                 WHERE PlayerID = p.PlayerID
                 ORDER BY progressDate DESC
                 LIMIT 1),
                0
            ) AS developmentScore,
            COALESCE(
                (SELECT CASE
                    WHEN prev.score IS NULL OR latest.score = prev.score THEN 'Stable'
                    WHEN latest.score > prev.score THEN 'Rising'
                    ELSE 'Declining'
                 END
                 FROM (SELECT technicalScore + tacticalScore + physicalScore + mentalScore AS score
                       FROM developmentprogress
                       WHERE PlayerID = p.PlayerID
                       ORDER BY progressDate DESC
                       LIMIT 1) latest
                 LEFT JOIN (SELECT technicalScore + tacticalScore + physicalScore + mentalScore AS score
                            FROM developmentprogress
                            WHERE PlayerID = p.PlayerID
                            ORDER BY progressDate DESC
                            LIMIT 1 OFFSET 1) prev ON TRUE),
                'Stable'
            ) AS improvementTrend
        FROM recruitershortlist s
        JOIN player p ON s.PlayerID = p.PlayerID
        JOIN user u ON p.PlayerID = u.UserID
        LEFT JOIN team t ON p.TeamID = t.TeamID
        LEFT JOIN (
            SELECT PlayerID, ROUND(AVG(rating), 1) AS avgRating
            FROM matchplayerperformance
            GROUP BY PlayerID
        ) rated ON p.PlayerID = rated.PlayerID
        WHERE s.RecruiterID = ? AND u.isActive = TRUE
        ORDER BY s.createdAt DESC
        LIMIT ? OFFSET ?
        `,
        [recruiterId, limit, offset]
    );

    // match score and priority for each player
    for (const player of rows) {
        const playerForScore = {
            position: player.position,
            overallRating: player.overallRating,  // now dynamic
            formScore: player.formScore,
            age: player.age,
            matchesPlayed: player.matchesPlayed,
            region: player.region,
            preferredFoot: player.preferredFoot,
            competitions: player.competitions,
            heightinCM: player.heightinCM,
            WeightinKg: player.WeightinKg,
            developmentScore: player.developmentScore,
            improvementTrend: player.improvementTrend
        };

        const matchScore = calculateScore(playerForScore, preferences);
        const roundedScore = Math.min(Math.round(matchScore), 100);
        
        player.recommendationScore = roundedScore;
        player.priority = scoreToPriority(roundedScore);
    }

    return rows;
}

async function isShortlisted(recruiterId, playerId) {
    const [rows] = await db.query(
        `
        SELECT 1 FROM recruitershortlist         WHERE RecruiterID = ? AND PlayerID = ?
        `,
        [recruiterId, playerId]
    );
    return rows.length > 0;
}

async function getRecruitersByPlayer(playerId) {
    const [rows] = await db.query(
        `SELECT RecruiterID FROM recruitershortlist WHERE PlayerID = ?`,
        [playerId]
    );
    return rows;
}

async function getShortlistedPlayerIds(recruiterId) {
    const [rows] = await db.query(
        `SELECT PlayerID FROM recruitershortlist WHERE RecruiterID = ?`,
        [recruiterId]
    );
    return rows.map(row => row.PlayerID);
}

module.exports = { getRecruitersByPlayer, addToShortlist, removeFromShortlist, getShortlist, isShortlisted, getShortlistedPlayerIds};


