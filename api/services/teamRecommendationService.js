const db = require("../config/db");


function safeParseOpenPositions(value) {
  // If null/undefined/empty → empty array
  if (!value) return [];
  
  // If already an array → return it
  if (Array.isArray(value)) return value;
  
  // If it's a string
  if (typeof value === 'string') {
    const trimmed = value.trim();
    
    // If it looks like a JSON array, try to parse
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        return JSON.parse(trimmed);
      } catch {
        // Fall through to other handling
      }
    }
    
    // If it's comma-separated (e.g., "ST,CM")
    if (trimmed.includes(',')) {
      return trimmed.split(',').map(s => s.trim());
    }
    
    // Single value (e.g., "ST")
    return trimmed ? [trimmed] : [];
  }
  
  // Fallback
  return [];
}

function isTeamMatch(player, team) {
  // 1. Position match 
  const positions = team.openPositions || [];
  if (!player.primaryPosition || !positions.includes(player.primaryPosition)) {
    return false;
  }

  // 2. : Age group match
  if (team.ageGroup) {
    const maxAge = parseInt(team.ageGroup.replace('U', ''), 10) || 99;
    if (player.age > maxAge) {
      return false;
    }
  }



  return true;
}

async function getPlayerSummary(playerId) {
  const [rows] = await db.query(
    `SELECT 
       p.primaryPosition,
       TIMESTAMPDIFF(YEAR, u.dateOfBirth, CURDATE()) AS age,
       t.region,
       p.playingStyle,
       COALESCE(ROUND(AVG(mp.rating), 1), 0) AS avgRating
     FROM player p
     JOIN user u ON p.PlayerID = u.UserID
     LEFT JOIN team t ON p.TeamID = t.TeamID
     LEFT JOIN matchplayerperformance mp ON p.PlayerID = mp.PlayerID
     WHERE p.PlayerID = ?
     GROUP BY p.PlayerID`,
    [playerId]
  );
  return rows[0] || { primaryPosition: null, age: 0, region: null, avgRating: 0 };
}



async function getAllTeams() {
  const [rows] = await db.query(`
    SELECT 
      t.TeamID AS id,
      t.teamName,
      t.region AS location,
      t.division AS league,
      t.ageGroup,
      t.playingStyle,
      t.CoachID,
      t.recruiterID,
      r.priorityPositions AS recruiterPriorityPositions, 
      CONCAT(u.firstName, ' ', u.lastName) AS coachName,
      CONCAT(ru.firstName, ' ', ru.lastName) AS recruiterName
    FROM team t
    JOIN coach c ON t.CoachID = c.CoachID
    JOIN user u ON c.CoachID = u.UserID
    LEFT JOIN recruiter r ON t.recruiterID = r.RecruiterID
    LEFT JOIN user ru ON t.recruiterID = ru.UserID
    ORDER BY t.teamName
  `);

  return rows.map(team => {
   
    let recruiterPositions = [];
    if (team.recruiterPriorityPositions) {
      try {
        
        recruiterPositions = typeof team.recruiterPriorityPositions === 'string'
          ? JSON.parse(team.recruiterPriorityPositions)
          : team.recruiterPriorityPositions;
      } catch {
    
        recruiterPositions = team.recruiterPriorityPositions.split(',').map(s => s.trim());
      }
    }

    return {
      ...team,
      openPositions: recruiterPositions,  
      recruiterName: team.recruiterName || 'N/A'
    };
  });
}

async function getAllTeamForms() {
  const [rows] = await db.query(`
    SELECT 
      TeamID,
      GROUP_CONCAT(LEFT(resultType,1) ORDER BY matchDate DESC SEPARATOR ' ') AS form
    FROM (
      SELECT 
        TeamID, resultType, matchDate,
        ROW_NUMBER() OVER (PARTITION BY TeamID ORDER BY matchDate DESC) AS rn
      FROM \`match\`
    ) ranked
    WHERE rn <= 5
    GROUP BY TeamID
  `);
  const map = {};
  rows.forEach(row => { map[row.TeamID] = row.form || ''; });
  return map;
}

//  Null-safe computeFitScore 
function computeFitScore(player, team) {
  let score = 0;
  const maxScore = 85;
  const positions = team.openPositions || [];

  // 1. Position match (30)
  if (player.primaryPosition && positions.includes(player.primaryPosition)) {
    score += 30;
  } else if (player.primaryPosition) {
    score += 5; // partial
  }

  // 2. Age group match (20) – SAFELY handle null ageGroup
  if (team.ageGroup) {
    const maxAge = parseInt(team.ageGroup.replace('U', ''), 10) || 99;
    if (player.age <= maxAge) score += 20;
  } else {
    // If no ageGroup set, give partial points (or skip) – we'll give 10
    score += 10;
  }

  // 3. Region match (10)
  if (player.region && team.location && player.region === team.location) {
    score += 10;
  }

  // 4. Performance (15)
  if (player.avgRating >= 7.0) score += 15;
  else if (player.avgRating >= 6.0) score += 8;

  // 5. Style match - qw must revamp this
   if (player.playingStyle && team.playingStyle && player.playingStyle === team.playingStyle) {
    score += 10;
  }

  return Math.min(Math.round((score / maxScore) * 100), 100);
}


function generateReason(player, team, score) {
  const reasons = [];
  const positions = team.openPositions || [];

  if (player.primaryPosition && positions.includes(player.primaryPosition)) {
    reasons.push(`Your primary position (${player.primaryPosition}) is actively being recruited.`);
  } else if (player.primaryPosition) {
    reasons.push(`Your position (${player.primaryPosition}) is a valuable asset to the squad.`);
  }

  if (team.ageGroup) {
    const maxAge = parseInt(team.ageGroup.replace('U', ''), 10) || 99;
    if (player.age <= maxAge) {
      reasons.push(`Your age (${player.age}) fits the ${team.ageGroup} age group.`);
    }
  } else {
    reasons.push(`Your age (${player.age}) is suitable for the team's development pathway.`);
  }

  if (player.region && team.location && player.region === team.location) {
    reasons.push(`You are located in ${player.region}, which is the team's home region.`);
  }

  if (player.avgRating >= 7.0) {
    reasons.push(`Your average match rating (${player.avgRating}) is excellent.`);
  } else if (player.avgRating >= 6.0) {
    reasons.push(`Your match performance (${player.avgRating}) is solid.`);
  }

   if (player.playingStyle && team.playingStyle && player.playingStyle === team.playingStyle) {
    reasons.push(
      `Your playing style (${player.playingStyle}) perfectly matches the team's philosophy (${team.playingStyle}), `
      + `ensuring you'll integrate seamlessly into their system.`
    );
  }

  if (reasons.length === 0) {
    return "You show potential that aligns with the team's long-term vision.";
  }
  return reasons.slice(0, 3).join(' ');
}


async function getTeamRecommendations(playerId) {
  const player = await getPlayerSummary(playerId);
  const teams = await getAllTeams();
  const formMap = await getAllTeamForms();



  const recommendations = teams.map(team => {
    const fitScore = computeFitScore(player, team);
    const reason = generateReason(player, team, fitScore);
    const recentForm = formMap[team.id] || '';

    return {
      id: team.id,
      teamName: team.teamName,
      location: team.location,
      league: team.league,
      ageGroup: team.ageGroup || 'N/A',
      playingStyle: team.playingStyle || 'N/A',
      coachName: team.coachName,
       recruiterName: team.recruiterName,  
      openPositions: team.openPositions, 
      fitScore,
      reason,
      recentForm,
    };
  });

  recommendations.sort((a, b) => b.fitScore - a.fitScore);
  return recommendations;
}
module.exports = { getTeamRecommendations };