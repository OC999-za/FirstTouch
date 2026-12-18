const adminModel = require("../models/adminModel");

//get all pending registrations
async function getPendingRegistrations()
{
    // Ask the model for the data
    const registrations = await adminModel.getPendingRegistrations();
    return registrations;
}

//registration approval
async function approveRegistration(userId) 
{
    //check if the user user exists
    const user = await adminModel.getRegistrationById(userId);

    // User doesn't exist
    if (!user) {
        throw {
            //HTTP response if user does not exist
            statusCode: 404,
            message: "Registration not found."
        };
    }

    // Already approved users
    if (user.registrationStatus !== "Pending") {
        throw {
            //HTTP response if user is already approved
            statusCode: 409,
            message: `Registration is already ${user.registrationStatus}.`
        };
    }

    //updating the database
    await adminModel.updateRegistrationStatus(userId, "Approved");

    return {
        //HTTP response if successfully approved
        statusCode: 200,
        message: "Registration approved successfully."
    };
}

//reject registration 
async function rejectRegistration(userId) {

    // check if user exists
    const user = await adminModel.getRegistrationById(userId);

    if (!user) {
        throw {
            //HTTP response if user does not exist
            statusCode: 404,
            message: "Registration not found."
        };
    }

    // ensuring only pending registrations can be rejected
    if (user.registrationStatus !== "Pending") {
        throw {
            //HTTP response if user is already approved
            statusCode: 409,
            message: `Registration has already been ${user.registrationStatus.toLowerCase()}.`
        };
    }

    // Update status
    await adminModel.updateRegistrationStatus(userId, "Rejected");

    //success
    return {
        statusCode:200,
        message: "Registration rejected successfully."
    };

}

async function getReportMetrics() {

    const metrics = await adminModel.getReportMetrics();
    //variable to store growth percentage
    let growth = 0;
    //growth percentage calculation
    if (metrics.previousMonthUsers > 0) {

        growth =((metrics.currentMonthUsers - metrics.previousMonthUsers)/metrics.previousMonthUsers) * 100;

    }

    return {
        //retrieve all reports data
        pendingRegistrations: metrics.pendingRegistrations,
        activeAccounts:metrics.activeAccounts,
        suspendedAccounts:metrics.suspendedAccounts,
        shortlistedPlayersToday:metrics.shortlistedPlayersToday,
        monthlyGrowth: Number(growth.toFixed(1)),//format to a single decimal string
        currentMonthUsers: metrics.currentMonthUsers,
        previousMonthUsers: metrics.previousMonthUsers,
        usersByRole: metrics.usersByRole,
        monthlyRegistrations: metrics.monthlyRegistrations,
        registrationStatus: metrics.registrationStatus

    };

}

async function getRegistrationById(userId) {
    return await adminModel.getRegistrationById(userId);
}

async function getPlatformActivity() {
    return await adminModel.getPlatformActivity();
}

async function getTransferActivity() {
    const result = await adminModel.getTransferActivity();
    console.log("Transfer activity result:", result);
    return result;
}

async function getAllUsers() {
    return await adminModel.getAllUsers();
}

async function updateUserStatus(userId, isActive) {
    return await adminModel.updateUserStatus(userId, isActive);
}

async function updateUserRole(userId, role) {
    return await adminModel.updateUserRole(userId, role);
}
/*
async function deleteUser(userId) {
    return await adminModel.deleteUser(userId);
}
*/
async function getActivityLog(filters, limit, offset) {
    return await adminModel.getActivityLog(filters, limit, offset);
}
async function clearPlayerTransferHistory(playerId) {
    return await adminModel.clearPlayerTransferHistory(playerId);
}
//export all the functions
module.exports = { getActivityLog,updateUserRole,updateUserStatus,getAllUsers,getPendingRegistrations, approveRegistration,rejectRegistration, getReportMetrics, getRegistrationById, approveRegistration, rejectRegistration,getPlatformActivity,getTransferActivity, clearPlayerTransferHistory };


