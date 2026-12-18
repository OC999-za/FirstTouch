const db = require("../config/db");

async function getMatchesWithPerformances(teamId, limit = 5, offset = 0, isAdmin = false) {
    console.log("get matches with performances hit");
    
    let sql = `
        SELECT SQL_CALC_FOUND_ROWS
            m.MatchID,
            m.opponentName,
            m.matchDate,
            m.venue,
            m.competition,
            m.opponentScore,
            m.teamScore,
            m.resultType,
            m.status,
            m.adminNote,
            m.notes,
            t.teamName AS homeTeam,
            CONCAT(coachUser.firstName, ' ', coachUser.lastName) AS coachName,
            JSON_ARRAYAGG(
                JSON_OBJECT(
                    'PlayerID', mp.PlayerID,
                    'firstName', u.firstName,
                    'lastName', u.lastName,
                    'position', p.primaryPosition,
                    'minutesPlayed', mp.minutesPlayed,
                    'goals', mp.goals,
                    'assists', mp.assists,
                    'shots', mp.shots,
                    'shotsOnTarget', mp.shotsOnTarget,
                    'passes', mp.passes,
                    'passesCompleted', mp.passesCompleted,
                    'dribblesCompleted', mp.dribblesCompleted,
                    'saves', mp.saves,
                    'interceptions', mp.interceptions,
                    'rating', mp.rating,
                    'passAccuracy', mp.passAccuracy,
                    'coachComment', mp.coachComment,
                    'keyPasses', mp.keyPasses,
                    'crosses', mp.crosses,
                    'crossesCompleted', mp.crossesCompleted,
                    'throughBalls', mp.throughBalls,
                    'longBalls', mp.longBalls,
                    'shotsBlocked', mp.shotsBlocked,
                    'shotsOffTarget', mp.shotsOffTarget,
                    'bigChancesMissed', mp.bigChancesMissed,
                    'goalsFromHeaders', mp.goalsFromHeaders,
                    'tackles', mp.tackles,
                    'tacklesAttempted', mp.tacklesAttempted,
                    'clearances', mp.clearances,
                    'blocks', mp.blocks,
                    'aerialDuelsWon', mp.aerialDuelsWon,
                    'aerialDuelsLost', mp.aerialDuelsLost,
                    'goalsConceded', mp.goalsConceded,
                    'cleanSheets', mp.cleanSheets,
                    'penaltiesSaved', mp.penaltiesSaved,
                    'claims', mp.claims,
                    'sweeperActions', mp.sweeperActions,
                    'passesFromBack', mp.passesFromBack,
                    'fouls', mp.fouls,
                    'foulsWon', mp.foulsWon,
                    'offsides', mp.offsides,
                    'yellowCards', mp.yellowCards,
                    'redCards', mp.redCards,
                    'ownGoals', mp.ownGoals
                )
            ) AS players
        FROM \`match\` m
        LEFT JOIN matchplayerperformance mp ON m.MatchID = mp.MatchID
        LEFT JOIN player p ON mp.PlayerID = p.PlayerID
        LEFT JOIN user u ON p.PlayerID = u.UserID
        LEFT JOIN team t ON m.TeamID = t.TeamID
        LEFT JOIN coach c ON m.CoachID = c.CoachID
        LEFT JOIN user coachUser ON c.CoachID = coachUser.UserID
        WHERE 1=1
    `;
    const params = [];

    if (isAdmin) {
        sql += ` AND m.status = 'pending_approval'`;
    } else {
        if (!teamId) {
            throw new Error("Team ID required for non-admin users.");
        }
        sql += ` AND m.TeamID = ?`;
        params.push(teamId);
    }

    sql += ` GROUP BY m.MatchID ORDER BY m.matchDate DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const [rows] = await db.query(sql, params);
    const [[{ total }]] = await db.query("SELECT FOUND_ROWS() AS total");

    const matches = rows.map(row => ({
        ...row,
        players: row.players
            ? (typeof row.players === 'string' ? JSON.parse(row.players) : row.players)
            : []
    }));

    return { total, matches };
}

async function getMatchesByTeam(teamId, limit = 5) {
    const [rows] = await db.query(
        `
        SELECT 
            MatchID,
            opponentName,
            matchDate,
            venue,
            competition,
            opponentScore,
            teamScore,
            resultType,
            notes
        FROM \`match\`
        WHERE TeamID = ?
        ORDER BY matchDate DESC
        LIMIT ?
        `,
        [teamId, limit]
    );
    return rows;
}

/**
 * Create a new match with notes field
 */
async function createMatch(matchData) {
    const {
        coachId,
        teamId,
        opponentName,
        matchDate,
        venue,
        competition,
        opponentScore,
        teamScore,
        resultType,
        notes,
    } = matchData;

    const [result] = await db.query(
        `
        INSERT INTO \`match\`
        (CoachID, TeamID, opponentName, matchDate, venue,
         competition, opponentScore, teamScore, resultType, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [coachId, teamId, opponentName, matchDate, venue,
         competition, opponentScore, teamScore, resultType, notes || '']
    );
    return result.insertId;
}

/**
 * Add player performance for a match
 */

async function addPlayerPerformance(matchId, playerId, stats) {
    // Destructure with defaults – all fields must be present
    const {
        minutesPlayed = 0,
        goals = 0,
        assists = 0,
        shots = 0,
        shotsOnTarget = 0,
        passes = 0,
        passesCompleted = 0,
        dribblesCompleted = 0,
        saves = 0,
        interceptions = 0,
        rating = 0,
        coachComment = '',
        passAccuracy = 0,
        shotAccuracy = 0,
        keyPasses = 0,
        crosses = 0,
        crossesCompleted = 0,
        throughBalls = 0,
        longBalls = 0,
        shotsBlocked = 0,
        shotsOffTarget = 0,
        bigChancesMissed = 0,
        goalsFromHeaders = 0,
        tackles = 0,
        tacklesAttempted = 0,
        clearances = 0,
        blocks = 0,
        aerialDuelsWon = 0,
        aerialDuelsLost = 0,
        goalsConceded = 0,
        cleanSheets = 0,
        penaltiesSaved = 0,
        claims = 0,
        sweeperActions = 0,
        passesFromBack = 0,
        fouls = 0,
        foulsWon = 0,
        offsides = 0,
        yellowCards = 0,
        redCards = 0,
        ownGoals = 0,
    } = stats;

    // Calculate derived values if needed
    const finalPassAccuracy = passAccuracy > 0
        ? passAccuracy
        : (passes > 0 ? Math.round((passesCompleted / passes) * 100 * 100) / 100 : 0);

    const finalShotAccuracy = shotAccuracy > 0
        ? shotAccuracy
        : (shots > 0 ? Math.round((shotsOnTarget / shots) * 100 * 100) / 100 : 0);

    // IMPORTANT: Count placeholders (43) and values (43) – they must match
    const sql = `
        INSERT INTO matchplayerperformance (
            MatchID, PlayerID,
            minutesPlayed, goals, assists,
            shots, shotsOnTarget, passes, passesCompleted,
            dribblesCompleted, saves, interceptions, rating,
            coachComment, passAccuracy, shotAccuracy,
            keyPasses, crosses, crossesCompleted, throughBalls, longBalls,
            shotsBlocked, shotsOffTarget, bigChancesMissed, goalsFromHeaders,
            tackles, tacklesAttempted, clearances, blocks,
            aerialDuelsWon, aerialDuelsLost,
            goalsConceded, cleanSheets, penaltiesSaved, claims,
            sweeperActions, passesFromBack,
            fouls, foulsWon, offsides, yellowCards, redCards, ownGoals
        ) VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?
        )
    `;

    const values = [
        matchId, playerId,
        minutesPlayed, goals, assists,
        shots, shotsOnTarget, passes, passesCompleted,
        dribblesCompleted, saves, interceptions, rating,
        coachComment, finalPassAccuracy, finalShotAccuracy,
        keyPasses, crosses, crossesCompleted, throughBalls, longBalls,
        shotsBlocked, shotsOffTarget, bigChancesMissed, goalsFromHeaders,
        tackles, tacklesAttempted, clearances, blocks,
        aerialDuelsWon, aerialDuelsLost,
        goalsConceded, cleanSheets, penaltiesSaved, claims,
        sweeperActions, passesFromBack,
        fouls, foulsWon, offsides, yellowCards, redCards, ownGoals
    ];



    await db.query(sql, values);
}

async function getMatchesByPlayer(playerId) {
    const [rows] = await db.query(
        `
        SELECT 
            m.MatchID,
            m.opponentName,
            m.matchDate,
            m.venue,
            m.competition,
            m.opponentScore,
            m.teamScore,
            m.resultType,
            m.notes,
            m.createdAt,

            JSON_OBJECT(
                'PlayerID', mp.PlayerID,
                'firstName', u.firstName,
                'lastName', u.lastName,
                'position', p.primaryPosition,
                'minutesPlayed', mp.minutesPlayed,
                'goals', mp.goals,
                'assists', mp.assists,
                'shots', mp.shots,
                'shotsOnTarget', mp.shotsOnTarget,
                'passes', mp.passes,
                'passesCompleted', mp.passesCompleted,
                'dribblesCompleted', mp.dribblesCompleted,
                'saves', mp.saves,
                'interceptions', mp.interceptions,
                'rating', mp.rating,
                'passAccuracy', mp.passAccuracy,
                'shotAccuracy', mp.shotAccuracy,
                'coachComment', mp.coachComment,
                'keyPasses', mp.keyPasses,
                'crosses', mp.crosses,
                'crossesCompleted', mp.crossesCompleted,
                'throughBalls', mp.throughBalls,
                'longBalls', mp.longBalls,
                'shotsBlocked', mp.shotsBlocked,
                'shotsOffTarget', mp.shotsOffTarget,
                'bigChancesMissed', mp.bigChancesMissed,
                'goalsFromHeaders', mp.goalsFromHeaders,
                'tackles', mp.tackles,
                'tacklesAttempted', mp.tacklesAttempted,
                'clearances', mp.clearances,
                'blocks', mp.blocks,
                'aerialDuelsWon', mp.aerialDuelsWon,
                'aerialDuelsLost', mp.aerialDuelsLost,
                'goalsConceded', mp.goalsConceded,
                'cleanSheets', mp.cleanSheets,
                'penaltiesSaved', mp.penaltiesSaved,
                'claims', mp.claims,
                'sweeperActions', mp.sweeperActions,
                'passesFromBack', mp.passesFromBack,
                'fouls', mp.fouls,
                'foulsWon', mp.foulsWon,
                'offsides', mp.offsides,
                'yellowCards', mp.yellowCards,
                'redCards', mp.redCards,
                'ownGoals', mp.ownGoals
            ) AS playerPerformance

        FROM \`match\` m
        JOIN matchplayerperformance mp 
            ON m.MatchID = mp.MatchID
        JOIN player p 
            ON mp.PlayerID = p.PlayerID
        JOIN user u 
            ON p.PlayerID = u.UserID

        WHERE mp.PlayerID = ?

        ORDER BY m.matchDate DESC
        `,
        [playerId]
    );

    return rows.map(row => ({
        MatchID: row.MatchID,
        opponentName: row.opponentName,
        matchDate: row.matchDate,
        venue: row.venue,
        competition: row.competition,
        opponentScore: row.opponentScore,
        teamScore: row.teamScore,
        resultType: row.resultType,
        notes: row.notes,
        createdAt: row.createdAt,

        playerPerformance:
            typeof row.playerPerformance === "string"
                ? JSON.parse(row.playerPerformance)
                : row.playerPerformance
    }));
}

async function getTeamPerformance(teamId) {
    const sql = `
        SELECT
            COUNT(*) AS matches,
            SUM(CASE WHEN resultType = 'WIN' THEN 1 ELSE 0 END) AS wins,
            SUM(CASE WHEN resultType = 'DRAW' THEN 1 ELSE 0 END) AS draws,
            SUM(CASE WHEN resultType = 'LOSS' THEN 1 ELSE 0 END) AS losses,
            SUM(teamScore) AS goalsScored,
            SUM(opponentScore) AS goalsConceded
        FROM \`match\`
        WHERE TeamID = ?
    `;
    const [rows] = await db.execute(sql, [teamId]);
    const result = rows[0];
    result.winRate = result.matches > 0 ? (result.wins / result.matches) * 100 : 0;
    result.goalDifference = result.goalsScored - result.goalsConceded;
    return result;
}
async function getMatchTrend(teamId) {
    const sql = `
        SELECT 
            matchDate,
            resultType,
            teamScore,
            opponentScore
        FROM \`match\`
        WHERE TeamID = ?
        ORDER BY matchDate ASC
    `;
    const [rows] = await db.execute(sql, [teamId]);
    return rows;
}

async function approveMatch(matchId) {
    const sql = `UPDATE \`match\` 
                SET status = 'approved' WHERE MatchID = ?`;
    await db.execute(sql, [matchId]);
}

async function rejectMatch(matchId, reason) {
    const sql = `UPDATE \`match\`
                 SET status = 'rejected', adminNote = ? WHERE MatchID = ?`;
    await db.execute(sql, [reason || null, matchId]);
}

// Private per-user note on a player's performance in a match
async function getMatchNote(matchId, playerId, userId) {
    const [rows] = await db.query(
        `SELECT note, updated_at AS updatedAt FROM match_notes
         WHERE match_id = ? AND player_id = ? AND user_id = ?`,
        [matchId, playerId, userId]
    );
    return rows.length ? rows[0] : { note: "", updatedAt: null };
}

async function saveMatchNote(matchId, playerId, userId, note) {
    await db.query(
        `INSERT INTO match_notes (match_id, player_id, user_id, note)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE note = VALUES(note)`,
        [matchId, playerId, userId, note]
    );
}

module.exports = {
    getMatchNote,
    saveMatchNote,
    rejectMatch,
    approveMatch,
    getMatchTrend,
    getTeamPerformance,
    getMatchesByTeam,
    getMatchesWithPerformances,
    createMatch,
    addPlayerPerformance,
    getMatchesByPlayer,
};


