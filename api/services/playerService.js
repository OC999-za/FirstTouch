const player = require("../models/playerModel");
const db = require("../config/db");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { sendTemporaryPasswordEmail  } = require("../utils/email");
async function getTopPlayers(limit, teamId) {
    return await player.getTopPlayers(limit, teamId);
}

async function searchPlayers(filters, limit, offset) {
    return await player.searchPlayers(filters, limit, offset);
}

async function getAvailablePlayers(filters, limit, offset) {
    return await player.getAvailablePlayers(filters, limit, offset);
}


async function countSearchPlayers(filters) {
    return await player.countSearchPlayers(filters);
}

async function registerPlayer(player, coachId, image, popiaComplianceForm) {

    const {
        firstName,
        lastName,
        dateOfBirth,
        email,
        phoneNumber,
        guardianContactNumber,
        guardianEmail,
        primaryPosition,
        jerseyNumber,
        heightinCM,
        WeightinKg,
        preferredFoot,
        weakfootRating,
        playStyle
    } = player;

    // Check if email already exists
    const [existing] = await db.execute(
        "SELECT UserID FROM user WHERE email = ?",
        [email]
    );

    if (existing.length > 0) {
        throw new Error("Email already exists.");
    }

    // Get the coach's team
    const [teamRows] = await db.execute(
        "SELECT TeamID FROM team WHERE CoachID = ?",
        [coachId]
    );

    if (teamRows.length === 0) {
        throw new Error("Coach has no assigned team.");
    }

    const teamId = teamRows[0].TeamID;

    const playerImageURL = image
    ? `uploads/players/${image.filename}`
    : null;

    const popiaComplianceFormURL = popiaComplianceForm
    ? `uploads/players/${popiaComplianceForm.filename}`
    : null;

    // Generate temporary password
    const randomPassword = crypto.randomBytes(6).toString("base64").replace(/[^a-zA-Z0-9]/g, "");
    const passwordHash =  await bcrypt.hash(randomPassword, 10);

    // Insert INTO user table
    const [userResult] = await db.execute(
        `INSERT INTO user 
        (
            role,
            firstName,
            lastName,
            email,
            passwordHash,
            phoneNumber,
            isVerified,
            isActive,
            registrationStatus
        )
        VALUES
        (
            'Player',
            ?, ?, ?, ?, ?,
            TRUE,
            TRUE,
            'Pending'
        )`,
        [
            firstName,
            lastName,
            email,
            passwordHash,
            phoneNumber
        ]
    );

    const playerId = userResult.insertId;

    // Insert INTO player table
    await db.execute(
        `INSERT INTO player 
        (
            PlayerID,
            CoachID,
            TeamID,
            playerImageURL,
            popiaComplianceFormURL,
            dateOfBirth,
            guardianContactNumber,
            guardianEmail,
            primaryPosition,
            jerseyNumber,
            heightinCM,
            WeightinKg,
            preferredFoot,
            weakfootRating,
            playStyle
        )
        VALUES
        (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )`,
        [
            playerId,
            coachId,
            teamId,
            playerImageURL,
            popiaComplianceFormURL,
            dateOfBirth,
            guardianContactNumber,
            guardianEmail,
            primaryPosition,
            jerseyNumber,
            heightinCM,
            WeightinKg,
            preferredFoot,
            weakfootRating,
            playStyle
        ]
    );

        sendTemporaryPasswordEmail(
            email,
            randomPassword
        ).catch((err) => {
            console.error("Failed to send temporary password email:", err);
        });

    return {
        success: true,
        message: "Player registered successfully.  Temporary password sent."
    };
}


async function getPlayerProfile(playerId) {
    return await player.getPlayerProfile(playerId);
}


async function getSquad(teamId) {
    return await player.getSquad(teamId);
}


async function getDashboard(playerId) {

  // Player name
  const [player] = await db.query(
    `
    SELECT firstName
    FROM user 
    WHERE UserID = ?
    `,
    [playerId]
  );

  // Overall Rating – calculated live from match performances
  const [rating] = await db.query(
    `
    SELECT COALESCE(ROUND(AVG(rating), 1), 0) AS overallRating
    FROM matchplayerperformance
    WHERE PlayerID = ?
    `,
    [playerId]
  );

  // Matches Played
  const [matches] = await db.query(
    `
    SELECT COUNT(*) AS totalMatches
    FROM matchplayerperformance
    WHERE PlayerID = ?
    `,
    [playerId]
  );

  // Goals
  const [goals] = await db.query(
    `
    SELECT COALESCE(SUM(goals), 0) AS totalGoals
    FROM matchplayerperformance
    WHERE PlayerID = ?
    `,
    [playerId]
  );

  // Training Progress
  const [training] = await db.query(
    `
    SELECT
      COUNT(*) AS totalSessions,
      SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completedSessions
    FROM playertrainingsession
    WHERE PlayerID = ?
    `,
    [playerId]
  );

  const totalSessions = Number(training[0]?.totalSessions || 0);
  const completedSessions = Number(training[0]?.completedSessions || 0);

  const trainingProgress =
    totalSessions === 0
      ? 0
      : Math.round((completedSessions / totalSessions) * 100);

  return {
    playerName: player[0]?.firstName,
    overallRating: rating[0]?.overallRating || 0,
    matchesPlayed: matches[0].totalMatches,
    goals: goals[0].totalGoals,
    trainingProgress
  };
}

const getPlayerByUserId = async (userId) => {
    const [rows] = await db.query(`
        SELECT PlayerID
        FROM Player
        WHERE PlayerID = ?`, 
        [userId]
    );

    return rows.length ? rows[0] : null;
};


async function getPerformanceConsistency(playerId) {
    return await player.getPerformanceConsistency(playerId);
}

async function getPlayerAverageRating(playerId) {
    const [rows] = await db.query(
        `SELECT ROUND(AVG(rating), 1) AS avgRating
         FROM matchplayerperformance
         WHERE PlayerID = ?`,
        [playerId]
    );
    return rows[0]?.avgRating ?? 0;
}


module.exports = { getSquad, getTopPlayers, searchPlayers, getAvailablePlayers, countSearchPlayers,registerPlayer, getPlayerProfile, getDashboard , getPerformanceConsistency, getPlayerAverageRating};





