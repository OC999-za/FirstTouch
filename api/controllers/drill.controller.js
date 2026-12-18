
const drillService = require("../services/drillService");

async function getDrills(req, res) {
    try {
        const coachId = req.user.userId;
        console.log(" Fetching drills for coach:", coachId);
        const drills = await drillService.getDrillsForCoach(coachId);
        res.json({ success: true, data: drills });
    } catch (error) {
        console.error("Get drills error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
}

async function createDrill(req, res) {
    try {
        const coachId = req.user.userId;
     
        if (req.user.role !== 'Coach') {
            return res.status(403).json({ success: false, message: 'Only coaches can manage drills' });
        }

        const drillData = req.body;
        const drillId = await drillService.createDrill(coachId, drillData);
        res.status(201).json({ success: true, drillId });
    } catch (error) {
        console.error("Create drill error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
}

async function updateDrill(req, res) {
    try {
        const coachId = req.user.userId;
        const drillId = req.params.id;
        const drillData = req.body;
        await drillService.updateDrill(drillId, coachId, drillData);
        res.json({ success: true });
    } catch (error) {
        console.error("Update drill error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
}

async function deleteDrill(req, res) {
    try {
        const coachId = req.user.userId;
        const drillId = req.params.id;
        await drillService.deleteDrill(drillId, coachId);
        res.json({ success: true });
    } catch (error) {
        console.error("Delete drill error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
}

module.exports = { getDrills, createDrill, updateDrill, deleteDrill };