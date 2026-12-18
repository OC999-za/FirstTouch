// backend/routes/health.routes.js
const express = require("express");
const router = express.Router();
const healthController = require("../controllers/health.controller");

//System health check
router.get("/", healthController.getHealthStatus);

module.exports = router;