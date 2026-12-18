import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import PublicRankings from "../pages/public/PublicRankings";

import CoachDashboard from "../pages/coach/Dashboard";
import TeamData from "../pages/coach/TeamData";
import MatchResults from "../pages/coach/MatchResults";
import Development from "../pages/coach/Development";
import MessageRecruiter from "../pages/coach/MessageRecruiter";
import RegisterPlayer from "../pages/coach/RegisterPlayer";
import AddTrainingDrills from "../pages/coach/AddTrainingDrills";
import AddProgressCheckpoints from "../pages/coach/AddProgressCheckpoints";
import TrainingSchedule from "../pages/coach/TrainingSchedule";

import PlayerDashboard from "../pages/player/Dashboard";
import Profile from "../pages/player/Profile";
import PlayerPerformance from "../pages/player/Performance";
import Progress from "../pages/player/Progress";
import TeamMatches from "../pages/player/TeamMatches";
import TrainingPlan from "../pages/player/TrainingPlan";

import RecruiterDashboard from "../pages/recruiter/Dashboard";
import RecruiterPlayers from "../pages/recruiter/Players";
import Recommendations from "../pages/recruiter/Recommendations";
import Shortlist from "../pages/recruiter/Shortlist";
import RecruiterMessages from "../pages/recruiter/Messages";
import RecruiterReports from "../pages/recruiter/Reports";
import RecruiterPresets from "../pages/recruiter/RecruiterPresets";

import AdminDashboard from "../pages/admin/Dashboard";
import ManageUsers from "../pages/admin/ManageUsers";
import UserRegistrations from "../pages/admin/UserRegistrations";
import ActivityLog from "../pages/admin/ActivityLog";
import AdminReports from "../pages/admin/Reports";
import PendingUsers from "../pages/admin/PendingUsers";

// Shared pages
import SharedPlayerProfile from "../pages/common/PlayerProfile";
import SharedMatchPerformance from "../pages/common/MatchPerformance";
import UserProfile from "../pages/common/UserProfile";
import Chat from "../pages/common/Chat";

//Mangethe
import AdminMediaApproval from "@/pages/admin/AdminMediaApproval";
import CoachReports from "@/pages/coach/Reports";

const ALL_ROLES = ["coach", "player", "recruiter", "admin"];

function CoachRoute({ children }) {
  return <ProtectedRoute allowedRoles={["coach"]}>{children}</ProtectedRoute>;
}
function PlayerRoute({ children }) {
  return <ProtectedRoute allowedRoles={["player"]}>{children}</ProtectedRoute>;
}
function RecruiterRoute({ children }) {
  return (
    <ProtectedRoute allowedRoles={["recruiter"]}>{children}</ProtectedRoute>
  );
}
function AdminRoute({ children }) {
  return <ProtectedRoute allowedRoles={["admin"]}>{children}</ProtectedRoute>;
}
function SharedRoute({ children }) {
  return <ProtectedRoute allowedRoles={ALL_ROLES}>{children}</ProtectedRoute>;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      {/* Public */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/rankings" element={<PublicRankings />} />
      {/* Shared — accessible by all the roles */}
      <Route
        path="/settings/profile"
        element={
          <SharedRoute>
            <UserProfile />
          </SharedRoute>
        }
      />
      <Route
        path="/player/:id/profile"
        element={
          <SharedRoute>
            <SharedPlayerProfile />
          </SharedRoute>
        }
      />
      <Route
        path="/player/:id/match/:matchId"
        element={
          <SharedRoute>
            <SharedMatchPerformance />
          </SharedRoute>
        }
      /> 
      {/* Coach */}
      <Route
        path="/coach/dashboard"
        element={
          <CoachRoute>
            <CoachDashboard />
          </CoachRoute>
        }
      />
      <Route
        path="/coach/team-data"
        element={
          <CoachRoute>
            <TeamData />
          </CoachRoute>
        }
      />
      <Route
        path="/coach/match-results"
        element={
          <CoachRoute>
            <MatchResults />
          </CoachRoute>
        }
      />
      <Route
        path="/coach/development"
        element={
          <CoachRoute>
            <Development />
          </CoachRoute>
        }
      />
      <Route
        path="/coach/training-drills"
        element={
          <CoachRoute>
            <AddTrainingDrills />
          </CoachRoute>
        }
      />
      <Route
        path="/coach/progress-checkpoints"
        element={
          <CoachRoute>
            <AddProgressCheckpoints />
          </CoachRoute>
        }
      />
      <Route
        path="/coach/training-schedule"
        element={
          <CoachRoute>
            <TrainingSchedule />
          </CoachRoute>
        }
      />
      <Route
        path="/coach/message-recruiter"
        element={
          <CoachRoute>
            <MessageRecruiter />
          </CoachRoute>
        }
      />
      // Inside coach routes:
      <Route
        path="/coach/messages/:otherId"
        element={
          <CoachRoute>
            <Chat role="coach" />
          </CoachRoute>
        }
      />
      <Route
        path="/coach/register-player"
        element={
          <CoachRoute>
            <RegisterPlayer />
          </CoachRoute>
        }
      />
      {/* Player */}
      <Route
        path="/player/dashboard"
        element={
          <PlayerRoute>
            <PlayerDashboard />
          </PlayerRoute>
        }
      />
      <Route
        path="/player/profile"
        element={
          <PlayerRoute>
            <Profile />
          </PlayerRoute>
        }
      />
      <Route
        path="/player/performance"
        element={
          <PlayerRoute>
            <PlayerPerformance />
          </PlayerRoute>
        }
      />
      <Route
        path="/player/progress"
        element={
          <PlayerRoute>
            <Progress />
          </PlayerRoute>
        }
      />
      <Route
        path="/player/team-matches"
        element={
          <PlayerRoute>
            <TeamMatches />
          </PlayerRoute>
        }
      />
      <Route
        path="/player/training-plan"
        element={
          <PlayerRoute>
            <TrainingPlan />
          </PlayerRoute>
        }
      />
      {/* Recruiter */}
      <Route
        path="/recruiter/dashboard"
        element={
          <RecruiterRoute>
            <RecruiterDashboard />
          </RecruiterRoute>
        }
      />
      <Route
        path="/recruiter/players"
        element={
          <RecruiterRoute>
            <RecruiterPlayers />
          </RecruiterRoute>
        }
      />
      <Route
        path="/recruiter/recommendations"
        element={
          <RecruiterRoute>
            <Recommendations />
          </RecruiterRoute>
        }
      />
      <Route
        path="/recruiter/shortlist"
        element={
          <RecruiterRoute>
            <Shortlist />
          </RecruiterRoute>
        }
      />
      <Route
        path="/recruiter/messages"
        element={
          <RecruiterRoute>
            <RecruiterMessages />
          </RecruiterRoute>
        }
      />
      <Route
        path="/recruiter/reports"
        element={
          <RecruiterRoute>
            <RecruiterReports />
          </RecruiterRoute>
        }
      />
      <Route
        path="/recruiter/recruiter-presets"
        element={
          <RecruiterRoute>
            <RecruiterPresets />
          </RecruiterRoute>
        }
      />
      <Route
        path="/recruiter/messages/:otherId"
        element={
          <RecruiterRoute>
            <Chat role="recruiter" />
          </RecruiterRoute>
        }
      />
      {/* Admin */}
      <Route
        path="/user/:id/profile"
        element={
          <SharedRoute>
            <UserProfile />
          </SharedRoute>
        }
      />
      <Route
        path="/admin/player-registration/:id"
        element={
          <AdminRoute>
            <PendingUsers />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/dashboard"
        element={
          <AdminRoute>
            <AdminDashboard />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/manage-users"
        element={
          <AdminRoute>
            <ManageUsers />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/user-registrations"
        element={
          <AdminRoute>
            <UserRegistrations />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/activity-log"
        element={
          <AdminRoute>
            <ActivityLog />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <AdminRoute>
            <AdminReports />
          </AdminRoute>
        }
      />
      <Route 
      path="/admin/media/pending"
       element=
       {<AdminMediaApproval />}
       />
      <Route
        path="/admin/match-approvals"
        element={
          <AdminRoute>
            <MatchResults />
          </AdminRoute>
        }
      />
      <Route 
      path="*" 
      element={
      <Navigate to="/" replace/>
      } 
      />
      <Route path="/coach/reports" 
      element=
      {<CoachReports />} />
    </Routes>
  );
}
