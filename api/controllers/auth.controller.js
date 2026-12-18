const bcrypt = require("bcryptjs");

const db = require("../config/db");
const createToken = require("../utils/token");

const register = async (req, res) => {
  let connection;
  try {
    const {
      role,
      firstName,
      lastName,
      email,
      password,
      phoneNumber,
      organisation,
      district,
      mySaffaNumber,
      ageGroup,
      division,
    } = req.body;

    // Validate required fields
    if (!role || !firstName || !lastName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Role, first name, last name, email, and password are required",
      });
    }

    // Check for existing email
    const [existingUser] = await db.execute(
      "SELECT UserID FROM user WHERE email = ?",
      [email]
    );
    if (existingUser.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email already exists",
      });
    }

      // Check that the recruiter's team exists
  if (role.toLowerCase() === "recruiter") {
    if (!organisation || !organisation.trim()) {
      return res.status(400).json({
        success: false,
        message: "Team name is required for recruiters",
      });
    }

    const [existingTeam] = await db.execute(
      `
      SELECT TeamID
      FROM team
      WHERE LOWER(TRIM(teamName)) = LOWER(TRIM(?))
      `,
      [organisation]
    );

    if (existingTeam.length === 0) {
      return res.status(400).json({
        success: false,
        message: "The team does not exist in the system.",
      });
    }
  }
    // Start transaction
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 1. Insert user
    const passwordHash = await bcrypt.hash(password, 10);
    const [userResult] = await connection.execute(
      `
      INSERT INTO user (
        role,
        firstName,
        lastName,
        email,
        passwordHash,
        phoneNumber,
        mySaffaNumber,
        isVerified,
        isActive,
        registrationStatus
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, FALSE, TRUE, 'Pending')
      `,
      [role, firstName, lastName, email, passwordHash, phoneNumber || null, mySaffaNumber || null]
    );
    const userId = userResult.insertId;

    // 2. Role-specific inserts
    if (role.toLowerCase() === 'coach') {
      // Insert INTO coach table
      await connection.execute(
        `INSERT INTO coach (CoachID, schoolName, bio) VALUES (?, ?, ?)`,
        [userId, organisation || null, null]
      );

      // Insert INTO team table using organisation as teamName
      const teamName = organisation || `Team ${firstName} ${lastName}`;

      await connection.execute(
        `INSERT INTO team (CoachID, teamName, region, ageGroup) VALUES (?, ?, ?, ?)`,
        [userId, teamName, district || null, ageGroup || null, division || null]
      );
    } else if (role.toLowerCase() === 'recruiter') {
      // Insert INTO recruiter table
      await connection.execute(
        `INSERT INTO recruiter (RecruiterID, organisation) VALUES (?, ?)`,
        [userId, organisation || null]
      );
    } else if (role === 'Player') {
     
    }
  

    await connection.commit();
    connection.release();

    // 3. Fetch the new user data
    const [newUserRows] = await db.execute(
      `
      SELECT 
        UserID,
        role,
        firstName,
        lastName,
        email,
        phoneNumber,
        isVerified,
        isActive,
        createdAt,
        updatedAt
      FROM user       WHERE UserID = ?
      `,
      [userId]
    );
    const user = newUserRows[0];
    const token = createToken(user);

    res.status(201).json({
      success: true,
      message: "Registration successful",
      data: {
        user,
        token,
      },
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
      connection.release();
    }
    console.error("Registration error:", error);
    res.status(500).json({
      success: false,
      message: "Registration failed",
      error: error.message,
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const [users] = await db.execute(
      `
      SELECT
          u.*,
          p.playerImageURL
      FROM user u
      LEFT JOIN player p
          ON u.UserID = p.PlayerID
      WHERE u.email = ?
      `,
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const user = users[0];

    // Check registration status
    if (user.registrationStatus === "Pending") {
      return res.status(403).json({
        success: false,
        message: "Your registration is still pending approval by an administrator."
      });
    }

    if (user.registrationStatus === "Rejected") {
      return res.status(403).json({
        success: false,
        message: "Your registration has been rejected. Please contact Firsttouch support"
      });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated. Please contact FirstTouch support."
      });
    }


    const passwordMatches = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = createToken(user);

    res.json({
      success: true,
      message: "Login successful",
      data: {
        user: {
          UserID: user.UserID,
          role: user.role,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phoneNumber: user.phoneNumber,
          playerImageURL: user.playerImageURL,
          isVerified: user.isVerified,
          isActive: user.isActive,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
        token,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Login failed",
      error: error.message,
    });
  }
};

module.exports = {
  register,
  login,
};



