const jwt = require("jsonwebtoken");

function createToken(user) {

  return jwt.sign(
    {
      userId: user.UserID,
      role: user.role,
      email: user.email,
    },
    
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    }
  );

}

module.exports = createToken;

