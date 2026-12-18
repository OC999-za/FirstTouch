const performanceModel = require("../models/performanceModel");
const playerModel = require("../models/playerModel");
const { calculatePlayerRating } = require("../utils/ratingCalculator");

async function getPerformanceTrend(teamId, months) {
    return await performanceModel.getPerformanceTrend(teamId, months);
}

async function updatePlayerPerformance(matchId, playerId, updates) {
 
  const allowedFields = [
    "minutesPlayed", "goals", "assists", "shots", "shotsOnTarget",
    "passes", "passesCompleted", "dribblesCompleted", "saves",
    "interceptions", "coachComment", "passAccuracy",
    "shotAccuracy", "keyPasses", "crosses", "crossesCompleted",
    "throughBalls", "longBalls", "shotsBlocked", "shotsOffTarget",
    "bigChancesMissed", "goalsFromHeaders", "tackles", "tacklesAttempted",
    "clearances", "blocks", "aerialDuelsWon", "aerialDuelsLost",
    "goalsConceded", "cleanSheets", "penaltiesSaved", "claims",
    "sweeperActions", "passesFromBack", "fouls", "foulsWon",
    "offsides", "yellowCards", "redCards", "ownGoals"
  ];
  const filteredUpdates = {};
  for (const key of allowedFields) {
    if (updates[key] !== undefined) {
      filteredUpdates[key] = updates[key];
    }
  }

  if (Object.keys(filteredUpdates).length === 0) {
    return { affectedRows: 0 };
  }


  if (filteredUpdates.passes !== undefined && filteredUpdates.passesCompleted !== undefined) {
    const passes = filteredUpdates.passes || 0;
    const completed = filteredUpdates.passesCompleted || 0;
    filteredUpdates.passAccuracy = passes > 0 ? Math.round((completed / passes) * 100 * 100) / 100 : 0;
  }
  if (filteredUpdates.shots !== undefined && filteredUpdates.shotsOnTarget !== undefined) {
    const shots = filteredUpdates.shots || 0;
    const onTarget = filteredUpdates.shotsOnTarget || 0;
    filteredUpdates.shotAccuracy = shots > 0 ? Math.round((onTarget / shots) * 100 * 100) / 100 : 0;
  }

  const existing = await performanceModel.getPerformanceByMatchAndPlayer(matchId, playerId);
  if (existing) {
    const mergedStats = { ...existing, ...filteredUpdates };
    const positionsById = await playerModel.getPositionsByPlayerIds([playerId]);
    filteredUpdates.rating = calculatePlayerRating(mergedStats, positionsById[playerId]);
  }

  return await performanceModel.updatePlayerPerformance(matchId, playerId, filteredUpdates);
}

module.exports = { getPerformanceTrend, updatePlayerPerformance };


