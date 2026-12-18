FirstTouch Backend API (Team56-API)

This is the backend API for the FirstTouch Talent Recruitment System.
Built using Node.js, Express.js, and MySQL.

TECH STACK
- Node.js
- Express.js
- MySQL (mysql2)
- JWT Authentication
- bcrypt / bcryptjs
- dotenv
- nodemon (dev)

PROJECT STRUCTURE
Team56-API/
- config/
- controllers/
- middleware/
- routes/
- utils/
- server.js
- package.json
- package-lock.json
- .env (not committed)

INSTALLATION

1. Clone repo
git clone <repo-url>
cd Team56-API

2. Install dependencies
npm install

If any package is missing, install it manually:

- npm install express
- npm install mysql2
- npm install dotenv
- npm install bcryptjs
- npm install jsonwebtoken
- npm install cors
- npm install nodemailer
- npm install recharts

Install Nodemon for development:

- npm install --save-dev nodemon


3. Create .env file
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=firsttouch_db
JWT_SECRET=your_secret
JWT_EXPIRES_IN=1d
EMAIL_USER=yourgmail@gmail.com
EMAIL_PASS=your_google_app_password

FRONTEND_URL=http://localhost:5000

4. Run server
npm run dev

API BASE URL
http://localhost:5000/api

TEST ENDPOINT
GET /api/test -> { message: "Backend connected successfully!" }

DATABASE SETUP
CREATE DATABASE firsttouch_db;

Do not manually edit tables. Use schema.sql.

FRONTEND CONNECTION
VITE_API_URL=http://localhost:5000/api

WORKFLOW
- main: production
- develop: integration
- feature/*: features

To configure Gmail:

1. Enable 2-Step Verification on your Google account.
2. Open Google Account -> Security -> App Passwords to,
3. Generate an App Password for **Mail**.
4. Copy the generated password.
5. Paste it into: