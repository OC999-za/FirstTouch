// services/drillService.js
const drillModel = require("../models/drillModel");

async function getDrillsForCoach(coachId) {
    return await drillModel.getDrillsByCoach(coachId);
}

async function createDrill(coachId, drillData) {
    // Ensure coach exists (optional – if you keep FK to coach)
    await drillModel.ensureCoachExists(coachId);
    return await drillModel.createDrill(coachId, drillData);
}

async function updateDrill(drillId, coachId, drillData) {
    const affected = await drillModel.updateDrill(drillId, coachId, drillData);
    if (affected === 0) {
        throw new Error("Drill not found or you don't have permission to edit it.");
    }
    return affected;
}

async function deleteDrill(drillId, coachId) {
    const affected = await drillModel.deleteDrill(drillId, coachId);
    if (affected === 0) {
        throw new Error("Drill not found or you don't have permission to delete it.");
    }
    return affected;
}

module.exports = { getDrillsForCoach, createDrill, updateDrill, deleteDrill };