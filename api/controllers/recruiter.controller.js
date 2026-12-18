const recruiterService = require("../services/recruiterService");
const { exportCSV } = require("../utils/csvExport");

async function getProfile(req, res) {
    try {
        const userId = req.user.userId;
        const profile = await recruiterService.getProfile(userId);
        
        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Recruiter profile not found"
            });
        }

        res.status(200).json({
            success: true,
            profile: profile
        });
    } catch (error) {
        console.error("Get recruiter profile error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

async function updateProfile(req, res) {
    try {
        const userId = req.user.userId;
        const updates = req.body;

        if (updates.firstName && updates.firstName.trim() === '') {
            return res.status(400).json({
                success: false,
                message: "First name cannot be empty"
            });
        }

        const profile = await recruiterService.updateProfile(userId, updates);
        
        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            profile: profile
        });
    } catch (error) {
        console.error("UPDATE recruiter profile error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

async function getReportMetrics(req,res){

    try{
        //check id
        // console.log("Logged in user:", req.user);
        const recruiterId = req.user.userId;

        //Check recruiter id
       // console.log("Recruiter ID:", recruiterId);
        const reports = await recruiterService.getReportMetrics(recruiterId);
         //console.log("Reports:", reports);
        //HTTP response if reports were successfully retrieved
        return res.status(200).json({
            success:true,
            data:reports
        });
    }
    catch(error){
        console.error("Recruiter reports error:",error);
        //HTTP response if there is an intrnal server error
        return res.status(500).json({
            success:false,
            message:"Unable to retrieve recruiter reports."

        });
    }
}

async function getShortlistedByPosition(req, res) {
    try {
        const recruiterId = req.user.userId;
        const data = await recruiterService.getShortlistedByPosition(recruiterId);
        res.status(200).json({ success: true, data });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to fetch shortlisted by position." });
    }
}

async function getTalentDiscovery(req, res) {
    try {
        const recruiterId = req.user.userId;
        const data = await recruiterService.getTalentDiscovery(recruiterId);
        res.status(200).json({ success: true, data });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to fetch talent discovery." });
    }
}


async function exportShortlistedByPosition(req, res) {
    try {
        const data = await recruiterService.getShortlistedByPosition(req.user.userId);
        const rows = [
            { Position: 'Total', Count: data.total || 0 },
            { Position: 'Strikers', Count: data.groups.Strikers || 0 },
            { Position: 'Midfielders', Count: data.groups.Midfielders || 0 },
            { Position: 'Defenders', Count: data.groups.Defenders || 0 },
            { Position: 'Goalkeepers', Count: data.groups.Goalkeepers || 0 },
        ];
        exportCSV(res, rows, 'shortlisted_by_position', ['Position', 'Count']);
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to export shortlisted by position." });
    }
}

async function exportTalentDiscovery(req, res) {
    try {
        const data = await recruiterService.getTalentDiscovery(req.user.userId);
        const rows = [{
            'Players Found': data.playersFound || 0,
            'Rating ≥ 80': data.rating80Plus || 0,
            'Match Score ≥ 85%': data.matchScore85Plus || 0,
            'Shortlisted': data.shortlisted || 0,
        }];
        exportCSV(res, rows, 'talent_discovery');
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to export talent discovery." });
    }
}

async function exportRecruiterFullReport(req, res) {
    try {
        const metrics = await recruiterService.getReportMetrics(req.user.userId);
        // Build rows from metrics
        const rows = [];
        rows.push({ Metric: 'Profiles Viewed', Value: metrics.profilesViewed || 0 });
        rows.push({ Metric: 'Shortlisted Players', Value: metrics.shortlistedPlayers || 0 });
        rows.push({ Metric: 'Coaches Contacted', Value: metrics.coachesContacted || 0 });
        // Monthly data could be included, but complex – we'll keep it simple.
        exportCSV(res, rows, 'recruiter_full_report', ['Metric', 'Value']);
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Failed to export recruiter report." });
    }
}

module.exports = {exportShortlistedByPosition,exportTalentDiscovery,exportRecruiterFullReport,getProfile, updateProfile, getReportMetrics, getShortlistedByPosition,getTalentDiscovery };


