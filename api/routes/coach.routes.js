const express = require("express");
const router = express.Router();

const coachController = require("../controllers/coach.controller");
const authMiddleware = require("../middleware/auth.middleware");

router.get("/dashboard", authMiddleware, coachController.getDashboard);

module.exports = router;

