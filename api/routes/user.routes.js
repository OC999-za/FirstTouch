const express = require("express");
const verifyToken = require("../middleware/auth.middleware");
const authMiddleware = require("../middleware/auth.middleware");
const userController = require("../controllers/user.controller");

const {
  getAllUsers,
  healthCheck,
  getProfile,
  updateProfile,
  changePassword,
  deactivateAccount,
  forgotPassword,
  resetPassword,
  activatePlayer
} = require("../controllers/user.controller");

const router = express.Router();

router.get("/", getAllUsers);
router.get("/health", healthCheck);
router.get("/me", verifyToken, getProfile);
router.put("/me", verifyToken, updateProfile);
router.put("/change-password", verifyToken, changePassword);
router.patch("/deactivate", verifyToken, deactivateAccount);
router.post("/forgot-password", forgotPassword);
router.put("/reset-password/:token", resetPassword);
router.post("/activate", activatePlayer);

router.get("/coaches", authMiddleware, userController.getCoaches);
router.get("/recruiters", authMiddleware, userController.getRecruiters);
router.get("/:id", authMiddleware, userController.getUserById);


module.exports = router;

