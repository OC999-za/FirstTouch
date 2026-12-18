const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");
const taskController = require("../controllers/task.controller");

router.use(authMiddleware);

router.get("/", taskController.getTasks);
router.get("/count", taskController.getTaskCount);

module.exports = router;
