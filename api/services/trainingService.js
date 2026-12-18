const db = require("../config/db");
const trainingModel = require("../models/trainingModel");
const notificationService = require("./notificationService");

async function getAllDrills() {
  const [rows] = await db.query(
    `SELECT DrillID, drillName, drillCategory, targetSkill, 
            drillDescription, difficultyLevel, targetPosition, 
            duration, equipmentNeeded, coachingTips
     FROM trainingdrill
     ORDER BY drillName`
  );
  return rows;
}

async function getTeamRoster(coachId) {
  const [rows] = await db.query(
    `SELECT 
       p.PlayerID AS id,
       CONCAT(u.firstName, ' ', u.lastName) AS name,
       p.primaryPosition,
       p.jerseyNumber
     FROM player p
     JOIN user u ON p.PlayerID = u.UserID
     JOIN team t ON p.TeamID = t.TeamID
     WHERE t.CoachID = ?
     ORDER BY p.jerseyNumber`,
    [coachId]
  );
  return rows;
}

function getPriorityLevel(score) {
  if (score < 25) return 'Critical';
  if (score < 50) return 'High';
  if (score < 75) return 'Medium';
  return 'Low';
}

const MIN_SCORE_FOR_SUGGESTION = 70;
async function generatePlayerRecommendation(playerId, coachNote = null) {
  // 1. Get latest development score
  const latest = await trainingModel.getLatestDevelopment(playerId);
  if (!latest) {
    throw new Error('No development data found for this player.');
  }

  const categories = [
    { name: 'Technical', value: latest.technicalScore || 0 },
    { name: 'Tactical', value: latest.tacticalScore || 0 },
    { name: 'Physical', value: latest.physicalScore || 0 },
  ];
  if (latest.mentalScore !== null && latest.mentalScore !== undefined) {
    categories.push({ name: 'Mental', value: latest.mentalScore });
  }
  const weakest = categories.reduce((a, b) => a.value < b.value ? a : b);

  if (weakest.value >= MIN_SCORE_FOR_SUGGESTION) {
    throw new Error(`Player's ${weakest.name} score (${weakest.value}) is already above the threshold (${MIN_SCORE_FOR_SUGGESTION}). No recommendation needed.`);
  }

  // 3. Find a matching drill from that category
  const drills = await getAllDrills();
  const matchingDrill = drills.find(d => d.drillCategory === weakest.name);
  if (!matchingDrill) {
    throw new Error(`No drill found for category: ${weakest.name}`);
  }

  const priority = getPriorityLevel(weakest.value);
  // 4. Create recommendation
  const message = coachNote || 
    `Focus on ${weakest.name} development – currently the lowest‑scoring area (${weakest.value}).`;

  const recommendationId = await trainingModel.createPlayerRecommendation({
    playerId,
    drillId: matchingDrill.DrillID,
    recommendation: message,
    priorityLevel: priority,
    focusArea: weakest.name,
  });

  await notificationService.createNotification({
    userId: playerId,
    type: "TRAINING_RECOMMENDATION",
    title: "New training recommendation",
    message: `${matchingDrill.drillName} – ${message}`,
    relatedId: recommendationId,
    playerId,
  });

  return {
    playerId,
    drill: matchingDrill,
    recommendation: message,
    priorityLevel: priority,
    focusArea: weakest.name,
  };
}

// ── NEW: Generate recommendation for a whole team ──
async function generateTeamRecommendation(teamId) {
  // 1. Get all players' latest development scores
  const squad = await trainingModel.getTeamDevelopment(teamId);
  if (!squad.length) {
    throw new Error('No development data found for this team.');
  }

  const averages = {
    Technical: squad.reduce((s, p) => s + (p.technicalScore || 0), 0) / squad.length,
    Tactical: squad.reduce((s, p) => s + (p.tacticalScore || 0), 0) / squad.length,
    Physical: squad.reduce((s, p) => s + (p.physicalScore || 0), 0) / squad.length,
  };
  const mentalValues = squad
    .map((p) => p.mentalScore)
    .filter((v) => v !== null && v !== undefined);
  if (mentalValues.length > 0) {
    averages.Mental = mentalValues.reduce((a, b) => a + b, 0) / mentalValues.length;
  }
  const weakest = Object.entries(averages).sort((a, b) => a[1] - b[1])[0];

  // 3. Find a matching drill
  const drills = await getAllDrills();
  const matchingDrill = drills.find(d => d.drillCategory === weakest[0]);
  if (!matchingDrill) {
    throw new Error(`No drill found for category: ${weakest[0]}`);
  }

  const priority = getPriorityLevel(weakest[1]);
  const message = `Squad‑wide ${weakest[0]} average is the lowest (${weakest[1].toFixed(1)}).`;

  // 4. Fan out into a per-player recommendation, skipping anyone who already
  // has an active recommendation for this focus area
  const activeRecs = await trainingModel.getTeamPlayerRecommendations(teamId);
  const activeSet = new Set(activeRecs.map(r => `${r.PlayerID}:${r.focusArea}`));

  const playersNotified = [];
  for (const player of squad) {
    if (activeSet.has(`${player.PlayerID}:${weakest[0]}`)) continue;

    const recommendationId = await trainingModel.createPlayerRecommendation({
      playerId: player.PlayerID,
      drillId: matchingDrill.DrillID,
      recommendation: message,
      priorityLevel: priority,
      focusArea: weakest[0],
    });

    await notificationService.createNotification({
      userId: player.PlayerID,
      type: "TRAINING_RECOMMENDATION",
      title: "New training recommendation",
      message: `${matchingDrill.drillName} – ${message}`,
      relatedId: recommendationId,
      playerId: player.PlayerID,
    });

    playersNotified.push(player.PlayerID);
  }

  return {
    teamId,
    drill: matchingDrill,
    recommendation: message,
    priorityLevel: priority,
    focusArea: weakest[0],
    playersNotified,
  };
}

// ── Get team development scores ──
async function getTeamDevelopmentScores(teamId) {
  return await trainingModel.getTeamDevelopmentScores(teamId);
}

// ── Get team player recommendations ──
async function getTeamPlayerRecommendations(teamId) {
  return await trainingModel.getTeamPlayerRecommendations(teamId);
}

async function getTeamPlayerRecommendationsWithCooldown(teamId) {
  const [recs, cooldownMap, latestProgressMap] = await Promise.all([
    trainingModel.getTeamPlayerRecommendations(teamId),
    trainingModel.getTeamCooldownMap(teamId),
    trainingModel.getLatestProgressDatePerPlayer(teamId),
  ]);
  return { recommendations: recs, cooldownMap, latestProgressMap };
}

module.exports = {
  getAllDrills,
  getTeamRoster,
  generatePlayerRecommendation,
  generateTeamRecommendation,
  getTeamDevelopmentScores,
  getTeamPlayerRecommendations,
  getTeamPlayerRecommendationsWithCooldown,
};
