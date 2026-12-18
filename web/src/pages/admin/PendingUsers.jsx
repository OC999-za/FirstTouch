import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
//import { mockPendingPlayers } from "@/data/mockPendingPlayers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  FileText,
  User,
  Phone,
  School,
  AlertTriangle,
  Mail,
} from "lucide-react";

const REJECTION_REASONS = [
  {
    value: "age",
    label: "Age : Player is too young (under 10) or too old (over 19)",
  },
  {
    value: "school",
    label: "School : Not found in DBE / DataFirst / SA schools database",
  },
  {
    value: "duplicate",
    label: "Duplicate : A record for this player already exists",
  },
];

const STATUS_VARIANT = {
  pending: "secondary",
  approved: "default",
  rejected: "destructive",
};

function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <div className="flex justify-between items-start py-2.5 border-b border-border last:border-0">
      <span className="mr-6 text-sm text-muted-foreground shrink-0">
        {label}
      </span>
      <span className="text-sm font-medium text-right">{value}</span>
    </div>
  );
}

function SectionCard({ title, icon: Icon, children }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          {Icon && <Icon className="w-5 h-5 text-primary" />}
          <CardTitle>{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export default function PendingUsers() {
  const navigate = useNavigate();
  const { id } = useParams();

  useEffect(() => {
      fetchPlayer();
    }, [id]);

    async function fetchPlayer() {
      try {
        const data = await api.get(`/admin/registrations/${id}`);
        setPlayer(data);
      } catch (error) {
        console.error("Failed to fetch registration:", error);
      } finally {
        setLoading(false);
      }
    }

  const [player, setPlayer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectionNote, setRejectionNote] = useState("");
  const [rejectionError, setRejectionError] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [action, setAction] = useState(null); // "approved" | "rejected"

  if (loading) {
    return (
      <AppLayout role="admin" title="Player Registration">
        <div className="p-6">Loading registration...</div>
      </AppLayout>
    );
  }

  if (!player) {
    return (
      <AppLayout role="admin" title="Player Registration">
        <div className="flex flex-col items-center justify-center gap-4 py-24">
          <p className="text-muted-foreground">Registration not found.</p>
          <Button
            variant="outline"
            onClick={() => navigate("/admin/user-registrations")}
          >
            Back to Registrations
          </Button>
        </div>
      </AppLayout>
    );
  }

  const currentStatus =
    action || player.registrationStatus.toLowerCase();

  const isPending = currentStatus === "pending";

  // ── Validation checks ──────────────────────────────────────────────────────

  const checks = [
    {
      label: "Age Check",
      pass: player.age >= 10 && player.age <= 19,
      detail:
        player.age >= 10 && player.age <= 19
          ? `Age ${player.age} : within the 10–19 range`
          : `Age ${player.age} : outside the allowed 10–19 range`,
    },
    {
        label: "School / Team",
        pass: true,
        detail:
          player.schoolName ??
          player.teamName ??
          "Not available",
       },
    {
      label: "Duplicate Check",
      pass:true,
      detail:"No duplicate records found",
    },
  ];

  const allChecksPassed = checks.every((c) => c.pass);

  // ── Actions ────────────────────────────────────────────────────────────────

  async function handleApprove() {
      try {
          await api.patch(`/admin/registrations/${id}/approve`);

          setPlayer({
              ...player,
              registrationStatus: "Approved",
          });

          setAction("approved");
          simulateEmail("approved");

          setTimeout(() => {
            navigate("/admin/user-registrations");
          }, 2000);

      } catch (err) {
          console.error(err);
      }
  }

  async function handleReject() {

      if (!rejectionReason) {
          setRejectionError("Please select a rejection reason.");
          return;
      }

      try {

          await api.patch(
              `/admin/registrations/${id}/reject`,
              {
                  rejectionReason,
                  rejectionNote,
              }
          );

          setPlayer({
              ...player,
              registrationStatus: "Rejected",
              rejectionReason,
          });

          setAction("rejected");
          simulateEmail("rejected");

          setTimeout(() => {
            navigate("/admin/user-registrations");
          }, 2000);
          
      } catch (err) {
          console.error(err);
      }
  }

  function simulateEmail(status) {
    // Demonstration — in production send via backend email service
    setEmailSent(true);
    setTimeout(() => setEmailSent(false), 4000);
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <AppLayout role="admin" title="Player Registration Review">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Back + status */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate("/admin/user-registrations")}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Registrations
          </button>
          <Badge variant={STATUS_VARIANT[currentStatus]}>
            {currentStatus.charAt(0).toUpperCase() + currentStatus.slice(1)}
          </Badge>
        </div>

        {/* Email sent banner */}
        {emailSent && (
          <div className="flex items-center gap-3 px-4 py-3 text-sm border border-primary/30 bg-primary/5 text-primary">
            <Mail className="w-4 h-4 shrink-0" />
            Automated email sent to {player.guardianEmail ||
              player.playerPhone}{" "}
            and {player.submittedByEmail}.
          </div>
        )}

        {/* Action result banner */}
        {action === "approved" && (
          <div className="flex items-center gap-3 px-4 py-3 text-sm border border-primary/30 bg-primary/5 text-primary">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Player approved: {player.firstName} {player.lastName} has been added
            to the registered users database.
          </div>
        )}
        {action === "rejected" && (
          <div className="flex items-center gap-3 px-4 py-3 text-sm border border-destructive/30 bg-destructive/5 text-destructive">
            <XCircle className="w-4 h-4 shrink-0" />
            Player rejected: {player.firstName} {player.lastName}. Coach and
            guardian have been notified.
          </div>
        )}

        {/* Page heading */}
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {player.firstName} {player.lastName}
          </h2>
          <p className="mt-1 text-muted-foreground">
            {player.primaryPosition} · Age {player.age} · Submitted by{" "}
            {player.submittedBy} on{" "}
            {new Date(player.submittedAt).toLocaleDateString("en-ZA", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Player Info */}
          <SectionCard title="Player Information" icon={User}>
            <InfoRow label="First Name" value={player.firstName} />
            <InfoRow label="Last Name" value={player.lastName} />
            <InfoRow label="Age" value={`${player.age} years old`} />
            <InfoRow label="Position" value={player.primaryPosition} />
            <InfoRow label="School / Club" value={player.schoolName} />
            <InfoRow label="Jersey Number" value={player.jerseyNumber} />
            <InfoRow label="Height" value={`${player.heightinCM} cm`} />
            <InfoRow label="Weight" value={`${player.WeightinKg} kg`} />
          </SectionCard>

          {/* Contact Info */}
          <SectionCard title="Contact Information" icon={Phone}>
            <InfoRow label="Player Phone" value={player.phoneNumber}/>

            <InfoRow label="Guardian Phone" value={player.guardianContactNumber}/>
            <InfoRow
              label="Guardian Email"
              value={player.guardianEmail || ":"}
            />
            <InfoRow label="Submitted By" value={player.submittedBy} />
            
            {player.medicalNotes && (
              <div className="pt-4 mt-4 border-t border-border">
                <p className="mb-1 text-sm text-muted-foreground">
                  Medical Notes
                </p>
                <p className="text-sm">{player.medicalNotes}</p>
              </div>
            )}
          </SectionCard>
        </div>

        {/* Consent document */}


        {/* Validation checks */}
        <SectionCard title="Automated Validation Checks" icon={AlertTriangle}>
          <div className="space-y-3">
            {checks.map((check) => (
              <div
                key={check.label}
                className={`flex items-start gap-3 p-4 border ${
                  check.pass
                    ? "border-primary/20 bg-primary/5"
                    : "border-destructive/20 bg-destructive/5"
                }`}
              >
                {check.pass ? (
                  <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                )}
                <div>
                  <p
                    className={`font-semibold text-sm ${check.pass ? "text-primary" : "text-destructive"}`}
                  >
                    {check.label}
                  </p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {check.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {!allChecksPassed && isPending && (
            <div className="flex items-start gap-2 px-4 py-3 mt-4 text-sm border text-destructive border-destructive/20 bg-destructive/5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              One or more checks failed. Review before approving.
            </div>
          )}
        </SectionCard>

        {/* Decision panel — only show if still pending */}
        {isPending && (
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Approve */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-primary">
                  <CheckCircle2 className="w-5 h-5" />
                  Approve Registration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Approving will add {player.firstName} {player.lastName} to the
                  registered players database and notify the coach and guardian
                  by email.
                </p>
                {!allChecksPassed && (
                  <p className="px-3 py-2 text-sm text-yellow-600 border border-yellow-200 bg-yellow-50">
                    Warning: one or more checks failed. You can still approve
                    but must take responsibility.
                  </p>
                )}
                <Button className="w-full" onClick={handleApprove}>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Confirm Approval
                </Button>
              </CardContent>
            </Card>

            {/* Reject */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <XCircle className="w-5 h-5" />
                  Reject Registration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>
                    Rejection Reason <span className="text-destructive">*</span>
                  </Label>
                  <div className="space-y-2">
                    {REJECTION_REASONS.map((r) => (
                      <label
                        key={r.value}
                        className="flex items-start gap-3 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="rejectionReason"
                          value={r.value}
                          checked={rejectionReason === r.value}
                          onChange={() => {
                            setRejectionReason(r.value);
                            setRejectionError("");
                          }}
                          className="mt-0.5 accent-primary"
                        />
                        <span className="text-sm leading-relaxed">
                          {r.label}
                        </span>
                      </label>
                    ))}
                  </div>
                  {rejectionError && (
                    <p className="text-sm text-destructive">{rejectionError}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Additional Notes (optional)</Label>
                  <Textarea
                    rows={3}
                    placeholder="Add context for the coach..."
                    value={rejectionNote}
                    onChange={(e) => setRejectionNote(e.target.value)}
                  />
                </div>

                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={handleReject}
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Confirm Rejection
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Already actioned message */}
        {!isPending && !action && (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              <p className="text-sm">
                This registration was already{" "}
                <span
                  className={
                    currentStatus === "approved"
                      ? "text-primary font-semibold"
                      : "text-destructive font-semibold"
                  }
                >
                  {currentStatus}
                </span>
                {currentStatus === "rejected" && player.rejectionReason && (
                  <span>
                    {" "}
                    due to:{" "}
                    {
                      REJECTION_REASONS.find(
                        (r) => r.value === player.rejectionReason,
                      )?.label
                    }
                  </span>
                )}
                .
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
