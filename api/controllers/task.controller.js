const taskService = require("../services/taskService");

async function getTasks(req, res) {
  try {
    const userId = req.user.userId;
    const limit = parseInt(req.query.limit, 10) || 10;
    const offset = parseInt(req.query.offset, 10) || 0;

    const tasks = await taskService.getPendingTasks(userId, limit, offset);
    const count = await taskService.getPendingCount(userId);

    res.status(200).json({
      success: true,
      tasks,
      count,
      pagination: { limit, offset, total: tasks.length },
    });
  } catch (error) {
    console.error("Get tasks error:", error);
    res.status(500).json({ success: false, message: error.message || "Internal server error" });
  }
}

async function getTaskCount(req, res) {
  try {
    const userId = req.user.userId;
    const count = await taskService.getPendingCount(userId);
    res.status(200).json({ success: true, count });
  } catch (error) {
    console.error("Get task count error:", error);
    res.status(500).json({ success: false, message: error.message || "Internal server error" });
  }
}

module.exports = { getTasks, getTaskCount };
