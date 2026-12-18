const taskModel = require("../models/taskModel");

async function createTask(data) {
  try {
    const { userId, type, entityType, entityId, title, description, relatedId, playerId } = data;

    if (!userId || !type || !entityType || !entityId || !title) {
      console.error("Missing required task fields:", { userId, type, entityType, entityId, title });
      return null;
    }

    const existingId = await taskModel.findPendingTask(userId, type, entityType, entityId);
    if (existingId) {
      console.log(`Pending task already exists (TaskID ${existingId}) for ${entityType}:${entityId}/${type}, skipping duplicate create.`);
      return existingId;
    }

    const taskId = await taskModel.createTask(
      userId,
      type,
      entityType,
      entityId,
      title,
      description || null,
      relatedId || null,
      playerId || null
    );
    console.log(`Task created with ID: ${taskId} for user ${userId} (${type} / ${entityType}:${entityId})`);
    return taskId;
  } catch (error) {
    console.error("Failed to create task:", error);
    return null;
  }
}

async function getPendingTasks(userId, limit = 10, offset = 0) {
  try {
    return await taskModel.getPendingTasksForUser(userId, limit, offset);
  } catch (error) {
    console.error("Failed to get pending tasks:", error);
    return [];
  }
}

async function getPendingCount(userId) {
  try {
    return await taskModel.getPendingTaskCount(userId);
  } catch (error) {
    console.error("Failed to get pending task count:", error);
    return 0;
  }
}

async function completeTaskByEntity(entityType, entityId, type) {
  try {
    return await taskModel.completeTasksByEntity(entityType, entityId, type);
  } catch (error) {
    console.error("Failed to auto-complete task:", error);
    return 0;
  }
}

async function cancelTasksByEntity(entityType, entityId) {
  try {
    return await taskModel.cancelTasksByEntity(entityType, entityId);
  } catch (error) {
    console.error("Failed to cancel tasks:", error);
    return 0;
  }
}

module.exports = {
  TASK_TYPES: taskModel.TASK_TYPES,
  ENTITY_TYPES: taskModel.ENTITY_TYPES,
  createTask,
  getPendingTasks,
  getPendingCount,
  completeTaskByEntity,
  cancelTasksByEntity,
};
