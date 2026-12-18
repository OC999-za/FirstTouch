import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/context/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, CheckCircle2, Pencil, Loader2, XCircle } from "lucide-react";
import { api } from "@/lib/api";

const ROLE_LABELS = {
  admin: "Administrator",
  coach: "Coach",
  recruiter: "Recruiter",
  player: "Player",
};

function getInitials(user) {
  if (!user) return "?";
  if (user.firstName && user.lastName)
    return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
  if (user.name) {
    const parts = user.name.trim().split(" ");
    return parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : parts[0][0].toUpperCase();
  }
  return "?";
}

function getDisplayName(user) {
  if (!user) return "";
  if (user.firstName && user.lastName) return `${user.firstName} ${user.lastName}`;
  return user.name || "";
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-border last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{value || "—"}</span>
    </div>
  );
}

export default function UserProfile() {
  const navigate = useNavigate();
  const { id } = useParams();          // get ID from URL
  const { currentUser } = useAuth();

  // ── State ──
  const [profileUser, setProfileUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
  });

  // ── Fetch user by ID, or fallback to currentUser ──
  useEffect(() => {
    const fetchUser = async () => {
      try {
        setLoading(true);
        let userData;
        if (id) {
          const response = await api.get(`/users/${id}`);
          userData = response.user;      // response shape: { success, user }
        } else {
          userData = currentUser;
        }
        if (!userData) {
          setError("User not found.");
        } else {
          setProfileUser(userData);
          setForm({
            firstName: userData.firstName || "",
            lastName: userData.lastName || "",
            email: userData.email || "",
            phoneNumber: userData.phoneNumber || "",
          });
          setError(null);
        }
      } catch (err) {
        console.error("Failed to fetch user:", err);
        setError("Failed to load user profile.");
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [id, currentUser]);

  // ── Password change state & handlers (unchanged) ──
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const [changingPasswordMode, setChangingPasswordMode] = useState(false);

  function handleChange(e) {
    const { id, value } = e.target;
    setForm((prev) => ({ ...prev, [id]: value }));
  }

  function handlePasswordChange(e) {
    const { id, value } = e.target;
    setPasswordForm((prev) => ({ ...prev, [id]: value }));
  }

  async function handleChangePassword() {
    // ... same as before, unchanged
    setPasswordMessage("");
    const { currentPassword, newPassword, confirmPassword } = passwordForm;
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordMessage("Please fill in all password fields.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMessage("New passwords do not match.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordMessage("New password must be at least 8 characters.");
      return;
    }
    try {
      setChangingPassword(true);
      const response = await api.put("/users/change-password", {
        currentPassword,
        newPassword,
      });
      setPasswordMessage(response.message || "Password changed successfully.");
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setTimeout(() => {
        setChangingPasswordMode(false);
        setPasswordMessage("");
      }, 2000);
    } catch (error) {
      console.error("Change password failed:", error);
      setPasswordMessage(error.message || "Failed to change password.");
    } finally {
      setChangingPassword(false);
    }
  }

  function handleSave() {
    // Placeholder for profile update
    setSaved(true);
    setEditing(false);
    setTimeout(() => setSaved(false), 3000);
  }

  // ── Loading / Error ──
  if (loading) {
    return (
      <AppLayout role="admin" title="User Profile">
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  if (error || !profileUser) {
    return (
      <AppLayout role="admin" title="User Profile">
        <div className="text-center py-12">
          <XCircle className="w-12 h-12 mx-auto text-destructive mb-4" />
          <p className="text-destructive">{error || "User not found."}</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate(-1)}>
            Go Back
          </Button>
        </div>
      </AppLayout>
    );
  }

  const role = profileUser.role?.toLowerCase() || "player";
  const initials = getInitials(profileUser);
  const displayName = getDisplayName(profileUser);
  const memberSince = profileUser.createdAt
    ? new Date(profileUser.createdAt).toLocaleDateString("en-ZA", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "—";

  const isOwnProfile = !id || (currentUser?.UserID === profileUser.UserID);

  return (
    <AppLayout role="admin" title={isOwnProfile ? "My Profile" : "User Profile"}>
      <div className="max-w-2xl mx-auto space-y-5">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {saved && (
          <div className="flex items-center gap-2 px-4 py-3 text-sm border border-primary/30 bg-primary/5 text-primary">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Profile updated successfully.
          </div>
        )}

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-5">
              <div className="flex items-center justify-center w-20 h-20 text-2xl font-bold rounded-full bg-primary text-primary-foreground shrink-0">
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-2xl font-bold tracking-tight truncate">
                  {displayName}
                </h2>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary" className="capitalize">
                    {ROLE_LABELS[role] || role}
                  </Badge>
                  {profileUser.isVerified && (
                    <Badge variant="default">Verified</Badge>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {profileUser.email}
                </p>
              </div>

              {isOwnProfile && (
                <Button
                  variant={editing ? "default" : "outline"}
                  size="sm"
                  onClick={() => setEditing((v) => !v)}
                >
                  <Pencil className="w-4 h-4 mr-2" />
                  {editing ? "Cancel" : "Edit Profile"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account Details</CardTitle>
          </CardHeader>
          <CardContent>
            {editing && isOwnProfile ? (
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      value={form.firstName}
                      onChange={handleChange}
                      placeholder="First name"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      value={form.lastName}
                      onChange={handleChange}
                      placeholder="Last name"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phoneNumber">Phone Number</Label>
                  <Input
                    id="phoneNumber"
                    value={form.phoneNumber}
                    onChange={handleChange}
                    placeholder="+27 82 123 4567"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <Button variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                  <Button onClick={handleSave}>Save Changes</Button>
                </div>
              </div>
            ) : (
              <div>
                <InfoRow label="First Name" value={profileUser.firstName} />
                <InfoRow label="Last Name" value={profileUser.lastName} />
                <InfoRow label="Email" value={profileUser.email} />
                <InfoRow label="Phone" value={profileUser.phoneNumber || "Not set"} />
                <InfoRow label="Role" value={ROLE_LABELS[role] || role} />
                <InfoRow label="Member Since" value={memberSince} />
                <InfoRow label="Account Status" value={profileUser.isActive ? "Active" : "Inactive"} />
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Security card – only for own profile ── */}
        {isOwnProfile && (
          <Card>
            <CardHeader>
              <CardTitle>Security</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!changingPasswordMode ? (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Password</p>
                    <p className="text-xs text-muted-foreground">
                      Keep your account secure by using a strong password.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setChangingPasswordMode(true);
                      setPasswordMessage("");
                    }}
                  >
                    Change Password
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium">Change Password</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Enter your current password and choose a new password.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="currentPassword">Current Password</Label>
                    <Input
                      id="currentPassword"
                      type="password"
                      value={passwordForm.currentPassword}
                      onChange={handlePasswordChange}
                      placeholder="Enter current password"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="newPassword">New Password</Label>
                    <Input
                      id="newPassword"
                      type="password"
                      value={passwordForm.newPassword}
                      onChange={handlePasswordChange}
                      placeholder="Enter new password"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="confirmPassword">Confirm New Password</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={passwordForm.confirmPassword}
                      onChange={handlePasswordChange}
                      placeholder="Confirm new password"
                    />
                    {passwordForm.confirmPassword && (
                      <p
                        className={
                          passwordForm.newPassword === passwordForm.confirmPassword
                            ? "text-sm text-green-600"
                            : "text-sm text-red-600"
                        }
                      >
                        {passwordForm.newPassword === passwordForm.confirmPassword
                          ? "Passwords match"
                          : "Passwords do not match"}
                      </p>
                    )}
                  </div>
                  {passwordMessage && (
                    <div className="text-sm text-muted-foreground">{passwordMessage}</div>
                  )}
                  <div className="flex justify-end gap-3 pt-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setChangingPasswordMode(false);
                        setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
                        setPasswordMessage("");
                      }}
                    >
                      Cancel
                    </Button>
                    <Button onClick={handleChangePassword} disabled={changingPassword}>
                      {changingPassword ? "Changing..." : "Update Password"}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}