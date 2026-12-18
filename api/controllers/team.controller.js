const db = require("../config/db");
const { getStrengthThresholds, computeStrengths } = require("../utils/strengthsCalculator");

const getTeamInformation = async (req, res) => {
  try {
    const coachId = req.user.userId;

    const [team] = await db.execute(
      `SELECT
          TeamID,
          teamName,
          region,
          ageGroup,
          division,
          formation,
          createdAt
       FROM team 
       WHERE CoachID = ?`,
      [coachId]
    );

    if (team.length === 0) {
      return res.status(404).json({
        message: "No team found."
      });
    }

    res.status(200).json(team[0]);

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
};

async function getAllTeams(req, res) {
  try {
    const [teams] = await db.query(
      `
      SELECT 
        t.TeamID,
        t.teamName,
        t.region,
        t.ageGroup,
        t.division,
        CONCAT(u.firstName, ' ', u.lastName) AS coachName
      FROM team t
      JOIN coach c ON t.CoachID = c.CoachID
      JOIN user u ON c.CoachID = u.UserID
      WHERE t.teamName IS NOT NULL
      ORDER BY t.teamName ASC
      `
    );
    
    res.status(200).json({
      success: true,
      teams: teams || [],
    });
  } catch (error) {
    console.error("Get teams error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
}


const updateTeamInformation = async (req, res) => {
  try {
    const coachId = req.user.userId;

    const {
      teamName,
      region,
      ageGroup,
      division,
      formation
    } = req.body;

    const [result] = await db.execute(
      `UPDATE team 
       SET
         teamName = ?,
         region = ?,
         ageGroup = ?,
         division = ?,
         formation = ?
       WHERE CoachID = ?`,
      [
        teamName,
        region,
        ageGroup,
        division,
        formation,
        coachId
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "No team found."
      });
    }

    res.status(200).json({
      message: "Team information updated successfully."
    });

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
};


const getTeamRoster = async (req, res) => {
  console.log("Hit team controller");
  try {
    const coachId = req.user.userId;

    const [players] = await db.execute(
      `
      SELECT
          u.UserID,
          u.firstName,
          u.lastName,
          p.jerseyNumber,
          p.primaryPosition,
          p.preferredFoot,
          COALESCE(ROUND(AVG(mp.rating), 1), 0) AS overallRating, -- dynamic rating
          TIMESTAMPDIFF(YEAR, u.dateOfBirth, CURDATE()) AS age
      FROM player p
      JOIN user u ON p.PlayerID = u.UserID
      LEFT JOIN matchplayerperformance mp ON p.PlayerID = mp.PlayerID
      WHERE p.TeamID = (
          SELECT TeamID
          FROM team 
          WHERE CoachID = ?
      )
      AND u.isActive = TRUE
      GROUP BY p.PlayerID, u.UserID, u.firstName, u.lastName, 
               p.jerseyNumber, p.primaryPosition, p.preferredFoot,
               u.dateOfBirth
      `,
      [coachId]
    );

    if (players.length === 0) {
      return res.status(404).json({
        message: "No players found for this team."
      });
    }

    const [statsRows] = await db.query(
      `
      SELECT
        PlayerID,
        ROUND(AVG(goals), 1) AS goals,
        ROUND(AVG(shotsOnTarget), 1) AS shotsOnTarget,
        ROUND(AVG(passAccuracy), 1) AS passAccuracy,
        ROUND(AVG(dribblesCompleted), 1) AS dribbles,
        ROUND(AVG(interceptions), 1) AS interceptions,
        ROUND(AVG(tackles), 1) AS tackles,
        ROUND(AVG(aerialDuelsWon), 1) AS aerialDuelsWon,
        ROUND(AVG(keyPasses), 1) AS keyPasses,
        ROUND(AVG(saves), 1) AS saves,
        ROUND(AVG(cleanSheets), 1) AS cleanSheets,
        ROUND(AVG(claims), 1) AS claims,
        ROUND(AVG(rating), 1) AS rating
      FROM matchplayerperformance
      WHERE PlayerID IN (?)
      GROUP BY PlayerID
      `,
      [players.map((p) => p.UserID)]
    );
    const statsByPlayer = {};
    statsRows.forEach((s) => { statsByPlayer[s.PlayerID] = s; });

    const playersWithStrengths = players.map((p) => ({
      ...p,
      strengths: computeStrengths(
        statsByPlayer[p.UserID] || {},
        getStrengthThresholds(p.primaryPosition)
      ),
    }));

    res.status(200).json(playersWithStrengths);

  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: error.message
    });
  }
};



const getTeamStatistics = async (req, res) => {
  try {
    const coachId = req.user.userId;

const [stats] = await db.execute(
`SELECT
      COUNT(*) AS totalMatches,
      COALESCE(SUM(CASE WHEN resultType = 'WIN' THEN 1 ELSE 0 END), 0) AS wins,
      COALESCE(SUM(CASE WHEN resultType = 'DRAW' THEN 1 ELSE 0 END), 0) AS draws,
      COALESCE(SUM(CASE WHEN resultType = 'LOSS' THEN 1 ELSE 0 END), 0) AS losses,
      COALESCE(SUM(teamScore), 0) AS goalsScored,
      COALESCE(SUM(opponentScore), 0) AS goalsConceded
   FROM \`match\`

   WHERE CoachID = ?`,
  [coachId]
);

    res.status(200).json(stats[0]);

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
};


module.exports = {
    getTeamInformation,
    updateTeamInformation,
    getTeamRoster,
    getTeamStatistics,
    getAllTeams
};


