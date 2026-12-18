const POSITION_THRESHOLDS = {
  ST: {
    goals: 0.7,
    shotsOnTarget: 1.5,
    passAccuracy: 70,
    dribbles: 3.0,
    interceptions: 0.5,
    tackles: 0.5,
    aerialDuelsWon: 3.0,
    keyPasses: 0.5,
    rating: 7.0,
  },
  LW: {
    goals: 0.5,
    shotsOnTarget: 1.2,
    passAccuracy: 70,
    dribbles: 4.0,
    interceptions: 0.5,
    tackles: 0.5,
    aerialDuelsWon: 1.5,
    keyPasses: 1.5,
    rating: 7.0,
  },
  RW: {
    goals: 0.5,
    shotsOnTarget: 1.2,
    passAccuracy: 70,
    dribbles: 4.0,
    interceptions: 0.5,
    tackles: 0.5,
    aerialDuelsWon: 1.5,
    keyPasses: 1.5,
    rating: 7.0,
  },
  CM: {
    goals: 0.3,
    shotsOnTarget: 0.5,
    passAccuracy: 80,
    dribbles: 2.0,
    interceptions: 2.0,
    tackles: 2.5,
    aerialDuelsWon: 2.0,
    keyPasses: 2.0,
    rating: 7.0,
  },
  CAM: {
    goals: 0.4,
    shotsOnTarget: 0.8,
    passAccuracy: 75,
    dribbles: 3.0,
    interceptions: 1.0,
    tackles: 1.0,
    aerialDuelsWon: 1.0,
    keyPasses: 2.5,
    rating: 7.0,
  },
  CDM: {
    goals: 0.2,
    shotsOnTarget: 0.3,
    passAccuracy: 75,
    dribbles: 1.5,
    interceptions: 3.0,
    tackles: 3.5,
    aerialDuelsWon: 3.0,
    keyPasses: 1.0,
    rating: 7.0,
  },
  CB: {
    goals: 0.2,
    shotsOnTarget: 0.3,
    passAccuracy: 70,
    dribbles: 1.0,
    interceptions: 3.0,
    tackles: 2.5,
    aerialDuelsWon: 4.0,
    keyPasses: 0.3,
    rating: 7.0,
  },
  LB: {
    goals: 0.1,
    shotsOnTarget: 0.2,
    passAccuracy: 70,
    dribbles: 2.0,
    interceptions: 2.0,
    tackles: 2.5,
    aerialDuelsWon: 2.5,
    keyPasses: 1.0,
    rating: 7.0,
  },
  RB: {
    goals: 0.1,
    shotsOnTarget: 0.2,
    passAccuracy: 70,
    dribbles: 2.0,
    interceptions: 2.0,
    tackles: 2.5,
    aerialDuelsWon: 2.5,
    keyPasses: 1.0,
    rating: 7.0,
  },
  GK: {
    saves: 3.0,
    cleanSheets: 0.3,
    passAccuracy: 60,
    claims: 2.0,
    rating: 7.0,
  },
};

function getStrengthThresholds(position) {
  return POSITION_THRESHOLDS[position] || POSITION_THRESHOLDS.CM;
}

function computeStrengths(stats, thresholds) {
  const strengths = [];

  if (thresholds.goals !== undefined) {
    if (stats.goals >= thresholds.goals) strengths.push('Clinical Finishing');
    if (stats.shotsOnTarget >= thresholds.shotsOnTarget) strengths.push('Accurate Shooting');
    if (stats.passAccuracy >= thresholds.passAccuracy) strengths.push('Passing Accuracy');
    if (stats.dribbles >= thresholds.dribbles) strengths.push('Dribbling');
    if (stats.interceptions >= thresholds.interceptions) strengths.push('Reading the Game');
    if (stats.tackles >= thresholds.tackles) strengths.push('Tackling');
    if (stats.aerialDuelsWon >= thresholds.aerialDuelsWon) strengths.push('Aerial Dominance');
    if (stats.keyPasses >= thresholds.keyPasses) strengths.push('Playmaking');
  }

  if (thresholds.saves !== undefined) {
    if (stats.saves >= thresholds.saves) strengths.push('Shot Stopping');
    if (stats.cleanSheets >= thresholds.cleanSheets) strengths.push('Clean Sheet Consistency');
    if (stats.passAccuracy >= thresholds.passAccuracy) strengths.push('Distribution');
    if (stats.claims >= thresholds.claims) strengths.push('Command of Area');
  }

  if (stats.rating >= thresholds.rating) strengths.push('Consistent Performer');

  return strengths;
}

module.exports = {
  getStrengthThresholds,
  computeStrengths,
};
