function num(value) {
  return Number(value) || 0;
}

const MIN_RATE_SAMPLE = 8;

function rateScore(ratePercent, attempts, coefficient, baseline) {
  const raw = Math.min(Math.max(num(ratePercent) * coefficient + baseline, 0), 99);
  const confidence = Math.min(1, num(attempts) / MIN_RATE_SAMPLE);
  return baseline + confidence * (raw - baseline);
}

function computeDevelopmentScores(stats) {
  const technicalScore = Math.round(
    (Math.min(num(stats.passAccuracy), 99) +
      Math.min(num(stats.dribbles) * 5 + 50, 99) +
      rateScore(stats.conversionRate, stats.totalShots, 0.59, 40)) /
      3
  );

  const tacticalScore = Math.round(
    (Math.min(num(stats.interceptions) * 5 + 50, 99) +
      Math.min(num(stats.keyPasses) * 8 + 50, 99) +
      Math.max(
        0,
        Math.min(
          99,
          95 - num(stats.fouls) * 5 - num(stats.yellowCards) * 10 - num(stats.redCards) * 30
        )
      )) /
      3
  );

  const physicalScore = Math.round(
    (Math.min(num(stats.aerialDuelsWon) * 5 + 50, 99) +
      Math.min(num(stats.tackles) * 4 + 50, 99) +
      Math.min(num(stats.foulsWon) * 8 + 50, 99)) /
      3
  );

  return {
    technicalScore: Math.min(Math.max(technicalScore, 0), 99),
    tacticalScore: Math.min(Math.max(tacticalScore, 0), 99),
    physicalScore: Math.min(Math.max(physicalScore, 0), 99),
  };
}

const RECENT_MATCHES_WINDOW = 10;

const DEVELOPMENT_STATS_SELECT = `
  ROUND(AVG(mp.passAccuracy), 1) AS passAccuracy,
  ROUND(AVG(mp.dribblesCompleted), 1) AS dribbles,
  ROUND(AVG(mp.interceptions), 1) AS interceptions,
  ROUND(AVG(mp.keyPasses), 1) AS keyPasses,
  ROUND(AVG(mp.fouls), 1) AS fouls,
  ROUND(AVG(mp.yellowCards), 1) AS yellowCards,
  ROUND(AVG(mp.redCards), 1) AS redCards,
  ROUND(AVG(mp.aerialDuelsWon), 1) AS aerialDuelsWon,
  ROUND(AVG(mp.tackles), 1) AS tackles,
  ROUND(AVG(mp.foulsWon), 1) AS foulsWon,
  ROUND(SUM(mp.goals) / NULLIF(SUM(mp.shots), 0) * 100, 1) AS conversionRate,
  SUM(mp.shots) AS totalShots
`;

module.exports = {
  computeDevelopmentScores,
  DEVELOPMENT_STATS_SELECT,
  RECENT_MATCHES_WINDOW,
  MIN_RATE_SAMPLE,
  rateScore,
  num,
};
