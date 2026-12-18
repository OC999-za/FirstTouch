import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
//import { mockPendingPlayers } from "@/data/mockPendingPlayers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { Input } from "@/components/ui/input";
import {
  Clock,
  CheckCircle2,
  XCircle,
  Users,
  ChevronRight,
  Trophy,
  UserCheck,
  Shield,
  User,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";


const ROLE_TABS = ["All", "Coaches", "Recruiters", "Admins", "Players"];
const STATUS_TABS = ["Pending", "Approved", "Rejected"];

const STATUS_VARIANT = {
  pending: "secondary",
  approved: "default",
  rejected: "destructive",
};

const STATUS_ICON = {
  pending: <Clock className="w-4 h-4" />,
  approved: <CheckCircle2 className="w-4 h-4" />,
  rejected: <XCircle className="w-4 h-4" />,
};

const ROLE_ICON = {
  coach: <Trophy className="w-4 h-4 text-muted-foreground" />,
  recruiter: <UserCheck className="w-4 h-4 text-muted-foreground" />,
  admin: <Shield className="w-4 h-4 text-muted-foreground" />,
  player: <Users className="w-4 h-4 text-muted-foreground" />,
};

const REJECTION_LABELS = {
  age: "Age : Too young or too old",
  school: "School : Not in DBE / DataFirst database",
  duplicate: "Duplicate : Record already exists",
};

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-ZA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function UserRegistrations() {
  const navigate = useNavigate();
  const toast = useToast();

  const [roleTab, setRoleTab] = useState("All");
  const [statusTab, setStatusTab] = useState("Pending");
  const [search, setSearch] = useState("");
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const fetchRegistrations = async () => {
    try {
      const data = await api.get("/admin/registrations");

      setRegistrations(data);

    } catch (error) {
      console.error(error);
      setError("Failed to load registrations.");
    }finally {
      setLoading(false);
    }
  };

const approveRegistration = async (id) => {
  try {
    await api.put(`/admin/registrations/${id}/approve`);

    setRegistrations((prev) =>
      prev.map((user) =>
        user.UserID === id
          ? { ...user, registrationStatus: "Approved" }
          : user
      )
    );

  } catch (err) {
    console.error(err);
    toast.error("Failed to approve registration.");
  }
};

const rejectRegistration = async (id) => {
  try {
    await api.put(`/admin/registrations/${id}/reject`);

    setRegistrations((prev) =>
      prev.map((user) =>
        user.UserID === id
          ? { ...user, registrationStatus: "Rejected" }
          : user
      )
    );

  } catch (err) {
    console.error(err);
    toast.error("Failed to reject registration.");
  }
};

  const filtered = useMemo(() => {
    return registrations.filter((user) => {
      const roleMatch =
        roleTab === "All" ||
        (roleTab === "Coaches" && user.role === "Coach") ||
        (roleTab === "Recruiters" && user.role === "Recruiter") ||
        (roleTab === "Admins" && user.role === "Admin") ||
        (roleTab === "Players" && user.role === "Player");

      const statusMatch =
        user.registrationStatus === statusTab;

      const searchMatch =
        user.fullName.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase()) ||
        user.role.toLowerCase().includes(search.toLowerCase());

      return roleMatch && statusMatch && searchMatch;
    });
  }, [registrations, roleTab, statusTab, search]);

  const counts = {
    total: registrations.length,

    pending: registrations.filter(
      (u) => u.registrationStatus === "Pending"
    ).length,

    approved: registrations.filter(
      (u) => u.registrationStatus === "Approved"
    ).length,

    rejected: registrations.filter(
      (u) => u.registrationStatus === "Rejected"
    ).length,

    coaches: registrations.filter(
      (u) => u.role === "Coach"
    ).length,

    recruiters: registrations.filter(
      (u) => u.role === "Recruiter"
    ).length,

    admins: registrations.filter(
      (u) => u.role === "Admin"
    ).length,

    players: registrations.filter(
      (u) => u.role === "Player"
    ).length,
  };


  if (loading) {
    return (
      <AppLayout role="admin" title="User Registrations">
        <div className="p-6">Loading registrations...</div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout role="admin" title="User Registrations">
        <div className="p-6 text-red-500">{error}</div>
      </AppLayout>
    );
  }

  return (
    <AppLayout role="admin" title="User Registrations">
      <div className="space-y-6">
        {/*<section>
          <h2 className="text-2xl font-bold tracking-tight">
            Player Registrations
          </h2>
          <p className="text-muted-foreground">
            Review player submissions from coaches. Approve or reject based on
            age, school, and duplicate checks.
          </p>
        </section>*/}

        {/* Summary stat cards */}
        <section className="grid gap-4 md:grid-cols-4">
          {[
            {
              label: "Total",
              value: counts.total,
              icon: <Users className="w-5 h-5" />,
            },
            {
              label: "Pending",
              value: counts.pending,
              icon: <Clock className="w-5 h-5" />,
            },
            {
              label: "Approved",
              value: counts.approved,
              icon: <CheckCircle2 className="w-5 h-5" />,
            },
            {
              label: "Rejected",
              value: counts.rejected,
              icon: <XCircle className="w-5 h-5" />,
            },
          ].map((s) => (
            <Card key={s.label} className="transition-all hover:shadow-md hover:border-primary/30">
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                  <p className="text-3xl font-bold">{s.value}</p>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-muted">{s.icon}</div>
              </CardContent>
            </Card>
          ))}
        </section>

        {/* Role filter */}
        <div className="flex flex-wrap gap-2">
          {ROLE_TABS.map((tab) => {
            const countMap = {
              All: counts.total,
              Coaches: counts.coaches,
              Recruiters: counts.recruiters,
              Admins: counts.admins,
              Players: counts.players,
            };

            return (
              <button
                key={tab}
                onClick={() => setRoleTab(tab)}
                className={`h-9 px-4 text-sm font-semibold border rounded-md transition-colors ${
                  roleTab === tab
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {tab}
                <span className="ml-2 text-xs opacity-70">
                  ({countMap[tab]})
                </span>
              </button>
            );
          })}
        </div>

      {/* Status filter */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => {
          const countMap = {
            Pending: counts.pending,
            Approved: counts.approved,
            Rejected: counts.rejected,
          };

          return (
            <button
              key={tab}
              onClick={() => setStatusTab(tab)}
              className={`h-8 px-3 text-xs font-semibold rounded-md border transition-colors ${
                statusTab === tab
                  ? "bg-foreground text-background border-foreground"
                  : "bg-background text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {tab}
              <span className="ml-1 opacity-70">
                ({countMap[tab]})
              </span>
            </button>
          );
        })}
      </div>

      <div className="max-w-md">
        <Input
          placeholder="Search by name, email or role..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

        {/* Registration cards */}
        <section className="grid gap-4">
          {filtered.length === 0 && (
            <div className="py-16 text-center">
              <Users className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-40" />
              <p className="text-muted-foreground">
                No matching registrations found.
              </p>
            </div>
          )}

        {filtered.map((user) => (
          <Card
            key={user.UserID}
            className="overflow-hidden transition-all hover:border-primary/40 hover:shadow-md"
          >
            <CardContent className="p-0">

              <div className="flex items-start justify-between gap-4 p-5">

                <div className="flex items-start flex-1 gap-4">

                  {/* Role icon */}
                <div className="w-12 h-12 rounded-full overflow-hidden bg-muted flex items-center justify-center shrink-0">
                  {user.playerImageURL ? (
                    <img
                      src={`http://localhost:5000/${user.playerImageURL}`}
                      alt={user.fullName}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <User className="w-6 h-6 text-muted-foreground" />
                  )}
                </div>

                  <div className="flex-1">

                    <div className="flex flex-wrap items-center gap-2">

                      <h3 className="font-semibold text-base">
                        {user.fullName}
                      </h3>

                      <Badge
                        variant="outline"
                        className="capitalize"
                      >
                        {user.role}
                      </Badge>

                    </div>

                    <p className="mt-1 text-sm text-muted-foreground">
                      {user.email}
                    </p>

                    <p className="mt-1 text-sm text-muted-foreground">

                      {user.role === "Player" &&
                        `${user.primaryPosition || "No Position"} • ${
                          user.teamName || "No Team"
                        }`}

                      {user.role === "Coach" &&
                        `Coach • ${user.schoolName || "No School"}`}

                      {user.role === "Recruiter" &&
                        `Recruiter • ${user.organisation || "No Organisation"}`}

                      {user.role === "Admin" &&
                        "Administrator"}

                    </p>

                    <div className="flex flex-wrap gap-4 mt-3 text-xs text-muted-foreground">

                      <span>
                        Submitted by{" "}
                        {user.submittedBy || "Self Registered"}
                      </span>

                      <span>
                        {formatDate(user.submittedAt)}
                      </span>

                    </div>

                  </div>

                </div>

                <div className="flex flex-col items-end gap-3">

                  <Badge
                    variant={
                      STATUS_VARIANT[
                        user.registrationStatus.toLowerCase()
                      ]
                    }
                  >
                    <span className="flex items-center gap-1">

                      {
                        STATUS_ICON[
                          user.registrationStatus.toLowerCase()
                        ]
                      }

                      {user.registrationStatus}

                    </span>
                  </Badge>

                    {user.role === "Player" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          navigate(`/admin/player-registration/${user.UserID}`)
                        }
                      >
                        Review
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    ) : (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => approveRegistration(user.UserID)}
                          disabled={user.registrationStatus !== "Pending"}
                        >
                          Approve
                        </Button>

                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => rejectRegistration(user.UserID)}
                          disabled={user.registrationStatus !== "Pending"}
                        >
                          Reject
                        </Button>
                      </div>
                    )}

                </div>

              </div>

            </CardContent>
          </Card>
        ))}
        </section>
      </div>
    </AppLayout>
  );
}