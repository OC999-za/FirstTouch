const matchModel = require("../models/matchModel");
const coachService = require("./coachService");
const shortlistModel = require("../models/shortlistModel");
const notificationService = require("../services/notificationService");
const playerModel = require("../models/playerModel");
const { calculatePlayerRating } = require("../utils/ratingCalculator");

async function getMatchesWithPerformances(teamId, limit, offset, isAdmin = false) {
    // Only require teamId for non-admin users
    if (!isAdmin && !teamId) {
        throw new Error("Team ID required for non-admin users.");
    }
    return await matchModel.getMatchesWithPerformances(teamId, limit, offset, isAdmin);
}


async function getMatchesByTeam(teamId, limit) {
    return await matchModel.getMatchesByTeam(teamId, limit);
}

async function createMatch(matchData, performances, coachId) {
    // 1. Get the coach's team ID
    const teamId = await coachService.getTeamIdByCoachId(coachId);
    if (!teamId) {
        throw new Error("Coach does not have an assigned team");
    }

    // 2. Determine result type
    let resultType = 'DRAW';
    if (matchData.teamScore > matchData.opponentScore) resultType = 'WIN';
    else if (matchData.teamScore < matchData.opponentScore) resultType = 'LOSS';

    // 3. Insert the match
    const matchId = await matchModel.createMatch({
        coachId,
        teamId,
        opponentName: matchData.opponent,
        matchDate: matchData.date,
        venue: matchData.venue || 'Home',
        competition: matchData.competition || 'Friendly',
        opponentScore: matchData.opponentScore,
        teamScore: matchData.teamScore,
        resultType,
        notes: matchData.notes || '',  
    });

    // 4. Insert each player's performance
    const positionsById = await playerModel.getPositionsByPlayerIds(
        performances.map((perf) => perf.playerId)
    );

    for (const perf of performances) {
        const stats = {
            minutesPlayed: perf.minutes || 0,
            goals: perf.goals || 0,
            assists: perf.assists || 0,
            coachComment: perf.coachComment || '',

            passes: perf.passes || 0,
            passesCompleted: perf.passesCompleted || 0,
            passAccuracy: perf.passAccuracy || 0,
            shotAccuracy: perf.shotAccuracy || 0,
            keyPasses: perf.keyPasses || 0,
            crosses: perf.crosses || 0,
            crossesCompleted: perf.crossesCompleted || 0,
            throughBalls: perf.throughBalls || 0,
            longBalls: perf.longBalls || 0,
            shots: perf.shots || 0,
            shotsOnTarget: perf.shotsOnTarget || 0,
            shotsBlocked: perf.shotsBlocked || 0,
            shotsOffTarget: perf.shotsOffTarget || 0,
            bigChancesMissed: perf.bigChancesMissed || 0,
            goalsFromHeaders: perf.goalsFromHeaders || 0,
            dribblesCompleted: perf.dribblesCompleted || 0,
            tackles: perf.tackles || 0,
            tacklesAttempted: perf.tacklesAttempted || 0,
            interceptions: perf.interceptions || 0,
            clearances: perf.clearances || 0,
            blocks: perf.blocks || 0,
            aerialDuelsWon: perf.aerialDuelsWon || 0,
            aerialDuelsLost: perf.aerialDuelsLost || 0,
            saves: perf.saves || 0,
            goalsConceded: perf.goalsConceded || 0,
            cleanSheets: perf.cleanSheets || 0,
            penaltiesSaved: perf.penaltiesSaved || 0,
            claims: perf.claims || 0,
            sweeperActions: perf.sweeperActions || 0,
            passesFromBack: perf.passesFromBack || 0,
            fouls: perf.fouls || 0,
            foulsWon: perf.foulsWon || 0,
            offsides: perf.offsides || 0,
            yellowCards: perf.yellowCards || 0,
            redCards: perf.redCards || 0,
            ownGoals: perf.ownGoals || 0,
        };

        const position = positionsById[perf.playerId];
        stats.rating = calculatePlayerRating(stats, position);

        await matchModel.addPlayerPerformance(matchId, perf.playerId, stats);
    }

    
    for (const perf of performances) {
       
        const recruiters = await shortlistModel.getRecruitersByPlayer(perf.playerId);
        for (const recruiter of recruiters) {
            await notificationService.createNotification(
                recruiter.RecruiterID,
                perf.playerId,
                "MATCH_PLAYED",
                `${perf.firstName} ${perf.lastName} played in a match against ${matchData.opponent} on ${new Date(matchData.date).toLocaleDateString()}.`,
                matchId
            );
        }
    }

    return matchId;
}

async function getMatchesForPlayer(playerId) {
    if (!playerId) {
        throw new Error("Player ID is required");
    }
    return await matchModel.getMatchesByPlayer(playerId);
}

async function getTeamPerformance(teamId) {
    return await matchModel.getTeamPerformance(teamId);
}

async function getMatchTrend(teamId) {
    const rows = await matchModel.getMatchTrend(teamId);
    // Transform to frontend-friendly format (optional, but we can keep it here)
    return rows.map(row => ({
        date: row.matchDate,
        result: row.resultType.toLowerCase(),
        goalsScored: row.teamScore,
        goalsConceded: row.opponentScore,
    }));
}

async function approveMatch(matchId) {
    return await matchModel.approveMatch(matchId);
}

async function rejectMatch(matchId, reason) {
    return await matchModel.rejectMatch(matchId, reason);
}

async function getMatchNote(matchId, playerId, userId) {
    return await matchModel.getMatchNote(matchId, playerId, userId);
}

async function saveMatchNote(matchId, playerId, userId, note) {
    return await matchModel.saveMatchNote(matchId, playerId, userId, note);
}

module.exports = {
    getMatchNote,
    saveMatchNote,
    getMatchTrend,
    getTeamPerformance, 
    getMatchesByTeam, 
    createMatch,
    getMatchesWithPerformances, 
    getMatchesForPlayer,
    approveMatch,
    rejectMatch
 };


