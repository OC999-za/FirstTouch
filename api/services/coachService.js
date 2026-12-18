const db = require("../config/db");

async function getTeamIdByCoachId(coachId) {
    const [rows] = await db.query(
        "SELECT TeamID FROM team WHERE CoachID = ?",
        [coachId]
    );
    return rows.length ? rows[0].TeamID : null;
}


async function getCoachName(coachId) {
    const [rows] = await db.query(
        `SELECT firstName
         FROM user 
         WHERE UserID = ?`,
        [coachId]
    );

    return rows.length ? rows[0].firstName : "Coach";
}

async function getRegisteredPlayers(coachId) {
    const [rows] = await db.query(
        `SELECT COUNT(*) AS totalPlayers
         FROM player 
         WHERE CoachID = ?`,
        [coachId]
    );

    return rows[0].totalPlayers;
}

async function getTotalMatches(coachId) {
    const [rows] = await db.query(
        `SELECT COUNT(*) AS totalMatches
         FROM \`match\`
         WHERE CoachID = ?`,
        [coachId]
    );

    return rows[0].totalMatches;
}

async function getAverageRating(coachId) {
    const [rows] = await db.query(
        `
        SELECT COALESCE(AVG(player_avg.avgRating), 0) AS averageRating
        FROM (
            SELECT p.PlayerID, ROUND(AVG(mp.rating), 1) AS avgRating
            FROM player p
            LEFT JOIN matchplayerperformance mp ON p.PlayerID = mp.PlayerID
            WHERE p.CoachID = ?
            GROUP BY p.PlayerID
        ) AS player_avg
        `,
        [coachId]
    );

    return Number(rows[0].averageRating || 0).toFixed(1);
}

async function getTopPlayers(coachId) {
    const [rows] = await db.query(
        `
        SELECT
            u.firstName,
            u.lastName,
            p.primaryPosition,
            COALESCE(ROUND(AVG(mp.rating), 1), 0) AS overallRating,
            p.playerImageURL
        FROM player p
        JOIN user u ON p.PlayerID = u.UserID
        LEFT JOIN matchplayerperformance mp ON p.PlayerID = mp.PlayerID
        WHERE p.CoachID = ?
        GROUP BY p.PlayerID, u.firstName, u.lastName, p.primaryPosition, p.playerImageURL
        ORDER BY overallRating DESC
        LIMIT 3
        `,
        [coachId]
    );

    return rows;
}
async function getUnreadMessages(coachId) {
    const [rows] = await db.query(
        `SELECT COUNT(*) AS unreadMessages
         FROM message 
         WHERE ReceiverID = ?
         AND isRead = FALSE`,
        [coachId]
    );

    return rows[0].unreadMessages;
}

async function getLastMatch(coachId) {
    const [rows] = await db.query(
        `SELECT matchDate
         FROM \`match\`
         WHERE CoachID = ?
         ORDER BY matchDate DESC
         LIMIT 1`,
        [coachId]
    );

    return rows.length ? rows[0].matchDate : null;
}


async function getRecentActivity(coachId) {
    try {
        const recentActivity = [];

        const [matches] = await db.execute(
            `
            SELECT
                opponentName,
                teamScore,
                opponentScore,
                createdAt
            FROM \`match\`
            WHERE CoachID = ?
            ORDER BY createdAt DESC
            LIMIT 5
            `,
            [coachId]
        );

        matches.forEach(match => {
            recentActivity.push({
                title: "Match Recorded",
                description: `Played against ${match.opponentName} (${match.teamScore}-${match.opponentScore})`,
                date: match.createdAt
            });
        });

        const [messages] = await db.execute(
            `
            SELECT
                subject,
                createdAt
            FROM message
            WHERE ReceiverID = ?
            ORDER BY createdAt DESC
            LIMIT 5
            `,
            [coachId]
        );

        messages.forEach(message => {
            recentActivity.push({
                title: "Recruiter Message",
                description: message.subject,
                date: message.createdAt
            });
        });

        recentActivity.sort(
            (a, b) => new Date(b.date) - new Date(a.date)
        );

        return recentActivity.slice(0, 10).map(activity => ({
            title: activity.title,
            description: activity.description
        }));

    } catch (err) {
        console.error("Error fetching recent activity:", err);
        throw err;
    }
}


async function getPlayersThisMonth(coachId) {
    const [rows] = await db.query(
        `SELECT COUNT(*) AS playersThisMonth
         FROM player p
         JOIN user u
             ON p.PlayerID = u.UserID
         WHERE p.CoachID = ?
         AND MONTH(u.createdAt) = MONTH(CURRENT_DATE())
         AND YEAR(u.createdAt) = YEAR(CURRENT_DATE())`,
        [coachId]
    );

    return rows[0].playersThisMonth;
}

module.exports = {
    getTeamIdByCoachId,
    getCoachName,
    getRegisteredPlayers,
    getTotalMatches,
    getAverageRating,
    getTopPlayers,
    getUnreadMessages,
    getLastMatch,
    getRecentActivity,
    getPlayersThisMonth
};


