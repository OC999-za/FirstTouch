const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");
const recruiterController = require("../controllers/recruiter.controller");
const shortlistController = require("../controllers/shortlist.controller");

router.get("/profile", authMiddleware, recruiterController.getProfile);

router.put("/profile", authMiddleware, recruiterController.updateProfile);

router.get("/shortlist", authMiddleware, shortlistController.getShortlist);
router.post("/shortlist", authMiddleware, shortlistController.addToShortlist);
router.delete("/shortlist/:playerId", authMiddleware, shortlistController.removeFromShortlist);
router.get("/shortlist/:playerId", authMiddleware, shortlistController.checkShortlist);
//Mangethe
router.get("/reports",authMiddleware,recruiterController.getReportMetrics);
router.get("/reports/shortlisted-by-position", authMiddleware, recruiterController.getShortlistedByPosition);
router.get("/reports/talent-discovery", authMiddleware, recruiterController.getTalentDiscovery);
router.get("/export/shortlisted-by-position", authMiddleware, recruiterController.exportShortlistedByPosition);
router.get("/export/talent-discovery", authMiddleware, recruiterController.exportTalentDiscovery);
router.get("/export/full-report", authMiddleware, recruiterController.exportRecruiterFullReport);
module.exports = router;

