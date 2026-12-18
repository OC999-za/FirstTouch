const express = require("express");
const router = express.Router();
const adminController = require("../controllers/admin.controller");
const verifyToken = require("../middleware/auth.middleware");
const authorizeRole = require("../middleware/authorize.middleware");

//get pending users
router.get("/registrations",verifyToken,authorizeRole("Admin"),adminController.getPendingRegistrations);
router.get("/registrations/:id", adminController.getRegistrationById);

/*
/approve registration
/id wildcard to avoid sending the ID in the request body 
/PUT for updating the status
*/
router.put("/registrations/:id/approve",verifyToken,authorizeRole("Admin"),adminController.approveRegistration);


/*
/reject registration
/id wildcard to avoid sending the ID in the request body 
/PUT for updating the status
*/
router.put("/registrations/:id/reject",verifyToken,authorizeRole("Admin"),adminController.rejectRegistration);

/*
/report generation
/get all reports
*/
router.get("/reports",verifyToken,authorizeRole("Admin"),adminController.getReportMetrics);

/*
/report platform
/get all platform activity
*/
router.get("/reports/platformActivity", verifyToken, adminController.getPlatformActivity);
router.get("/reports/transferActivity", verifyToken, adminController.getTransferActivity);
router.get("/export/platform-activity", verifyToken, adminController.exportPlatformActivity);
router.get("/export/transfer-activity", verifyToken, adminController.exportTransferActivity);
router.get("/export/full-report", verifyToken, adminController.exportFullReport);
router.patch("/registrations/:id/approve", adminController.approveRegistration);
router.patch("/registrations/:id/reject", adminController.rejectRegistration);
//Manage accounts
router.get("/users", verifyToken, authorizeRole("Admin"), adminController.getAllUsers);
router.patch("/users/:id/status", verifyToken, authorizeRole("Admin"), adminController.toggleUserStatus);
router.patch("/users/:id/role", verifyToken, authorizeRole("Admin"), adminController.updateUserRole);
router.get("/activity-log", verifyToken, authorizeRole("Admin"), adminController.getActivityLog);
//router.delete("/users/:id", verifyToken, authorizeRole("Admin"), adminController.deleteUser);
router.delete("/players/:id/transfer-history", verifyToken, authorizeRole("Admin"), adminController.clearPlayerTransferHistory);
module.exports = router;

