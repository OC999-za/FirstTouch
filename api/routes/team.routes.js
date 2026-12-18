const express = require("express");
const verifyToken = require("../middleware/auth.middleware");

const {
  getTeamInformation,
  updateTeamInformation,
  getTeamRoster,
  getTeamStatistics,
  getAllTeams,
} = require("../controllers/team.controller");

const router = express.Router();
router.get("/all", verifyToken, getAllTeams);
router.get("/", verifyToken, getTeamInformation);

router.put("/", verifyToken, updateTeamInformation);
router.get("/roster", verifyToken, getTeamRoster);
router.get("/statistics", verifyToken, getTeamStatistics);




module.exports = router;

