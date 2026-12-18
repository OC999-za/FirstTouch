const recruiterModel = require("../models/recruiterModel");

async function getProfile(userId) {
    let profile = await recruiterModel.getRecruiterProfile(userId);
    
    if (!profile) {
        await recruiterModel.createRecruiterProfile(userId, {});
        profile = await recruiterModel.getRecruiterProfile(userId);
    }
    
    return profile;
}

async function updateProfile(userId, updates) {
    return await recruiterModel.updateRecruiterProfile(userId, updates);
}
//Load all reports associated with recruiter
async function getReportMetrics(recruiterId){
        //report matrix
        const profilesViewed = await recruiterModel.getProfilesViewed(recruiterId);
        const shortlistedPlayers = await recruiterModel.getShortlistedPlayers(recruiterId);
        const coachesContacted = await recruiterModel.getMessagesSent(recruiterId);
        const monthlyProfileViews = await recruiterModel.getMonthlyProfileViews(recruiterId);
        const monthlyCoachContacts = await recruiterModel.getMonthlyCoachContacts(recruiterId);
        //return all report related data
        return {
        profilesViewed,
        shortlistedPlayers,
        monthlyProfileViews,
        monthlyCoachContacts,
        coachesContacted,
    };
}

async function getShortlistedByPosition(recruiterId) {
    return await recruiterModel.getShortlistedByPosition(recruiterId);
}

async function getTalentDiscovery(recruiterId) {
    return await recruiterModel.getTalentDiscovery(recruiterId);
}


module.exports = { getProfile, updateProfile, getReportMetrics, getShortlistedByPosition,getTalentDiscovery };


