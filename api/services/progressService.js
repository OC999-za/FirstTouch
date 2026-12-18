const progressModel = require("../models/progressModel");

async function createCheckpoint(checkpointData) {
    return await progressModel.createCheckpoint(checkpointData);
}

async function getCheckpointsForCoach(coachId) {
    return await progressModel.getCheckpointsByCoach(coachId);
}

async function updateCheckpointStatus(checkpointId, coachId, status) {
    const affected = await progressModel.updateCheckpointStatus(checkpointId, coachId, status);
    if (affected === 0) {
        throw new Error('Checkpoint not found or you do not have permission to update it.');
    }
    return affected;
}

async function deleteCheckpoint(checkpointId, coachId) {
    const affected = await progressModel.deleteCheckpoint(checkpointId, coachId);
    if (affected === 0) {
        throw new Error('Checkpoint not found or you do not have permission to delete it.');
    }
    return affected;
}

async function getCheckpointsForPlayer(playerId) {
    return await progressModel.getCheckpointsByPlayer(playerId);
}

module.exports = { 
    createCheckpoint, 
    getCheckpointsForCoach,
    updateCheckpointStatus,
    deleteCheckpoint,
    getCheckpointsForPlayer 
};
