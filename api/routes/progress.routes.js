const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");
const progressController = require("../controllers/progress.controller");

router.post("/checkpoints", authMiddleware, progressController.createCheckpoint);
router.get("/checkpoints", authMiddleware, progressController.getCheckpoints);
router.put("/checkpoints/:id/status", authMiddleware, progressController.updateCheckpointStatus);
router.delete("/checkpoints/:id", authMiddleware, progressController.deleteCheckpoint);
router.get("/player/checkpoints", authMiddleware, progressController.getPlayerCheckpoints);

module.exports = router;