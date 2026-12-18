export const adminUsers = [
  {
    id: 1,
    name: "Coach Mokoena",
    email: "coach.mokoena@firsttouch.co.za",
    role: "Coach",
    status: "Active",
  },
  {
    id: 2,
    name: "Sipho Dlamini",
    email: "sipho@firsttouch.co.za",
    role: "Player",
    status: "Active",
  },
  {
    id: 3,
    name: "Jordan Williams",
    email: "jordan@capetownfc.co.za",
    role: "Recruiter",
    status: "Active",
  },
  {
    id: 4,
    name: "Aiden Naidoo",
    email: "aiden@firsttouch.co.za",
    role: "Player",
    status: "Suspended",
  },
];

export const userRegistrations = [
  {
    id: 1,
    name: "Thando Khumalo",
    email: "thando@academy.co.za",
    requestedRole: "Coach",
    organisation: "Johannesburg Youth Academy",
    status: "Pending",
  },
  {
    id: 2,
    name: "Michael Adams",
    email: "michael@scouts.co.za",
    requestedRole: "Recruiter",
    organisation: "Cape United",
    status: "Pending",
  },
  {
    id: 3,
    name: "Neo Molefe",
    email: "neo@firsttouch.co.za",
    requestedRole: "Player",
    organisation: "First Touch Academy",
    status: "Pending",
  },
];

export const adminActivity = [
  {
    title: "New coach registration",
    description: "Coach Mokoena requested access to the platform.",
    status: "Pending",
  },
  {
    title: "Recruiter account approved",
    description: "Cape Town FC recruiter account was approved.",
    status: "Completed",
  },
  {
    title: "Player profile flagged",
    description: "A player profile needs verification.",
    status: "Review",
  },
];

export const activityLogs = [
  {
    id: 1,
    action: "Recruiter account approved",
    user: "Admin",
    time: "10 minutes ago",
    type: "User Management",
  },
  {
    id: 2,
    action: "Player profile updated",
    user: "Coach Mokoena",
    time: "1 hour ago",
    type: "Player Data",
  },
  {
    id: 3,
    action: "Report exported",
    user: "Jordan Williams",
    time: "3 hours ago",
    type: "Reports",
  },
  {
    id: 4,
    action: "New registration submitted",
    user: "Thando Khumalo",
    time: "Yesterday",
    type: "Registration",
  },
];

export const platformHealth = [
  { label: "User accounts", value: "Stable" },
  { label: "Registrations", value: "Review needed" },
  { label: "Reports", value: "Stable" },
  { label: "Messaging", value: "Stable" },
];
