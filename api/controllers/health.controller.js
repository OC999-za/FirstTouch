// backend/controllers/health.controller.js
const db = require("../config/db");
const messageService = require("../services/messageService");
const adminService = require("../services/adminService");

/**
 * GET /api/health
 * Returns system health status for all components
 */
async function getHealthStatus(req, res) {
    try {
        //User Accounts 
        let userAccountsStatus = 'Critical';
        let userAccountsDetails = '';
        try {
            const [result] = await db.query("SELECT 1");
            userAccountsStatus = result ? 'Stable' : 'Critical';
            userAccountsDetails = result ? 'Database connected' : 'Database query failed';
        } catch (dbError) {
            userAccountsStatus = 'Critical';
            userAccountsDetails = dbError.message;
        }

         //Registrations
        let registrationsStatus = 'Stable';
        let registrationsDetails = '';
        try {
            const [pending] = await db.query(
                `SELECT COUNT(*) AS count, 
                        MAX(createdAt) AS oldest 
                 FROM \`user\` 
                 WHERE registrationStatus = 'Pending' AND role = 'Player'`
            );
            if (pending[0].count > 0) {
                const oldestDate = new Date(pending[0].oldest);
                const daysPending = (Date.now() - oldestDate.getTime()) / (1000 * 60 * 60 * 24);
                if (daysPending > 3) {
                    registrationsStatus = 'Review needed';
                    registrationsDetails = `${pending[0].count} pending, oldest ${Math.round(daysPending)} days`;
                } else {
                    registrationsDetails = `${pending[0].count} pending, all recent`;
                }
            } else {
                registrationsDetails = 'No pending registrations';
            }
        } catch (regError) {
            registrationsStatus = 'Critical';
            registrationsDetails = regError.message;
        }

       //Media Approvals 
        let mediaStatus = 'Stable';
        let mediaDetails = '';
        try {
            const [pending] = await db.query(
                `SELECT COUNT(*) AS count, 
                        MIN(UploadedAt) AS oldest 
                 FROM media 
                 WHERE UploadStatus = 'Pending'`
            );
            if (pending[0].count > 0) {
                const oldestDate = new Date(pending[0].oldest);
                const daysPending = (Date.now() - oldestDate.getTime()) / (1000 * 60 * 60 * 24);
                if (daysPending > 3) {
                    mediaStatus = 'Review needed';
                    mediaDetails = `${pending[0].count} pending, oldest ${Math.round(daysPending)} days`;
                } else {
                    mediaDetails = `${pending[0].count} pending, all recent`;
                }
            } else {
                mediaDetails = 'No pending media';
            }
        } catch (mediaError) {
            mediaStatus = 'Critical';
            mediaDetails = mediaError.message;
        }

        //Messaging
        const messagingHealth = await messageService.checkMessagingHealth();

        res.json({
            success: true,
            status: 'ok',
            timestamp: new Date().toISOString(),
            components: {
                userAccounts: {
                    status: userAccountsStatus,
                    details: userAccountsDetails
                },
                registrations: {
                    status: registrationsStatus,
                    details: registrationsDetails
                },
                media: {
                    status: mediaStatus,
                    details: mediaDetails
                },
                messaging: {
                    status: messagingHealth.status,
                    details: messagingHealth.details
                }
            }
        });
    } catch (error) {
        console.error("Health check error:", error);
        res.status(500).json({
            success: false,
            status: 'error',
            message: error.message
        });
    }
}

module.exports = { getHealthStatus };