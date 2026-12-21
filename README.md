# FirstTouch: Football Talent Recruitment System

Youtube video presentation: [Presentation](https://youtu.be/PdiPkezGX6g)

FirstTouch connects young football players, their coaches, and recruiters. Coaches record matches, training, and per-player performance. The system turns that data into player ratings, development tracking, and team recommendations. Recruiters use it to discover, shortlist, and transfer players.

It is a full-stack system with three clients sharing one REST API:

| Part                                      | Folder              | Stack                                                  |
| ----------------------------------------- | ------------------- | ------------------------------------------------------ |
| Web app (admin, coach, recruiter, player) | [`web/`](web)       | React, Vite, Tailwind CSS, shadcn/ui, Recharts, Motion |
| REST API                                  | [`api/`](api)       | Node.js, Express, MySQL, JWT, Multer, Nodemailer       |
| Mobile app (players)                      | [`mobile/`](mobile) | React Native, Expo, NativeWind, React Navigation       |

## Features

- **Role-based access** for admins, coaches, recruiters, and players, using JWT authentication and route-level authorization.
- **Match and performance tracking:** coaches log match results and detailed per-player stats, which feed the rating calculations.
- **Player rating and development engine:** strength, performance, and development scores are recalculated from match performance data.
- **Team recommendation engine:** suggests teams where a player is likely to do well, based on playstyle and each team's football philosophy.
- **Training recommendations:** coaches schedule training and drills, and players get recommendations targeted at their weaknesses.
- **Recruiter tools:** search presets and filters, shortlists with private notes, and player comparisons.
- **Transfers and clearance:** recruiters start transfers, coaches upload clearance letters, and admins approve them.
- **Media:** player photo, highlight, and match video uploads, with admin moderation.
- **Notifications and pending tasks:** in-app notifications, a pending tasks widget, and email via Nodemailer.
- **Public rankings** and reporting with CSV export.

## My role

I mainly worked on:

- **Backend:** the team recommendation and training recommendation engines, player strength and development calculators, match and performance APIs, media and clearance uploads, and the pending tasks feature.
- **Web:** connecting coach, recruiter, and admin pages to the live API, including match performance, shortlist notes, transfers and clearance, team data charts, notifications, and the pending tasks widget.
- **Mobile:** connecting player screens to the API: rankings, feedback, matches, training schedules, team recommendations, and notifications.

## Running locally

### With Docker (recommended)

```bash
cp .env.example .env        # then fill in the values
docker compose up --build
```

- Web: http://localhost:5173
- API: http://localhost:5000/api (health check at `/api/health`)
- MySQL: localhost:3307. The schema in `api/database/schema.sql` is loaded on first start.

### Without Docker

```bash
# API
cd api && cp .env.example .env && npm install && npm run dev

# Web
cd web && cp .env.example .env && npm install && npm run dev

# Mobile (Expo)
cd mobile && cp .env.example .env && npm install && npx expo start
```

Create the database first by importing `api/database/schema.sql` into MySQL.

### Creating an admin account

The database starts empty. Generate a password hash with:

```bash
cd api && node generate-hash.js "your-password"
```

Then insert an admin user into the `user` table using that hash.

## Project structure

```
api/      Express API: routes, controllers, services, models, middleware, utils (rating engines)
web/      React web app: pages split by role (admin, coach, recruiter, player, public)
mobile/   Expo app for players
docker-compose.yml
```

## Credits

Built by **Team 56** for the Informatics third-year project (IFM03A3) at the University of Johannesburg, 2026.

A four-person university group project:

- Keitumetse Hlahane ([Keitumain](https://github.com/Keitumain))
- Bradley Mamogobo ([Bradley-mams](https://github.com/Bradley-mams))
- Bradley Thutse
- Njabulo Zwane ([Inno2580](https://github.com/Inno2580))


This repository is a portfolio copy of the project. Sample data and user uploads have been removed.
