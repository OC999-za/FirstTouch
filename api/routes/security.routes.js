const express = require("express");
const verifyToken = require("../middleware/auth.middleware");
const verifyAdmin = require("../middleware/admin.middleware");

const {
    getPendingRegistrations,
    approveRegistration,
    rejectRegistration,
    getRegistrationStatus
} = require("../controllers/security.controller");

const router = express.Router();

router.get("/pending-registrations", verifyToken, verifyAdmin, getPendingRegistrations);
router.patch("/approve/:id", verifyToken, verifyAdmin, approveRegistration);
router.patch("/reject/:id", verifyToken, verifyAdmin, rejectRegistration);
router.get( "/registration-status", verifyToken, getRegistrationStatus);

module.exports = router;


