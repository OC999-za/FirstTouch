import {
  LayoutDashboard,
  Users,
  Trophy,
  TrendingUp,
  CalendarDays,
  Dumbbell,
  Flag,
  MessageSquare,
  UserPlus,
  FileText,
  User,
  Activity,
  Sparkles,
  ListChecks,
  Settings2,
  ShieldCheck,
  History,
} from "lucide-react";

export const navigation = {
  coach: [
    {
      label: "Overview",
      items: [
        { label: "Dashboard", path: "/coach/dashboard", icon: LayoutDashboard, color: "text-sky-400" },
      ],
    },
    {
      label: "Team",
      items: [
        { label: "Team Data", path: "/coach/team-data", icon: Users, color: "text-indigo-400" },
        { label: "Register Player", path: "/coach/register-player", icon: UserPlus, color: "text-violet-400" },
      ],
    },
    {
      label: "Matches",
      items: [
        { label: "Match Results", path: "/coach/match-results", icon: Trophy, color: "text-amber-400" },
      ],
    },
    {
      label: "Development",
      items: [
        { label: "Development", path: "/coach/development", icon: TrendingUp, color: "text-emerald-400" },
        { label: "Training Schedule", path: "/coach/training-schedule", icon: CalendarDays, color: "text-cyan-400" },
        { label: "Training Drills", path: "/coach/training-drills", icon: Dumbbell, color: "text-orange-400" },
        { label: "Progress Checkpoints", path: "/coach/progress-checkpoints", icon: Flag, color: "text-rose-400" },
      ],
    },
    {
      label: "Communication",
      items: [
        { label: "Message Recruiter", path: "/coach/message-recruiter", icon: MessageSquare, color: "text-blue-400" },
      ],
    },
    {
      label: "Reports",
      items: [
        { label: "Reports", path: "/coach/reports", icon: FileText, color: "text-slate-400" },
      ],
    },
  ],

  player: [
    {
      label: "Overview",
      items: [
        { label: "Dashboard", path: "/player/dashboard", icon: LayoutDashboard, color: "text-sky-400" },
        { label: "Profile", path: "/player/profile", icon: User, color: "text-indigo-400" },
      ],
    },
    {
      label: "Performance",
      items: [
        { label: "Performance", path: "/player/performance", icon: Activity, color: "text-red-400" },
        { label: "Progress", path: "/player/progress", icon: TrendingUp, color: "text-emerald-400" },
      ],
    },
    {
      label: "Matches & Training",
      items: [
        { label: "Team Matches", path: "/player/team-matches", icon: Trophy, color: "text-amber-400" },
        { label: "Training Plan", path: "/player/training-plan", icon: Dumbbell, color: "text-orange-400" },
      ],
    },
  ],

  recruiter: [
    {
      label: "Overview",
      items: [
        { label: "Dashboard", path: "/recruiter/dashboard", icon: LayoutDashboard, color: "text-sky-400" },
      ],
    },
    {
      label: "Scouting",
      items: [
        { label: "Players", path: "/recruiter/players", icon: Users, color: "text-indigo-400" },
        { label: "Recommendations", path: "/recruiter/recommendations", icon: Sparkles, color: "text-fuchsia-400" },
        { label: "Shortlist", path: "/recruiter/shortlist", icon: ListChecks, color: "text-teal-400" },
      ],
    },
    {
      label: "Communication",
      items: [
        { label: "Messages", path: "/recruiter/messages", icon: MessageSquare, color: "text-blue-400" },
      ],
    },
    {
      label: "Reports & Settings",
      items: [
        { label: "Reports", path: "/recruiter/reports", icon: FileText, color: "text-slate-400" },
        { label: "Recruiter Presets", path: "/recruiter/recruiter-presets", icon: Settings2, color: "text-zinc-400" },
      ],
    },
  ],

  admin: [
    {
      label: "Overview",
      items: [
        { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard, color: "text-sky-400" },
      ],
    },
    {
      label: "User Management",
      items: [
        { label: "Manage Users", path: "/admin/manage-users", icon: Users, color: "text-indigo-400" },
        { label: "User Registrations", path: "/admin/user-registrations", icon: UserPlus, color: "text-violet-400" },
      ],
    },
    {
      label: "Oversight",
      items: [
        { label: "Match Approvals", path: "/admin/match-approvals", icon: ShieldCheck, color: "text-emerald-400" },
        { label: "Activity Log", path: "/admin/activity-log", icon: History, color: "text-amber-400" },
      ],
    },
    {
      label: "Reports",
      items: [
        { label: "Reports", path: "/admin/reports", icon: FileText, color: "text-slate-400" },
      ],
    },
  ],
};