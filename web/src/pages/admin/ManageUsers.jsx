import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import SearchInput from "@/components/common/SearchInput";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getAllUsers,
  toggleUserStatus,
  updateUserRole,
} from "@/services/adminService";
import { Loader2, CheckCircle2, XCircle, ChevronLeft, ChevronRight } from "lucide-react";
import ConfirmDialog from "@/components/common/ConfirmDialog";

export default function ManageUsers() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [actionInProgress, setActionInProgress] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  // ── Inline confirmation state ──
  const [confirmToggleId, setConfirmToggleId] = useState(null);
  const [confirmRoleChange, setConfirmRoleChange] = useState(null);

  // ── Pagination ──
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 20;

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await getAllUsers();
      console.log("📦 Raw response:", response);

      const mapUser = (u) => ({
        id: u.id || u.UserID,
        name: u.name || `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Unnamed User',
        email: u.email || '',
        role: u.role || 'Unknown',
        isActive: u.isActive === true || u.isActive === 1,
      });

      let userArray = null;
      if (response?.users && Array.isArray(response.users)) {
        userArray = response.users;
      } else if (response?.data && Array.isArray(response.data)) {
        userArray = response.data;
      } else if (Array.isArray(response)) {
        userArray = response;
      }

      if (userArray) {
        const mappedUsers = userArray.map(mapUser);
        setUsers(mappedUsers);
        setError(null);
      } else {
        console.error("Unexpected response structure:", response);
        setError("Failed to load users: unexpected response format.");
      }
    } catch (err) {
      console.error("Error fetching users:", err);
      setError("Unable to fetch users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // ── Toggle status (with inline confirmation) ──
  const requestToggleStatus = (userId) => {
    setConfirmToggleId(userId);
  };

  const cancelToggle = () => {
    setConfirmToggleId(null);
  };

  const handleToggleStatus = async (userId, currentStatus) => {
    setActionInProgress(userId);
    setConfirmToggleId(null);
    try {
      await toggleUserStatus(userId, !currentStatus);
      await fetchUsers();
      showMessage('success', `User ${currentStatus ? 'deactivated' : 'activated'} successfully.`);
    } catch (err) {
      console.error(err);
      showMessage('error', 'Failed to update user status.');
    } finally {
      setActionInProgress(null);
    }
  };

  // ── Change role ──
  const handleChangeRole = async (userId, newRole) => {
    setConfirmRoleChange(null);
    setActionInProgress(userId);
    try {
      await updateUserRole(userId, newRole);
      await fetchUsers();
      showMessage('success', `User role updated to ${newRole}.`);
    } catch (err) {
      console.error(err);
      showMessage('error', 'Failed to update role.');
    } finally {
      setActionInProgress(null);
    }
  };

  // ── Filter and paginate ──
  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.role.toLowerCase().includes(search.toLowerCase())
  );

  const indexOfLastUser = currentPage * usersPerPage;
  const indexOfFirstUser = indexOfLastUser - usersPerPage;
  const currentUsers = filtered.slice(indexOfFirstUser, indexOfLastUser);
  const totalPages = Math.ceil(filtered.length / usersPerPage);

  const goToPage = (page) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
  };

  return (
    <AppLayout role="admin" title="Manage Users">
      <div className="space-y-6">
        {/* ── Inline message banner ── */}
        {message.text && (
          <div className={`p-3 mb-4 text-sm border rounded-md ${
            message.type === 'success'
              ? 'border-green-200 bg-green-50 text-green-700'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}>
            {message.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 inline mr-2" />
            ) : (
              <XCircle className="w-4 h-4 inline mr-2" />
            )}
            {message.text}
          </div>
        )}

        <Card>
          <CardHeader className="gap-4 md:flex-row md:items-center md:justify-between">
            <CardTitle>Users</CardTitle>
            <SearchInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users..."
            />
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : error ? (
              <div className="py-8 text-center text-destructive">{error}</div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.name}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          <select
                            value={user.role}
                            onChange={(e) =>
                              setConfirmRoleChange({ userId: user.id, newRole: e.target.value })
                            }
                            className="border rounded px-2 py-1 text-sm"
                            disabled={actionInProgress === user.id}
                          >
                            <option value="Admin">Admin</option>
                            <option value="Coach">Coach</option>
                            <option value="Recruiter">Recruiter</option>
                            <option value="Player">Player</option>
                          </select>
                        </TableCell>
                        <TableCell>
                          <Badge variant={user.isActive ? "default" : "destructive"}>
                            {user.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {confirmToggleId === user.id ? (
                              <div className="flex items-center gap-2 p-2 border border-yellow-200 bg-yellow-50 rounded">
                                <span className="text-sm text-yellow-800">
                                  {user.isActive ? 'Deactivate' : 'Activate'} this user?
                                </span>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => handleToggleStatus(user.id, user.isActive)}
                                  disabled={actionInProgress === user.id}
                                >
                                  Yes
                                </Button>
                                <Button size="sm" variant="outline" onClick={cancelToggle}>
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => requestToggleStatus(user.id)}
                                  disabled={actionInProgress === user.id}
                                >
                                  {actionInProgress === user.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : user.isActive ? (
                                    <XCircle className="w-4 h-4" />
                                  ) : (
                                    <CheckCircle2 className="w-4 h-4" />
                                  )}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="default"
                                  onClick={() => {
                                    if (user.role.toLowerCase() === "player") {
                                      navigate(`/player/${user.id}/profile`);
                                    } else {
                                      navigate(`/user/${user.id}/profile`);
                                    }
                                  }}
                                >
                                  View Profile
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filtered.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                          No users match your search.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>

                {/* ── Pagination ── */}
                {filtered.length > 0 && (
                  <div className="flex items-center justify-between pt-4 border-t border-border">
                    <div className="text-sm text-muted-foreground">
                      Showing {indexOfFirstUser + 1}–{Math.min(indexOfLastUser, filtered.length)} of {filtered.length} users
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => goToPage(currentPage - 1)}
                        disabled={currentPage === 1}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      <span className="text-sm">
                        Page {currentPage} of {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => goToPage(currentPage + 1)}
                        disabled={currentPage === totalPages}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmRoleChange != null}
        onOpenChange={(open) => !open && setConfirmRoleChange(null)}
        title="Change user role?"
        description={
          confirmRoleChange
            ? `Change this user's role to ${confirmRoleChange.newRole}?`
            : ""
        }
        confirmLabel="Change Role"
        variant="default"
        onConfirm={() =>
          handleChangeRole(confirmRoleChange.userId, confirmRoleChange.newRole)
        }
      />
    </AppLayout>
  );
}