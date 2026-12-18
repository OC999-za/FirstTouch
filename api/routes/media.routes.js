const express = require("express");//import express
const router = express.Router();
//import multer
const upload = require("../middleware/upload.middleware");
//import controller
const mediaController = require("../controllers/media.controller");
//verify token
const verifyToken = require("../middleware/auth.middleware");
// Upload video
router.post( "/upload/highlight/:playerId",verifyToken,upload.single("media"), mediaController.uploadHighlight);
//upload match
router.post("/upload/match",verifyToken,upload.single("media"),mediaController.uploadMatch);
//Coach upload history
router.get("/coach",verifyToken,mediaController.getCoachMedia);
router.get("/match/:matchId", verifyToken, mediaController.getMatchMedia);
router.put("/:mediaId", verifyToken, mediaController.updateMedia);

//Player routes
router.get("/player/:playerId",verifyToken,mediaController.getPlayerMedia);

//Admin routes
router.get("/pending",verifyToken,mediaController.getPendingMedia);
router.put("/approve/:mediaId",verifyToken,mediaController.approveMedia);
router.put("/reject/:mediaId",verifyToken,mediaController.rejectMedia);
router.delete("/:mediaId",verifyToken,mediaController.deleteMedia);

module.exports = router;

