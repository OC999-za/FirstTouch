const adminService = require("../services/adminService");
const { exportCSV } = require("../utils/csvExport");


//we use async beacuse db query is asynchronous
async function getPendingRegistrations(req, res) 
{
    try {
        const registrations = await adminService.getPendingRegistrations();
        //HTTP response if it is successful
        return res.status(200).json(registrations);

    } catch (error) {
        console.error(error);
        //HTTP response if there is an internal server error
        return res.status(500).json({
            message: "Internal Server Error"
        });

    }

}

//Approve registrations function
async function approveRegistration(req, res) 
{
    try {
        console.log("Approve ID:", req.params.id);

        // Get the UserID from the URL then convert it to an integer
        const userId = parseInt(req.params.id);

        //validate if id is a number
        if (isNaN(userId)) {
            //HTTP response if resource does not exist
            return res.status(400).json({
                message: "Invalid User ID."
            });
        }

        // Ask the service to approve the registration
        const result = await adminService.approveRegistration(userId);
         //HTTP response if it is successful
        return res.status(200).json({
            message: result.message
        });

    } catch (error) {

        console.error(error);
        //HTTP response if there is an internal server error
        return res.status(500).json({
           message: "Internal Server Error"
            
        });
    
    }

}

//reject registration function
async function rejectRegistration(req, res) {

    try {
        //convert id to an integer
        const userId = parseInt(req.params.id);
        //check if id is a number or not
        if (isNaN(userId)) {
            return res.status(400).json({
                message: "Invalid User ID."
            });
        }
         // Ask the service to approve the registration
        const result = await adminService.rejectRegistration(userId);
        //HTTP response if it is successful
        return res.status(200).json(result);

    } catch (error) {

        console.error(error);
        //HTTP response if there is an internal server error
        return res.status(500).json({
            message: "Internal Server Error"
        });

    }

}

//fetch the data to display reports
async function getReportMetrics(req, res) {

    try {
        const metrics = await adminService.getReportMetrics();
        //HTTP response if it is successful
        return res.status(200).json({
            //successfully returned entire report metrucs
            success: true,
            data: metrics
        });

    }
    catch (error) {

        console.error(error);
        //HTTP response if there is an internal server error
        return res.status(500).json({
            success: false,
            message: "Unable to retrieve report metrics."

        });
    }
}

async function getRegistrationById(req, res) {
    try {
        const registration = await adminService.getRegistrationById(req.params.id);

        if (!registration) {
            return res.status(404).json({
                message: "Registration not found"
            });
        }

        res.json(registration);

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Internal Server Error"
        });
    }
}


async function approveRegistration(req, res) {
    try {
        const { id } = req.params;

        await adminService.approveRegistration(id);

        res.json({
            message: "Registration approved successfully."
        });

    } catch (err) {
    console.error("Approve Registration Error:", err);

    res.status(err.statusCode || 500).json({
        success: false,
        message: err.message,
        error: err
    });
}
}

async function rejectRegistration(req, res) {
    try {

        const { id } = req.params;

        await adminService.rejectRegistration(id);

        res.json({
            message: "Registration rejected successfully."
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            error: "Failed to reject registration."
        });
    }
}

async function getPlatformActivity(req, res) {
    try {
        const activity = await adminService.getPlatformActivity();
        res.status(200).json({ success: true, data: activity });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to fetch platform activity." });
    }
}

async function getTransferActivity(req, res) {
    try {
        const data = await adminService.getTransferActivity();
        res.status(200).json({ success: true, data });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to fetch transfer activity." });
    }
}

async function exportPlatformActivity(req, res) {
    try {
        const activity = await adminService.getPlatformActivity();
        const data = [{
            Teams: activity.teams || 0,
            Matches: activity.matches || 0,
            'Videos Uploaded': activity.videosUploaded || 0,
            'Videos Approved': activity.videosApproved || 0,
            'Videos Rejected': activity.videosRejected || 0,
        }];
        exportCSV(res, data, 'platform_activity');
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to export platform activity." });
    }
}

async function exportTransferActivity(req, res) {
    try {
        const data = await adminService.getTransferActivity();
        // Convert to array of one object
        const csvData = [{
            'Total Transfers': data.totalTransfers || 0,
            'Approved': data.approved || 0,
            'Rejected': data.rejected || 0,
            'Success Rate (%)': data.successRate || 0,
        }];
        exportCSV(res, csvData, 'transfer_activity');
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to export transfer activity." });
    }
}

// Export full report metrics (users by role, registrations, etc.) – we can combine multiple sections into one CSV
async function exportFullReport(req, res) {
    try {
        const metrics = await adminService.getReportMetrics();
        // Multiple sections: we'll create a CSV with rows for each role, then pending, etc.
        // Better to create one CSV with multiple sheets? CSV doesn't support sheets. We'll create a simple one.
        const rows = [];
        // User role distribution
        metrics.usersByRole.forEach(item => {
            rows.push({
                Category: 'User Role',
                Label: item.role,
                Value: item.total,
            });
        });
        // Add registration status
        metrics.registrationStatus.forEach(item => {
            rows.push({
                Category: 'Registration Status',
                Label: item.status,
                Value: item.total,
            });
        });
        // Add summary stats
        rows.push({ Category: 'Summary', Label: 'Active Accounts', Value: metrics.activeAccounts });
        rows.push({ Category: 'Summary', Label: 'Pending Registrations', Value: metrics.pendingRegistrations });
        rows.push({ Category: 'Summary', Label: 'Monthly Growth (%)', Value: metrics.monthlyGrowth });
        rows.push({ Category: 'Summary', Label: 'Shortlisted Today', Value: metrics.shortlistedPlayersToday });

        exportCSV(res, rows, 'full_report', ['Category', 'Label', 'Value']);
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to export full report." });
    }
}

async function getAllUsers(req, res) {
    try {
        const users = await adminService.getAllUsers();
        // Format response
        console.log("Raw users from DB:", users);
        const formatted = users.map(u => ({
            id: u.UserID,
            name: `${u.firstName} ${u.lastName}`.trim(),
            email: u.email,
            role: u.role,
            isActive: u.isActive === 1,
            createdAt: u.createdAt,
        }));
        res.status(200).json({ success: true, users: formatted });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to fetch users." });
    }
}

async function toggleUserStatus(req, res) {
    try {
        const { id } = req.params;
        const { isActive } = req.body;
        await adminService.updateUserStatus(id, isActive);
        res.status(200).json({ success: true, message: "User status updated." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to update user status." });
    }
}

async function updateUserRole(req, res) {
    try {
        const { id } = req.params;
        const { role } = req.body;
        await adminService.updateUserRole(id, role);
        res.status(200).json({ success: true, message: "User role updated." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to update user role." });
    }
}
/*
async function deleteUser(req, res) {
    try {
        const { id } = req.params;
        await adminService.deleteUser(id);
        res.status(200).json({ success: true, message: "User deleted." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to delete user." });
    }
}
*/
async function getActivityLog(req, res) {
    try {
        const { search, type, limit = 20, offset = 0 } = req.query;
        const data = await adminService.getActivityLog({ search, type }, parseInt(limit), parseInt(offset));
        res.status(200).json({ success: true, ...data });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to fetch activity log." });
    }
}

async function clearPlayerTransferHistory(req, res) {
    try {
        const playerId = parseInt(req.params.id, 10);
        if (!playerId) {
            return res.status(400).json({ success: false, message: "Invalid player ID" });
        }
        const result = await adminService.clearPlayerTransferHistory(playerId);
        res.status(200).json({
            success: true,
            message: `Cleared ${result.transfersDeleted} transfer record(s) and ${result.interestsDeleted} team interest(s).`,
            data: result,
        });
    } catch (error) {
        console.error("Clear player transfer history error:", error);
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to clear transfer history.",
        });
    }
}

//exporting all functions
module.exports = {getActivityLog,updateUserRole,toggleUserStatus,getAllUsers, exportPlatformActivity,exportTransferActivity,exportFullReport,getPendingRegistrations, approveRegistration,rejectRegistration, getReportMetrics, getRegistrationById, approveRegistration, rejectRegistration, getPlatformActivity,getTransferActivity, clearPlayerTransferHistory };


