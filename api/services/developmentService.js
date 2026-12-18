const developmentModel = require("../models/developmentModel");

async function getDevelopmentScoresForPlayer(playerId) {
    return await developmentModel.getDevelopmentScoresByPlayer(playerId);
}

async function createDevelopmentScore(scoreData) {
    return await developmentModel.createDevelopmentScore(scoreData);
}

module.exports = { getDevelopmentScoresForPlayer, createDevelopmentScore };