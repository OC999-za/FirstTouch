const BASE_RATING = 6.0;
const MIN_RATING = 0;
const MAX_RATING = 10;

const POSITION_GROUPS = {
  GK: ["GK", "GOALKEEPER"],
  DEF: ["CB", "LB", "RB", "LWB", "RWB", "SW", "DEFENDER"],
  MID: ["CDM", "CM", "CAM", "LM", "RM", "DM", "AM", "MIDFIELDER"],
  ATT: ["ST", "CF", "LW", "RW", "SS", "FORWARD", "ATTACKER", "STRIKER"],
};

function getPositionGroup(position) {
  const normalised = (position || "").toString().trim().toUpperCase();
  for (const [group, positions] of Object.entries(POSITION_GROUPS)) {
    if (positions.includes(normalised)) return group;
  }
  return "MID";
}

const STAT_WEIGHTS = {
  goals: { GK: 1.2, DEF: 0.9, MID: 0.7, ATT: 0.5 },
  assists: { GK: 1.0, DEF: 0.6, MID: 0.5, ATT: 0.4 },
  keyPasses: { DEF: 0.1, MID: 0.25, ATT: 0.15 },
  throughBalls: { DEF: 0.05, MID: 0.15, ATT: 0.1 },
  dribblesCompleted: { DEF: 0.05, MID: 0.1, ATT: 0.15 },
  crossesCompleted: { DEF: 0.05, MID: 0.1, ATT: 0.1 },
  shotsOnTarget: { DEF: 0.05, MID: 0.08, ATT: 0.1 },
  bigChancesMissed: { DEF: -0.05, MID: -0.1, ATT: -0.2 },

  tackles: { GK: 0, DEF: 0.15, MID: 0.12, ATT: 0.05 },
  interceptions: { GK: 0, DEF: 0.12, MID: 0.1, ATT: 0.03 },
  clearances: { GK: 0, DEF: 0.08, MID: 0.03, ATT: 0 },
  blocks: { GK: 0, DEF: 0.1, MID: 0.05, ATT: 0.02 },
  aerialDuelsWon: { GK: 0, DEF: 0.08, MID: 0.05, ATT: 0.05 },
  aerialDuelsLost: { GK: 0, DEF: -0.03, MID: -0.02, ATT: -0.02 },

  saves: { GK: 0.15 },
  penaltiesSaved: { GK: 1.2 },
  claims: { GK: 0.08 },
  sweeperActions: { GK: 0.1 },
  passesFromBack: { GK: 0.02 },

  foulsWon: { GK: 0.03, DEF: 0.03, MID: 0.03, ATT: 0.03 },
  fouls: { GK: -0.08, DEF: -0.08, MID: -0.08, ATT: -0.08 },
  offsides: { MID: -0.05, ATT: -0.05 },
  yellowCards: { GK: -0.4, DEF: -0.4, MID: -0.4, ATT: -0.4 },
  redCards: { GK: -2.0, DEF: -2.0, MID: -2.0, ATT: -2.0 },
  ownGoals: { GK: -1.5, DEF: -1.5, MID: -1.5, ATT: -1.5 },
};

const CLEAN_SHEET_BONUS = { GK: 0.8, DEF: 0.5 };
const GOAL_CONCEDED_PENALTY = { GK: 0.3, DEF: 0.15 };

function accuracyContribution(accuracyPct, attempts, minAttempts, baseline, weight, cap) {
  if (!attempts || attempts < minAttempts) return 0;
  const delta = (accuracyPct - baseline) * weight;
  return Math.max(-cap, Math.min(cap, delta));
}

function calculatePlayerRating(stats = {}, position) {
  const minutesPlayed = Number(stats.minutesPlayed) || 0;

  if (minutesPlayed <= 0) return 0;

  const group = getPositionGroup(position);
  let rating = BASE_RATING;

  for (const [stat, weightsByGroup] of Object.entries(STAT_WEIGHTS)) {
    const weight = weightsByGroup[group];
    if (!weight) continue;
    const value = Number(stats[stat]) || 0;
    rating += value * weight;
  }

  if (CLEAN_SHEET_BONUS[group] && Number(stats.cleanSheets) > 0) {
    rating += CLEAN_SHEET_BONUS[group];
  }
  if (GOAL_CONCEDED_PENALTY[group]) {
    rating -= (Number(stats.goalsConceded) || 0) * GOAL_CONCEDED_PENALTY[group];
  }

  const passes = Number(stats.passes) || 0;
  const passAccuracy = Number(stats.passAccuracy) || 0;
  const passWeight = { GK: 0.01, DEF: 0.02, MID: 0.03, ATT: 0.015 }[group] || 0;
  rating += accuracyContribution(passAccuracy, passes, 5, 75, passWeight, 1.0);

  const shots = Number(stats.shots) || 0;
  const shotAccuracy = Number(stats.shotAccuracy) || 0;
  const shotWeight = { MID: 0.02, ATT: 0.02 }[group] || 0;
  rating += accuracyContribution(shotAccuracy, shots, 1, 40, shotWeight, 0.5);

  return Math.max(MIN_RATING, Math.min(MAX_RATING, Math.round(rating * 10) / 10));
}

module.exports = { calculatePlayerRating, getPositionGroup };
