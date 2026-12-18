import { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/context/useAuth";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import RadarDots from "@/components/charts/radar-dots";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { playersApi } from "@/lib/api/players";
import { recruiterApi } from "@/lib/api/recruiterApi";
import { adminApi } from "@/lib/api/adminApi";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { useToast } from "@/context/ToastContext";
import { getMatchesForPlayer } from "@/services/matchService";
import { messageApi } from "@/lib/api/messages";
import {
  getPlayerMedia,
  uploadHighlight,
  deleteMedia,
  updateMedia,
  updateHighlightStatus,
} from "@/services/PlayerService";
import {
  MapPin,
  Shield,
  UserPlus,
  MessageSquare,
  Play,
  ArrowLeft,
  Pencil,
  ArrowRightLeft,
  FileText,
  Send,
  Loader2,
  X,
  CheckCircle2,
  XCircle,
  Trash2,
  Upload,
  Film,
  Clock,
  Save,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const API_URL = "http://localhost:5000";

// ── AdminVideoActions Component ──
function AdminVideoActions({ onApprove, onReject }) {
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectNote, setRejectNote] = useState("");

  return (
    <div className="pt-2 space-y-2 border-t border-border">
      {!showRejectForm ? (
        <div className="flex gap-2">
          <Button size="sm" onClick={onApprove}>
            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Approve
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowRejectForm(true)}
          >
            <XCircle className="w-3.5 h-3.5 mr-1.5" /> Reject
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <Textarea
            rows={2}
            placeholder="Reason for rejection (will be sent to coach)..."
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="destructive"
              onClick={() => {
                onReject(rejectNote);
                setShowRejectForm(false);
              }}
            >
              Confirm rejection
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowRejectForm(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Message Coach Modal ──
function MessageCoachModal({
  isOpen,
  onClose,
  playerName,
  coachId,
  coachName,
  playerId,
}) {
  const [message, setMessage] = useState("");
  const [subject, setSubject] = useState("");
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  const handleSend = async () => {
    if (!message.trim()) {
      setError("Please enter a message.");
      return;
    }

    try {
      setSending(true);
      setError(null);

      await messageApi.sendMessage({
        receiverId: coachId,
        playerId: playerId,
        subject: subject.trim() || `Inquiry about ${playerName}`,
        message: message.trim(),
      });

      setSuccess(true);
      setMessage("");
      setSubject("");
      setTimeout(() => {
        onClose();
        setSuccess(false);
      }, 2000);
    } catch (err) {
      console.error("Error sending message:", err);
      setError(err.message || "Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-lg border rounded-lg shadow-lg bg-background border-border">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div>
            <h3 className="text-lg font-semibold">Message Coach</h3>
            <p className="text-sm text-muted-foreground">
              Send a message to {coachName || "the coach"} about {playerName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 transition-colors rounded-md hover:bg-muted"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {success ? (
            <div className="flex items-center gap-2 px-4 py-3 text-sm text-green-700 border border-green-300 rounded-md bg-green-50">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Message sent successfully!
            </div>
          ) : (
            <>
              {error && (
                <div className="flex items-center gap-2 px-4 py-3 text-sm text-red-700 border border-red-300 rounded-md bg-red-50">
                  <XCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  placeholder={`Inquiry about ${playerName}`}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  rows={5}
                  placeholder={`Write your message to ${coachName || "the coach"} about ${playerName}...`}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>This message will be sent to the coach's inbox.</span>
                <span>{message.length}/500</span>
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 p-4 border-t border-border">
          <Button variant="outline" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button onClick={handleSend} disabled={sending || success}>
            {sending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Send Message
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Shortlist Notes Modal ──
function ShortlistNotesModal({ isOpen, onClose, playerName, onShortlist }) {
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      await onShortlist(notes);
      setSuccess(true);
      setNotes("");
      setTimeout(() => {
        onClose();
        setSuccess(false);
      }, 1500);
    } catch (err) {
      console.error("Error shortlisting with notes:", err);
      setError(err.message || "Failed to shortlist player.");
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-lg border rounded-lg shadow-lg bg-background border-border">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div>
            <h3 className="text-lg font-semibold">Shortlist Player</h3>
            <p className="text-sm text-muted-foreground">
              Add private notes about {playerName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 transition-colors rounded-md hover:bg-muted"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {success ? (
            <div className="flex items-center gap-2 px-4 py-3 text-sm text-green-700 border border-green-300 rounded-md bg-green-50">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Player shortlisted successfully!
            </div>
          ) : (
            <>
              {error && (
                <div className="flex items-center gap-2 px-4 py-3 text-sm text-red-700 border border-red-300 rounded-md bg-red-50">
                  <XCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="shortlist-notes">Notes (optional)</Label>
                <Textarea
                  id="shortlist-notes"
                  rows={4}
                  placeholder="E.g., Great speed, needs work on passing, good attitude..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  These notes are private and only visible to you.
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 p-4 border-t border-border">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving || success}>
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4 mr-2" />
                Add to Shortlist
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Transfer Card ──
const TRANSFER_STATUS_LABELS = {
  none: "No transfer request",
  requested: "Transfer requested",
  clearance_requested: "Clearance letter requested",
  clearance_uploaded: "Clearance letter uploaded, awaiting admin approval",
  approved: "Transfer approved",
  rejected: "Transfer rejected",
};

const TRANSFER_STATUS_VARIANT = {
  none: "outline",
  requested: "secondary",
  clearance_requested: "secondary",
  clearance_uploaded: "secondary",
  approved: "default",
  rejected: "destructive",
};

function TransferCard({ playerId, playerName, role, currentUser, coachId }) {
  const isRecruiter = role === "recruiter";
  const isCoach = role === "coach";
  const isAdmin = role === "admin";

  const [transfers, setTransfers] = useState([]);
  const [showInitiate, setShowInitiate] = useState(false);
  const [showClearance, setShowClearance] = useState(false);
  const [showClearancePreview, setShowClearancePreview] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [clearanceFile, setClearanceFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [sending, setSending] = useState(false);
  const clearanceRef = useRef();

  useEffect(() => {
    const fetchTransfer = async () => {
      try {
        const response = await recruiterApi.getTransferStatus(playerId);
        const data = response.data || response;
        if (data?.success) {
          setTransfers(data.transfers || []);
        } else {
          setTransfers([]);
        }
      } catch (err) {
        console.error("Error fetching transfer:", err);
        setTransfers([]);
      }
    };

    if (playerId) {
      fetchTransfer();
    }
  }, [playerId]);

  const currentRecruiterId = currentUser?.UserID || currentUser?.id;
  const myTransfer = transfers.find(
    (t) =>
      t.recruiterId === currentRecruiterId &&
      t.status !== "approved" &&
      t.status !== "rejected",
  );

  const otherTransfer = transfers.find(
    (t) =>
      t.recruiterId !== currentRecruiterId &&
      t.status !== "approved" &&
      t.status !== "rejected",
  );

  const activeTransfer =
    myTransfer || (transfers.length > 0 ? transfers[0] : null);
  const transfer = activeTransfer;
  const clearanceUrl = transfer?.clearanceLocalUrl
    ? transfer.clearanceLocalUrl.replace(/\\/g, "/").startsWith("http")
      ? transfer.clearanceLocalUrl.replace(/\\/g, "/")
      : `${API_URL}/${transfer.clearanceLocalUrl.replace(/\\/g, "/").replace(/^\/+/, "")}`
    : "";
  const status = transfer?.status || "none";
  const isMyTransfer = myTransfer !== null;

  function flashSuccess(msg) {
    setActionSuccess(msg);
    setTimeout(() => setActionSuccess(""), 3500);
  }

  const handleInitiate = async () => {
    try {
      setSending(true);

      if (myTransfer) {
        flashSuccess(
          "You already have an active transfer request for this player.",
        );
        setSending(false);
        return;
      }

      const response = await recruiterApi.initiateTransfer({
        playerId: playerId,
        playerName: playerName,
        coachId: coachId,
        notes: `Transfer request for ${playerName}`,
      });

      const data = response.data || response;

      if (data?.success) {
        const updatedResponse = await recruiterApi.getTransferStatus(playerId);
        const updatedData = updatedResponse.data || updatedResponse;
        if (updatedData?.success) {
          setTransfers(updatedData.transfers || []);
        }

        setShowInitiate(false);
        flashSuccess(
          `Transfer request sent to the coach. They will be notified to upload a clearance letter.`,
        );
      } else {
        flashSuccess(data?.message || "Failed to initiate transfer");
      }
    } catch (err) {
      console.error("Error initiating transfer:", err);
      flashSuccess(err.message || "Failed to initiate transfer");
    } finally {
      setSending(false);
    }
  };

  function handleClearanceFile(f) {
    setFileError("");
    if (!f) return;
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/jpg"];
    if (!allowed.includes(f.type)) {
      setFileError("Please upload a PDF, JPG or PNG file.");
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setFileError("File must be under 10MB.");
      return;
    }
    setClearanceFile(f);
  }

  const handleUploadClearance = async () => {
    if (!clearanceFile) {
      setFileError("Please select a file.");
      return;
    }

    try {
      setSending(true);
      setFileError("");

      const transferId = transfer?.TransferID || transfer?.id;
      if (!transferId) {
        setFileError("Transfer ID not found. Please refresh and try again.");
        setSending(false);
        return;
      }

      const response = await recruiterApi.uploadClearance(
        transferId,
        clearanceFile,
      );
      const data = response.data || response;

      if (data?.success) {
        const updatedResponse = await recruiterApi.getTransferStatus(playerId);
        const updatedData = updatedResponse.data || updatedResponse;
        if (updatedData?.success) {
          setTransfers(updatedData.transfers || []);
        }

        setClearanceFile(null);
        setShowClearance(false);
        flashSuccess(
          "Clearance letter uploaded successfully. The admin has been notified to review the transfer.",
        );
      } else {
        setFileError(data?.message || "Failed to upload clearance letter");
      }
    } catch (err) {
      console.error("Error uploading clearance:", err);
      setFileError(err.message || "Failed to upload clearance letter");
    } finally {
      setSending(false);
    }
  };

  const handleApprove = async () => {
    try {
      setSending(true);

      const transferId = transfer?.TransferID || transfer?.id;
      if (!transferId) {
        flashSuccess("Transfer ID not found. Please refresh and try again.");
        setSending(false);
        return;
      }

      const response = await recruiterApi.approveTransfer(transferId);
      const data = response.data || response;

      if (data?.success) {
        const updatedResponse = await recruiterApi.getTransferStatus(playerId);
        const updatedData = updatedResponse.data || updatedResponse;
        if (updatedData?.success) {
          setTransfers(updatedData.transfers || []);
        }

        flashSuccess(
          `Transfer approved. ${playerName} is now cleared to transfer.`,
        );
      } else {
        flashSuccess(data?.message || "Failed to approve transfer");
      }
    } catch (err) {
      console.error("Error approving transfer:", err);
      flashSuccess(err.message || "Failed to approve transfer");
    } finally {
      setSending(false);
    }
  };

  const handleReject = async () => {
    try {
      setSending(true);

      const transferId = transfer?.TransferID || transfer?.id;
      if (!transferId) {
        flashSuccess("Transfer ID not found. Please refresh and try again.");
        setSending(false);
        return;
      }

      const response = await recruiterApi.rejectTransfer(
        transferId,
        rejectNote,
      );
      const data = response.data || response;

      if (data?.success) {
        const updatedResponse = await recruiterApi.getTransferStatus(playerId);
        const updatedData = updatedResponse.data || updatedResponse;
        if (updatedData?.success) {
          setTransfers(updatedData.transfers || []);
        }

        setShowReject(false);
        setRejectNote("");
        flashSuccess(
          "Transfer rejected. The coach and recruiter have been notified.",
        );
      } else {
        flashSuccess(data?.message || "Failed to reject transfer");
      }
    } catch (err) {
      console.error("Error rejecting transfer:", err);
      flashSuccess(err.message || "Failed to reject transfer");
    } finally {
      setSending(false);
    }
  };

  const showCard = isRecruiter || isAdmin || (isCoach && status !== "none");

  if (!showCard) return null;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-primary" />
            <CardTitle>Transfer</CardTitle>
          </div>
          {status !== "none" && (
            <Badge variant={TRANSFER_STATUS_VARIANT[status]}>
              {status === "clearance_uploaded"
                ? "Pending review"
                : status === "approved"
                  ? "Approved"
                  : status === "rejected"
                    ? "Rejected"
                    : "In progress"}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {actionSuccess && (
          <div className="flex items-center gap-2 px-4 py-3 text-sm border border-primary/30 bg-primary/5 text-primary">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {actionSuccess}
          </div>
        )}

        {isRecruiter && otherTransfer && !myTransfer && (
          <div className="px-4 py-3 text-sm text-yellow-700 border border-yellow-200 rounded-md bg-yellow-50">
            <p className="font-medium">Transfer in progress</p>
            <p className="mt-1 text-xs">
              Another recruiter has already initiated a transfer for this
              player. You can still initiate your own transfer request.
            </p>
          </div>
        )}

        {status !== "none" && (
          <div className="p-4 space-y-2 text-sm border border-border bg-muted/20">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <span className="font-medium">
                {TRANSFER_STATUS_LABELS[status]}
              </span>
            </div>
            {transfer?.recruiterName && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Requested by</span>
                <span className="font-medium">
                  {transfer.recruiterName} · {transfer.recruiterOrg}
                  {isMyTransfer && " (You)"}
                </span>
              </div>
            )}
            {transfer?.requestedAt && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Requested on</span>
                <span className="font-medium">
                  {new Date(transfer.requestedAt).toLocaleDateString("en-ZA", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
            )}
            {transfer?.clearanceFileName && (
              <div className="flex items-center justify-between pt-2 mt-2 border-t border-border">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary shrink-0" />
                  <div>
                    <p className="font-medium">{transfer.clearanceFileName}</p>
                    <p className="text-xs text-muted-foreground">
                      {transfer.clearanceFileSize} · Clearance letter
                    </p>
                  </div>
                </div>
                {transfer.clearanceLocalUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowClearancePreview(true)}
                    className="shrink-0"
                  >
                    Preview
                  </Button>
                )}
              </div>
            )}
            {status === "rejected" && transfer?.adminNote && (
              <div className="px-3 py-2 mt-2 text-xs border border-destructive/20 bg-destructive/5 text-destructive">
                Rejected: {transfer.adminNote}
              </div>
            )}
          </div>
        )}

        {isRecruiter && status === "none" && (
          <>
            {!showInitiate ? (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Initiate a transfer request for {playerName}. The coach will
                  be asked to provide a clearance letter, which will then be
                  reviewed by the platform administrator.
                </p>
                <Button
                  className="w-full"
                  onClick={() => setShowInitiate(true)}
                >
                  <ArrowRightLeft className="w-4 h-4 mr-2" />
                  Initiate Transfer
                </Button>
              </div>
            ) : (
              <div className="p-4 space-y-3 border border-border bg-muted/20">
                <p className="text-sm font-medium">Confirm transfer request</p>
                <p className="text-sm text-muted-foreground">
                  You are requesting a transfer for{" "}
                  <strong>{playerName}</strong>. The coach will be notified and
                  asked to upload a signed clearance letter.
                </p>
                <div className="flex gap-2">
                  <Button onClick={handleInitiate}>
                    <Send className="w-4 h-4 mr-2" />
                    Send request
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setShowInitiate(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {isRecruiter &&
          status !== "none" &&
          status !== "approved" &&
          status !== "rejected" && (
            <p className="text-sm text-muted-foreground">
              Your transfer request is being processed. You will be notified
              when the admin makes a decision.
            </p>
          )}

        {isRecruiter && myTransfer && status !== "none" && (
          <p className="text-sm text-muted-foreground">
            You have an active transfer request for this player. Track its
            progress above.
          </p>
        )}

        {isCoach && status === "clearance_requested" && (
          <>
            <div className="px-4 py-3 text-sm border border-primary/20 bg-primary/5">
              <p className="font-medium text-primary">
                Clearance letter requested
              </p>
              <p className="text-muted-foreground mt-0.5">
                {transfer?.recruiterName} ({transfer?.recruiterOrg}) has
                requested a transfer for {playerName}. Please upload a signed
                clearance letter to proceed.
              </p>
            </div>
            {!showClearance ? (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setShowClearance(true)}
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload clearance letter
              </Button>
            ) : (
              <div className="p-4 space-y-3 border border-border bg-muted/20">
                <p className="text-sm font-medium">Upload clearance letter</p>
                <div
                  onClick={() => clearanceRef.current?.click()}
                  className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed px-6 py-6 cursor-pointer transition-colors ${
                    clearanceFile
                      ? "border-primary/40 bg-primary/5"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <FileText className="w-5 h-5 text-muted-foreground" />
                  {clearanceFile ? (
                    <p className="text-sm font-medium text-primary">
                      {clearanceFile.name} (
                      {(clearanceFile.size / (1024 * 1024)).toFixed(1)} MB)
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Click to select clearance letter (PDF, JPG, PNG · max
                      10MB)
                    </p>
                  )}
                  <input
                    ref={clearanceRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) => handleClearanceFile(e.target.files[0])}
                  />
                </div>
                {fileError && (
                  <p className="text-sm text-destructive">{fileError}</p>
                )}
                <div className="flex gap-2">
                  <Button onClick={handleUploadClearance}>Upload letter</Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowClearance(false);
                      setClearanceFile(null);
                      setFileError("");
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {isCoach && status === "clearance_uploaded" && (
          <p className="text-sm text-muted-foreground">
            Clearance letter submitted. Awaiting admin approval.
          </p>
        )}

        {isAdmin && status === "clearance_uploaded" && (
          <div className="pt-4 space-y-3 border-t border-border">
            <p className="text-sm font-semibold">Admin Action Required</p>
            <p className="text-sm text-muted-foreground">
              A clearance letter has been uploaded for this transfer. Review the
              document above and approve or reject.
            </p>
            {!showReject ? (
              <div className="flex gap-2">
                <Button onClick={handleApprove} disabled={sending}>
                  {sending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                  )}
                  Approve transfer
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowReject(true)}
                  disabled={sending}
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Reject
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <Textarea
                  rows={2}
                  placeholder="Reason for rejection (will be sent to coach and recruiter)..."
                  value={rejectNote}
                  onChange={(e) => setRejectNote(e.target.value)}
                />
                <div className="flex gap-2">
                  <Button
                    variant="destructive"
                    onClick={handleReject}
                    disabled={sending}
                  >
                    {sending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      "Confirm rejection"
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowReject(false);
                      setRejectNote("");
                    }}
                    disabled={sending}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {isAdmin && status === "approved" && (
          <div className="flex items-center gap-2 text-sm text-primary">
            <CheckCircle2 className="w-4 h-4" />
            Transfer approved on{" "}
            {new Date(transfer?.completedAt).toLocaleDateString("en-ZA", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
            .
          </div>
        )}
      </CardContent>

      {showClearancePreview && transfer?.clearanceLocalUrl && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-md"
          onClick={() => setShowClearancePreview(false)}
        >
          <div
            className="relative w-full max-w-5xl h-[90vh] bg-background border border-border rounded-lg shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <div className="flex items-center min-w-0 gap-2">
                <FileText className="w-5 h-5 text-primary shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium truncate">
                    {transfer.clearanceFileName || "Clearance Letter"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Clearance letter preview
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowClearancePreview(false)}
                className="p-2 transition-colors rounded-md hover:bg-muted shrink-0"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="h-[calc(90vh-65px)] p-4 bg-muted/20">
              {/\.(jpg|jpeg|png)$/i.test(transfer.clearanceFileName || "") ? (
                <div className="flex items-center justify-center w-full h-full overflow-auto">
                  <img
                    src={clearanceUrl}
                    alt="Clearance letter"
                    className="object-contain max-w-full max-h-full rounded-md shadow-sm"
                  />
                </div>
              ) : (
                <iframe
                  src={clearanceUrl}
                  title="Clearance letter preview"
                  className="w-full h-full border rounded-md border-border bg-background"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

function PlayerHighlightPanel({ playerId, role }) {
  const isCoach = role === "coach";
  const isAdmin = role === "admin";
  const canUpload = isCoach;
  const toast = useToast();

  const [highlights, setHighlights] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [form, setForm] = useState({ title: "", description: "" });
  const [formErrors, setFormErrors] = useState({});
  const fileRef = useRef();
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const STATUS_VARIANT = {
    Pending: "secondary",
    Approved: "default",
    Rejected: "destructive",
  };
  const STATUS_LABEL = {
    Pending: "Pending",
    Approved: "Approved",
    Rejected: "Rejected",
  };

  const showSuccess = (msg) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(""), 10000);
  };
  const showError = (msg) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(""), 10000);
  };

  // Fixed: Single loadHighlights function with useCallback
  const loadHighlights = useCallback(async () => {
    try {
      const response = await getPlayerMedia(playerId);
      const highlightsOnly = (response.data || []).filter(
        (video) => video.mediaType === "Highlight",
      );
      setHighlights(highlightsOnly);
    } catch (error) {
      console.error("Failed to load highlights:", error);
    }
  }, [playerId]);

  useEffect(() => {
    if (playerId) {
      loadHighlights();
    }
  }, [playerId, loadHighlights]);

  function handleFile(f) {
    setFileError("");
    if (!f) return;
    if (!f.type.startsWith("video/")) {
      setFileError("Please select a video file.");
      return;
    }
    if (f.size > 500 * 1024 * 1024) {
      setFileError("File must be under 500MB.");
      return;
    }
    setFile(f);
  }

  function validate() {
    const e = {};
    if (!form.title.trim()) e.title = "Title is required.";
    if (!editingId && !file) e.file = "Please select a video file.";
    return e;
  }

  async function handleSubmit() {
    const errors = validate();
    if (Object.keys(errors).length) {
      setFormErrors(errors);
      return;
    }

    if (editingId) {
      try {
        await updateMedia(editingId, {
          title: form.title,
          description: form.description,
        });
        await loadHighlights();
        resetForm();
        showSuccess("Highlight updated successfully.");
      } catch (error) {
        console.error("Update failed:", error);
        showError("Update failed.");
      }
      return;
    }

    if (!file) return;
    const formData = new FormData();
    formData.append("media", file);
    formData.append("title", form.title);
    formData.append("description", form.description);

    try {
      await uploadHighlight(playerId, formData);
      await loadHighlights();
      resetForm();
      showSuccess("Video uploaded successfully.");
    } catch (error) {
      console.error("Upload failed:", error);
      showError("Upload failed.");
    }
  }

  function resetForm() {
    setShowForm(false);
    setEditingId(null);
    setFile(null);
    setForm({ title: "", description: "" });
    setFormErrors({});
    if (fileRef.current) fileRef.current.value = "";
  }

  function startEdit(video) {
    setEditingId(video.id);
    setForm({ title: video.title, description: video.description || "" });
    setShowForm(true);
  }

  async function handleDelete(mediaId) {
    if (!confirmDeleteId) {
      setConfirmDeleteId(mediaId);
      return;
    }
    try {
      await deleteMedia(mediaId);
      await loadHighlights();
      showSuccess("Highlight deleted successfully.");
    } catch (error) {
      console.error("Delete failed:", error);
      showError("Delete failed.");
    } finally {
      setConfirmDeleteId(null);
    }
  }

  function cancelDelete() {
    setConfirmDeleteId(null);
  }

  async function handleAdminAction(id, action, note = "") {
    const status = action === "Approve" ? "Approved" : "Rejected";
    try {
      await updateHighlightStatus(id, { status, RejectionReason: note });
      await loadHighlights();
    } catch (error) {
      console.error("Status update failed:", error);
      toast.error("Status update failed.");
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Player Highlights</CardTitle>
          {canUpload && !showForm && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowForm(true)}
            >
              <Upload className="w-3.5 h-3.5 mr-1.5" />
              Upload highlight
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {successMessage && (
          <div className="p-3 mb-4 text-sm text-green-700 border border-green-200 rounded-md bg-green-50">
            <CheckCircle2 className="inline w-4 h-4 mr-2" />
            {successMessage}
          </div>
        )}
        {errorMessage && (
          <div className="p-3 mb-4 text-sm text-red-700 border border-red-200 rounded-md bg-red-50">
            <XCircle className="inline w-4 h-4 mr-2" />
            {errorMessage}
          </div>
        )}

        {showForm && canUpload && (
          <div className="p-4 space-y-4 border border-border bg-muted/20">
            <p className="text-sm font-medium">
              {editingId ? "Edit highlight details" : "Upload player highlight"}
            </p>
            {!editingId && (
              <div className="space-y-1.5">
                <Label>
                  Video file <span className="text-destructive">*</span>
                </Label>
                <div
                  onClick={() => fileRef.current?.click()}
                  className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed px-6 py-6 cursor-pointer transition-colors ${
                    file
                      ? "border-primary/40 bg-primary/5"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <Film className="w-5 h-5 text-muted-foreground" />
                  {file ? (
                    <p className="text-sm font-medium text-primary">
                      {file.name} ({(file.size / (1024 * 1024)).toFixed(1)} MB)
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Click to select video (max 500MB)
                    </p>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(e) => handleFile(e.target.files[0])}
                  />
                </div>
                {fileError && (
                  <p className="text-sm text-destructive">{fileError}</p>
                )}
                {formErrors.file && (
                  <p className="text-sm text-destructive">{formErrors.file}</p>
                )}
              </div>
            )}
            <div className="space-y-1.5">
              <Label>
                Title <span className="text-destructive">*</span>
              </Label>
              <Input
                placeholder="e.g. Top 5 Goals - 2026 Season"
                value={form.title}
                onChange={(e) => {
                  setForm((p) => ({ ...p, title: e.target.value }));
                  setFormErrors((p) => ({ ...p, title: undefined }));
                }}
              />
              {formErrors.title && (
                <p className="text-sm text-destructive">{formErrors.title}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>
                Description{" "}
                <span className="text-xs text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <Textarea
                rows={2}
                placeholder="Brief description..."
                value={form.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={resetForm}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleSubmit}>
                {editingId ? "Save changes" : "Upload highlight"}
              </Button>
            </div>
          </div>
        )}

        {highlights.length === 0 && !showForm && (
          <p className="py-4 text-sm text-muted-foreground">
            No highlight videos uploaded yet.
            {canUpload && ' Click "Upload highlight" to add one.'}
          </p>
        )}

        {highlights.map((video) => (
          <div key={video.id} className="p-4 space-y-3 border border-border">
            <div className="flex items-start gap-3">
              {video.filePath ? (
                <video
                  src={`${API_URL}/uploads/${video.filePath}`}
                  controls
                  className="object-cover h-16 bg-black w-28 shrink-0"
                />
              ) : (
                <div className="flex items-center justify-center h-16 w-28 bg-muted shrink-0">
                  <Play className="w-5 h-5 text-muted-foreground" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium">{video.title}</p>
                  <Badge variant={STATUS_VARIANT[video.status] || "secondary"}>
                    {video.status === "Pending" && (
                      <Clock className="w-3 h-3 mr-1" />
                    )}
                    {video.status === "Approved" && (
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                    )}
                    {STATUS_LABEL[video.status] || video.status}
                  </Badge>
                </div>
                {video.description && (
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {video.description}
                  </p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                  Uploaded{" "}
                  {video.uploadedAt
                    ? new Date(video.uploadedAt).toLocaleDateString()
                    : "Date pending"}
                </p>
              </div>
            </div>

            {video.status === "Rejected" && video.RejectionReason && (
              <div className="px-3 py-2 text-xs border text-destructive border-destructive/20 bg-destructive/5">
                Rejected: {video.RejectionReason}
              </div>
            )}
            {confirmDeleteId === video.id && (
              <div className="flex items-center gap-3 p-3 mt-2 border border-yellow-200 rounded bg-yellow-50">
                <span className="text-sm text-yellow-800">
                  Are you sure you want to delete this highlight?
                </span>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleDelete(video.id)}
                >
                  Yes, delete
                </Button>
                <Button size="sm" variant="outline" onClick={cancelDelete}>
                  Cancel
                </Button>
              </div>
            )}
            {canUpload && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => startEdit(video)}
                >
                  <Pencil className="w-3 h-3 mr-1" /> Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleDelete(video.id)}
                >
                  <Trash2 className="w-3 h-3 mr-1" /> Remove
                </Button>
              </div>
            )}

            {isAdmin && video.status === "Pending" && (
              <AdminVideoActions
                onApprove={() => handleAdminAction(video.id, "Approve")}
                onReject={(note) => handleAdminAction(video.id, "Reject", note)}
              />
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

const TABS = ["Overview", "Match History", "Videos", "Development", "Notes"];

function RatingBadge({ rating }) {
  const color =
    rating >= 8
      ? "text-green-600 bg-green-50 border-green-200"
      : rating >= 7
        ? "text-yellow-600 bg-yellow-50 border-yellow-200"
        : "text-red-600 bg-red-50 border-red-200";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-bold border rounded-full ${color}`}
    >
      {rating}
    </span>
  );
}

function StarRating({ value, max = 5 }) {
  return (
    <span>
      {Array.from({ length: max }).map((_, i) => (
        <span
          key={i}
          className={i < value ? "text-primary" : "text-muted-foreground/30"}
        >
          ★
        </span>
      ))}
    </span>
  );
}

const ROLE_LAYOUT = {
  coach: "coach",
  player: "player",
  recruiter: "recruiter",
  admin: "admin",
};

export default function PlayerProfile() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { currentUser } = useAuth();
  const toast = useToast();

  const [playerMatches, setPlayerMatches] = useState([]);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [matchesError, setMatchesError] = useState(null);
  const [player, setPlayer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);

  const role = currentUser?.role?.toLowerCase() || "recruiter";
  const isAdmin = role === "admin";
  const isRecruiter = role === "recruiter";
  const isCoach = role === "coach";

  const [isShortlisted, setIsShortlisted] = useState(false);
  const [shortlistLoading, setShortlistLoading] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [teams, setTeams] = useState([]);

  const [showShortlistModal, setShowShortlistModal] = useState(false);

  // Player Notes State
  const [playerNotes, setPlayerNotes] = useState("");
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesSaving, setNotesSaving] = useState(false);
  const [notesError, setNotesError] = useState(null);
  const [notesSuccess, setNotesSuccess] = useState(false);

  // ── State for edit mode ──
  const [activeTab, setActiveTab] = useState("Overview");
  const [editMode, setEditMode] = useState(false);
  const [editedPlayer, setEditedPlayer] = useState({});
  const [clearingHistory, setClearingHistory] = useState(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);

  // ── State for match videos (real data) ──
  const [realMatchVideos, setRealMatchVideos] = useState([]);

  // ── Performance Metrics (real) ──
  const [performanceMetrics, setPerformanceMetrics] = useState([]);
  const [metricsLoading, setMetricsLoading] = useState(false);

  // ── Fetch teams for admin ──
  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const response = await playersApi.getTeams();
        const data = response.data || response;
        if (data?.success) {
          setTeams(data.teams || []);
        }
      } catch (err) {
        console.error("Error fetching teams:", err);
      }
    };

    if (isAdmin) {
      fetchTeams();
    }
  }, [isAdmin]);

  // ── Fetch player data ──
  useEffect(() => {
    const fetchPlayerData = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await playersApi.getProfile(id);

        if (response && response.PlayerID) {
          const playerData = {
            ...response,
            id: response.PlayerID,
            name: `${response.firstName || ""} ${response.lastName || ""}`.trim(),
            position: response.primaryPosition || "N/A",
            age: response.age || "N/A",
            team: response.teamName || "Free Agent",
            location: response.region || "Unknown",
            rating: response.overallRating || "N/A",
            height: response.heightinCM ? `${response.heightinCM} cm` : "N/A",
            weight: response.WeightinKg ? `${response.WeightinKg} kg` : "N/A",
            bio: response.playStyle || response.bio || "No bio available.",
            matchScore: 70,
            coachId: response.CoachID || null,
            coachName: response.coachName || "the coach",
            overallRating: response.overallRating || null,
            firstName: response.firstName || "",
            lastName: response.lastName || "",
            email: response.email || "",
            phoneNumber: response.phoneNumber || "",
            primaryPosition: response.primaryPosition || "N/A",
            jerseyNumber: response.jerseyNumber || null,
            heightinCM: response.heightinCM || null,
            WeightinKg: response.WeightinKg || null,
            preferredFoot: response.preferredFoot || null,
            weakfootRating: response.weakfootRating || null,
            playStyle: response.playStyle || "",
            nationality: response.nationality || "",
            teamName: response.teamName || "Free Agent",
            region: response.region || "Unknown",
            TeamID: response.TeamID || null,
            playerImageURL: response.playerImageURL || null,
            strengths: response.strengths
              ? typeof response.strengths === "string"
                ? JSON.parse(response.strengths)
                : response.strengths
              : [],
          };

          setPlayer(playerData);

          try {
            const statsResponse = await playersApi.getStats(id);
            const statsData = statsResponse.data || statsResponse;
            if (statsData?.success) {
              setStats(statsData.stats);
            }
          } catch (err) {
            console.error("Error fetching stats:", err);
          }

          setEditedPlayer(playerData);

          if (isRecruiter) {
            try {
              const shortlistResponse = await recruiterApi.getShortlist(100, 0);
              const shortlistData = shortlistResponse.data || shortlistResponse;
              if (shortlistData?.success) {
                const isShortlisted = shortlistData.players?.some(
                  (p) =>
                    p.PlayerID === playerData.PlayerID ||
                    p.id === playerData.PlayerID,
                );
                setIsShortlisted(!!isShortlisted);
              }
            } catch (err) {
              console.error("Error checking shortlist:", err);
            }
          }

          setError(null);
        } else {
          setError("Player not found");
        }
      } catch (err) {
        console.error("Error fetching player:", err);
        setError(err.message || "Failed to load player profile");
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchPlayerData();
    }
  }, [id, isRecruiter]);

  // ── Fetch player notes when Notes tab is active ──
  useEffect(() => {
    if (activeTab === "Notes" && player?.id) {
      const fetchNotes = async () => {
        try {
          setNotesLoading(true);
          setNotesError(null);
          const response = await playersApi.getPlayerNotes(player.id);
          const data = response.data || response;
          if (data?.success) {
            setPlayerNotes(data.note || "");
          } else {
            setPlayerNotes("");
          }
        } catch (err) {
          console.error("Error fetching notes:", err);
          setNotesError("Failed to load notes.");
          setPlayerNotes("");
        } finally {
          setNotesLoading(false);
        }
      };
      fetchNotes();
    }
  }, [activeTab, player?.id]);

  // ── Fetch match videos when player is loaded ──
  useEffect(() => {
    if (player?.id) {
      const fetchMatchVideos = async () => {
        try {
          const response = await getPlayerMedia(player.id);
          const matches = (response.data || []).filter(
            (v) => v.mediaType === "Match",
          );
          setRealMatchVideos(matches);
        } catch (error) {
          console.error("Failed to fetch match videos:", error);
        }
      };
      fetchMatchVideos();
    }
  }, [player?.id]);

  // ── Fetch player match history from database ──
  useEffect(() => {
    if (!player?.PlayerID) return;

    const fetchPlayerMatches = async () => {
      try {
        setMatchesLoading(true);
        setMatchesError(null);

        const response = await getMatchesForPlayer(player.PlayerID);

        const data = response?.data || response;

        if (data?.success) {
          setPlayerMatches(data.matches || []);
        } else {
          setPlayerMatches([]);
          setMatchesError(data?.message || "Failed to load player matches");
        }
      } catch (error) {
        console.error("Failed to fetch player matches:", error);
        setPlayerMatches([]);
        setMatchesError(error.message || "Failed to load player matches");
      } finally {
        setMatchesLoading(false);
      }
    };

    fetchPlayerMatches();
  }, [player?.PlayerID]);

  const chartData = performanceMetrics.map((metric) => ({
    metric: metric.label,
    value: metric.value,
  }));

  const chartConfig = {
    value: {
      label: "Rating",
      color: "var(--chart-1)",
    },
  };

  // ── Fetch performance metrics once when player loads ──
  useEffect(() => {
    if (player?.id) {
      const fetchMetrics = async () => {
        try {
          setMetricsLoading(true);
          const response = await playersApi.getPerformanceMetrics(player.id);
          if (response?.success) {
            const metricsData =
              response.data?.data?.metrics || response.data?.metrics || {};
            const excludeKeys = ["Rating", "Form", "Matches", "Consistency"];
            const filtered = Object.entries(metricsData)
              .filter(([key]) => !excludeKeys.includes(key))
              .map(([key, value]) => ({
                label: key,
                value: Math.min(Math.round(value), 99),
              }));
            setPerformanceMetrics(filtered);
          } else {
            setPerformanceMetrics([]);
          }
        } catch (err) {
          console.error("Error fetching performance metrics:", err);
          setPerformanceMetrics([]);
        } finally {
          setMetricsLoading(false);
        }
      };
      fetchMetrics();
    }
  }, [player?.id]);

  function handleFieldChange(field, value) {
    setEditedPlayer((prev) => ({ ...prev, [field]: value }));
  }

  function handleMatchClick(match) {
    navigate(`/player/${player?.id}/match/${match.MatchID}`);
  }

  const handleShortlistWithNotes = async (notes) => {
    try {
      setShortlistLoading(true);
      await recruiterApi.addToShortlist(player?.PlayerID, notes);
      setIsShortlisted(true);
    } catch (err) {
      console.error("Error adding to shortlist:", err);
      throw err;
    } finally {
      setShortlistLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      setLoading(true);
      setError(null);

      const payload = {
        firstName: editedPlayer.firstName,
        lastName: editedPlayer.lastName,
        email: editedPlayer.email,
        phoneNumber: editedPlayer.phoneNumber,
        primaryPosition: editedPlayer.primaryPosition,
        overallRating: parseFloat(editedPlayer.overallRating),
        jerseyNumber: parseInt(editedPlayer.jerseyNumber),
        heightinCM: parseFloat(editedPlayer.heightinCM),
        WeightinKg: parseFloat(editedPlayer.WeightinKg),
        preferredFoot: editedPlayer.preferredFoot,
        weakfootRating: parseInt(editedPlayer.weakfootRating),
        playStyle: editedPlayer.playStyle,
        bio: editedPlayer.bio,
        nationality: editedPlayer.nationality,
        TeamID: editedPlayer.TeamID ? parseInt(editedPlayer.TeamID) : null,
      };

      const response = await playersApi.updateProfile(player.PlayerID, payload);
      const data = response.data || response;

      if (data?.success) {
        const updatedPlayer = {
          ...data.player,
          overallRating: player.overallRating,
        };
        setPlayer(updatedPlayer);
        setEditedPlayer(updatedPlayer);
        setEditMode(false);
        toast.success("Profile updated successfully!");
      } else {
        setError(data?.message || "Failed to update profile");
      }
    } catch (err) {
      console.error("Error updating profile:", err);
      setError(err.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handleClearTransferHistory = async () => {
    setConfirmClearHistory(false);
    try {
      setClearingHistory(true);
      const data = await adminApi.clearPlayerTransferHistory(player.PlayerID);
      if (data?.success) {
        toast.success(data.message || "Transfer history cleared.");
      } else {
        toast.error(data?.message || "Failed to clear transfer history.");
      }
    } catch (err) {
      console.error("Error clearing transfer history:", err);
      toast.error(err.message || "Failed to clear transfer history.");
    } finally {
      setClearingHistory(false);
    }
  };

  const handleRemoveFromShortlist = async () => {
    try {
      setShortlistLoading(true);
      await recruiterApi.removeFromShortlist(player?.PlayerID);
      setIsShortlisted(false);
    } catch (err) {
      console.error("Error removing from shortlist:", err);
      toast.error("Failed to remove from shortlist");
    } finally {
      setShortlistLoading(false);
    }
  };

  const handleMessageCoach = () => {
    if (!player?.CoachID) {
      toast.info("Coach information not available for this player.");
      return;
    }
    navigate(`/recruiter/messages/${player.CoachID}`);
  };

  const handleSaveNote = async () => {
    try {
      setNotesSaving(true);
      setNotesError(null);
      setNotesSuccess(false);
      await playersApi.savePlayerNote(player.id, playerNotes);
      setNotesSuccess(true);
      setTimeout(() => setNotesSuccess(false), 3000);
    } catch (err) {
      console.error("Error saving note:", err);
      setNotesError("Failed to save note.");
    } finally {
      setNotesSaving(false);
    }
  };

  const displayPlayer = editMode ? editedPlayer : player;
  const displayName =
    player?.name ||
    `${player?.firstName || ""} ${player?.lastName || ""}`.trim();
  const strengths = player?.strengths || [];

  if (loading) {
    return (
      <AppLayout role={ROLE_LAYOUT[role]} title="Player Profile">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Loading profile...</span>
        </div>
      </AppLayout>
    );
  }

  if (error || !player) {
    return (
      <AppLayout role={ROLE_LAYOUT[role]} title="Player Profile">
        <div className="py-12 text-center">
          <p className="text-destructive">{error || "Player not found"}</p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => navigate(-1)}
          >
            Go Back
          </Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout role={ROLE_LAYOUT[role]} title="Player Profile">
      <div className="space-y-5">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
              <div className="flex items-start gap-5">
                <div className="w-24 h-24 overflow-hidden border-2 rounded-full border-primary/20 shrink-0">
                  <img
                    src={
                      displayPlayer.playerImageURL
                        ? `${API_URL}/${displayPlayer.playerImageURL.replace(/^\/+/, "")}`
                        : "/default-avatar.png"
                    }
                    alt={`${displayPlayer.firstName} ${displayPlayer.lastName}`}
                    className="object-cover w-full h-full"
                  />
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-3xl font-bold tracking-tight">
                      {displayPlayer.firstName} {displayPlayer.lastName}
                    </h2>
                    <Badge variant="secondary">Verified</Badge>
                    {isAdmin && (
                      <Badge variant={editMode ? "default" : "outline"}>
                        {editMode ? "Editing" : "Admin View"}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {displayPlayer.primaryPosition} · Age {displayPlayer.age} ·
                    🇿🇦 South Africa
                  </p>
                  <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Shield className="w-4 h-4" />{" "}
                      {displayPlayer.teamName || "Free Agent"}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4" />{" "}
                      {displayPlayer.region || "Unknown"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mt-4 md:grid-cols-4">
                    {[
                      {
                        label: "Height",
                        field: "heightinCM",
                        value: player.heightinCM
                          ? `${player.heightinCM} cm`
                          : "N/A",
                        type: "number",
                      },
                      {
                        label: "Weight",
                        field: "WeightinKg",
                        value: player.WeightinKg
                          ? `${player.WeightinKg} kg`
                          : "N/A",
                        type: "number",
                      },
                      {
                        label: "Preferred Foot",
                        field: "preferredFoot",
                        value: player.preferredFoot || "N/A",
                        type: "select",
                        options: ["LEFT", "RIGHT", "BOTH"],
                      },
                      {
                        label: "Jersey",
                        field: "jerseyNumber",
                        value: player.jerseyNumber || "N/A",
                        type: "number",
                      },
                      {
                        label: "Weak Foot Rating",
                        field: "weakfootRating",
                        value: player.weakfootRating || "N/A",
                        type: "number",
                      },
                      {
                        label: "Position",
                        field: "primaryPosition",
                        value: player.primaryPosition || "N/A",
                        type: "select",
                        options: [
                          "ST",
                          "LW",
                          "RW",
                          "CAM",
                          "CM",
                          "CDM",
                          "CB",
                          "LB",
                          "RB",
                          "GK",
                        ],
                      },
                      {
                        label: "Nationality",
                        field: "nationality",
                        value: player.nationality || "N/A",
                        type: "text",
                      },
                      {
                        label: "Team",
                        field: "TeamID",
                        value: player.teamName || "Free Agent",
                        type: "select",
                        options: teams.map((t) => ({
                          value: t.TeamID,
                          label: t.teamName,
                        })),
                      },
                    ].map((attr) => (
                      <div key={attr.label}>
                        <p className="mb-1 text-xs font-semibold tracking-wide uppercase text-muted-foreground">
                          {attr.label}
                        </p>
                        {editMode && isAdmin && attr.field ? (
                          attr.type === "select" ? (
                            <select
                              value={editedPlayer[attr.field] || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (attr.field === "TeamID") {
                                  handleFieldChange(
                                    attr.field,
                                    val ? parseInt(val) : null,
                                  );
                                } else {
                                  handleFieldChange(attr.field, val);
                                }
                              }}
                              className="w-full px-2 py-1 text-sm border rounded-md border-input bg-background"
                            >
                              <option value="">Select...</option>
                              {Array.isArray(attr.options) &&
                              attr.options.length > 0 ? (
                                attr.options.map((opt) => {
                                  const optValue =
                                    typeof opt === "object" ? opt.value : opt;
                                  const optLabel =
                                    typeof opt === "object" ? opt.label : opt;
                                  return (
                                    <option key={optValue} value={optValue}>
                                      {optLabel}
                                    </option>
                                  );
                                })
                              ) : (
                                <option value="" disabled>
                                  Loading...
                                </option>
                              )}
                            </select>
                          ) : (
                            <Input
                              type={attr.type || "text"}
                              value={editedPlayer[attr.field] || ""}
                              onChange={(e) =>
                                handleFieldChange(attr.field, e.target.value)
                              }
                              className="h-8 text-sm"
                              placeholder={`Enter ${attr.label}`}
                            />
                          )
                        ) : (
                          <p className="text-sm font-medium">{attr.value}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  {strengths.length > 0 && (
                    <div className="mt-3">
                      <p className="mb-1 text-xs font-semibold tracking-wide uppercase text-muted-foreground">
                        Strengths
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {strengths.map((strength, index) => (
                          <Badge
                            key={index}
                            variant="secondary"
                            className="text-xs"
                          >
                            {strength}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3 min-w-45">
                <div className="p-4 border border-border bg-muted/30">
                  <p className="mb-1 text-xs font-semibold tracking-wide uppercase text-muted-foreground">
                    Overall Rating
                  </p>
                  <p className="text-4xl font-bold tracking-tight text-primary">
                    {displayPlayer.overallRating ?? "N/A"}
                    <span className="text-base font-normal text-muted-foreground">
                      /10
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Calculated automatically from recorded match performances
                  </p>
                </div>

                {isAdmin && (
                  <>
                    {editMode ? (
                      <div className="flex flex-col gap-2">
                        <Button
                          className="w-full"
                          onClick={handleSaveProfile}
                          disabled={loading}
                        >
                          {loading ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 mr-2" />
                          )}
                          Save Changes
                        </Button>
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => {
                            setEditMode(false);
                            setEditedPlayer(player);
                          }}
                          disabled={loading}
                        >
                          <X className="w-4 h-4 mr-2" />
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => setEditMode(true)}
                      >
                        <Pencil className="w-4 h-4 mr-2" />
                        Edit Profile
                      </Button>
                    )}

                    <button
                      type="button"
                      onClick={() => setConfirmClearHistory(true)}
                      disabled={clearingHistory}
                      title="Clear transfer history"
                      className="self-end p-1 opacity-30 transition-opacity hover:opacity-100 disabled:opacity-10 text-muted-foreground"
                    >
                      {clearingHistory ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      <span className="sr-only">Clear transfer history</span>
                    </button>
                  </>
                )}

                {isRecruiter && (
                  <>
                    {isShortlisted ? (
                      <Button
                        variant="outline"
                        className="w-full text-red-600 border-red-200 hover:text-red-700 hover:bg-red-50"
                        onClick={handleRemoveFromShortlist}
                        disabled={shortlistLoading}
                      >
                        {shortlistLoading ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4 mr-2" />
                        )}
                        Remove from Shortlist
                      </Button>
                    ) : (
                      <Button
                        className="w-full"
                        onClick={() => setShowShortlistModal(true)}
                        disabled={shortlistLoading}
                      >
                        {shortlistLoading ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <UserPlus className="w-4 h-4 mr-2" />
                        )}
                        Add to Shortlist
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={handleMessageCoach}
                      disabled={!player?.coachId}
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Message Coach
                    </Button>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-4 mt-6 border-t border-border">
              {TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`h-9 px-4 text-sm font-semibold border transition-colors ${
                    activeTab === tab
                      ? "bg-primary/5 text-primary border-primary/30"
                      : "bg-background text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

      

        <MessageCoachModal
          isOpen={showMessageModal}
          onClose={() => setShowMessageModal(false)}
          playerName={displayName}
          coachId={player?.coachId}
          coachName={player?.coachName || "the coach"}
          playerId={player?.PlayerID || player?.id}
        />

        <ShortlistNotesModal
          isOpen={showShortlistModal}
          onClose={() => setShowShortlistModal(false)}
          playerName={displayName}
          onShortlist={handleShortlistWithNotes}
        />

        {activeTab === "Overview" && (
          <div className="grid gap-5 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>About {displayName.split(" ")[0]}</CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {player.bio ||
                    player.playStyle ||
                    "A talented player with great potential."}
                </p>

                <div className="space-y-2 text-sm">
                  {[
                    { label: "Work rate", value: "High / Medium" },
                    {
                      label: "Weak foot",
                      value: <StarRating value={player.weakfootRating || 3} />,
                    },
                    { label: "Skill moves", value: <StarRating value={4} /> },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between pb-2 border-b border-border last:border-0"
                    >
                      <span className="text-muted-foreground">{row.label}</span>
                      <strong>{row.value}</strong>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pb-2 border-b border-border">
                    <span className="text-muted-foreground">
                      Preferred foot
                    </span>
                    <strong>{player.preferredFoot || "N/A"}</strong>
                  </div>

                  <div className="flex items-center justify-between pb-2 border-b border-border">
                    <span className="text-muted-foreground">Weak foot</span>
                    <strong>
                      {player.weakfootRating ? (
                        <StarRating value={Number(player.weakfootRating)} />
                      ) : (
                        "N/A"
                      )}
                    </strong>
                  </div>

                  <div className="flex items-center justify-between pb-2 border-b border-border">
                    <span className="text-muted-foreground">Position</span>
                    <strong>{player.primaryPosition || "N/A"}</strong>
                  </div>

                  <div className="flex items-center justify-between pb-2 border-b border-border">
                    <span className="text-muted-foreground">Play style</span>
                    <strong className="max-w-[60%] text-right">
                      {player.playStyle || "N/A"}
                    </strong>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Nationality</span>
                    <strong>{player.nationality || "N/A"}</strong>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Season Stats (2026)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {stats ? (
                    <>
                      <div className="p-3 border bg-muted/40 border-border">
                        <p className="text-2xl font-bold">{stats.matches}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Matches
                        </p>
                      </div>
                      <div className="p-3 border bg-muted/40 border-border">
                        <p className="text-2xl font-bold">{stats.goals}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Goals
                        </p>
                      </div>
                      <div className="p-3 border bg-muted/40 border-border">
                        <p className="text-2xl font-bold">{stats.assists}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Assists
                        </p>
                      </div>
                      <div className="p-3 border bg-muted/40 border-border">
                        <p className="text-2xl font-bold">
                          {stats.averageRating || "N/A"}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Avg Rating
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="col-span-2 py-4 text-center text-muted-foreground">
                      Loading stats...
                    </div>
                  )}
                </div>

                {/* The Radar Chart - now the only visualization of metrics */}
                {chartData.length > 0 && (
                  <div className="pt-2">
                    <RadarDots
                      data={chartData}
                      config={chartConfig}
                      dataKey="value"
                      nameKey="metric"
                      title="Performance Radar"
                      description="Key attribute breakdown"
                      footer={`Overall: ${player.overallRating || "N/A"}`}
                    />
                  </div>
                )}

                <p className="pt-3 text-xs border-t text-muted-foreground border-border">
                  Based on all recorded match performances.
                </p>
              </CardContent>
            </Card>

            <PlayerHighlightPanel
              playerId={player.id || player.PlayerID}
              role={role}
            />
          </div>
        )}

        {activeTab === "Match History" && (
          <Card>
            <CardHeader>
              <CardTitle>Past Matches</CardTitle>
            </CardHeader>

            <CardContent>
              {matchesLoading ? (
                <div className="flex items-center justify-center py-8 text-muted-foreground">
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Loading match history...
                </div>
              ) : matchesError ? (
                <div className="py-8 text-center text-destructive">
                  {matchesError}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Opponent</TableHead>
                      <TableHead>Competition</TableHead>
                      <TableHead>Pos</TableHead>
                      <TableHead>Min</TableHead>
                      <TableHead>Result</TableHead>
                      <TableHead>Rating</TableHead>
                      <TableHead>G</TableHead>
                      <TableHead>A</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {playerMatches.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={10}
                          className="py-8 text-center text-muted-foreground"
                        >
                          No matches recorded for {displayName.split(" ")[0]}{" "}
                          yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      playerMatches.map((match) => {
                        const performance = match.playerPerformance || {};

                        const result =
                          match.resultType === "WIN"
                            ? `W ${match.teamScore}-${match.opponentScore}`
                            : match.resultType === "DRAW"
                              ? `D ${match.teamScore}-${match.opponentScore}`
                              : `L ${match.teamScore}-${match.opponentScore}`;

                        return (
                          <TableRow
                            key={match.MatchID}
                            className="cursor-pointer hover:bg-muted/40"
                            onClick={() => handleMatchClick(match)}
                          >
                            <TableCell className="text-muted-foreground">
                              {match.matchDate
                                ? new Date(match.matchDate).toLocaleDateString(
                                    "en-ZA",
                                    {
                                      day: "2-digit",
                                      month: "short",
                                      year: "numeric",
                                    },
                                  )
                                : "N/A"}
                            </TableCell>

                            <TableCell className="font-medium">
                              {match.opponentName || "Unknown"}
                            </TableCell>

                            <TableCell className="text-muted-foreground">
                              {match.competition || "N/A"}
                            </TableCell>

                            <TableCell>
                              {performance.position || "N/A"}
                            </TableCell>

                            <TableCell>
                              {performance.minutesPlayed ?? 0}'
                            </TableCell>

                            <TableCell>
                              <span
                                className={`font-semibold ${
                                  match.resultType === "WIN"
                                    ? "text-primary"
                                    : match.resultType === "DRAW"
                                      ? "text-yellow-600"
                                      : "text-destructive"
                                }`}
                              >
                                {result}
                              </span>
                            </TableCell>

                            <TableCell>
                              <RatingBadge rating={performance.rating ?? 0} />
                            </TableCell>

                            <TableCell className="font-semibold">
                              {performance.goals ?? 0}
                            </TableCell>

                            <TableCell className="font-semibold">
                              {performance.assists ?? 0}
                            </TableCell>

                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Play className="w-4 h-4 text-muted-foreground" />
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === "Videos" && (
          <div className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle>Match Videos</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Full match footage from games {displayName.split(" ")[0]}{" "}
                  featured in.
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                {realMatchVideos.length === 0 && (
                  <p className="py-4 text-sm text-muted-foreground">
                    No match videos uploaded yet.
                  </p>
                )}
                {realMatchVideos.map((video) => (
                  <div
                    key={video.id}
                    className="flex items-center gap-3 p-3 transition-colors border cursor-pointer border-border hover:bg-muted/30"
                  >
                    {video.filePath ? (
                      <video
                        src={`${API_URL}/uploads/${video.filePath}`}
                        className="object-cover w-20 h-12 bg-black shrink-0"
                        controls
                      />
                    ) : (
                      <div className="flex items-center justify-center w-20 h-12 bg-linear-to-br from-primary/40 to-primary shrink-0">
                        <Play className="w-5 h-5 text-white fill-white" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {video.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Match footage
                      </p>
                    </div>
                    <Badge
                      variant={
                        video.status === "Approved"
                          ? "default"
                          : video.status === "Rejected"
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {video.status === "Pending"
                        ? "Pending"
                        : video.status === "Approved"
                          ? "Approved"
                          : "Rejected"}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            <PlayerHighlightPanel
              playerId={player.id || player.PlayerID}
              role={role}
            />
          </div>
        )}

        {activeTab === "Development" && (
          <Card>
            <CardHeader>
              <CardTitle>Performance Metrics</CardTitle>
              <p className="text-sm text-muted-foreground">
                Calculated from match performances.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {metricsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  <span className="ml-3 text-muted-foreground">
                    Loading metrics...
                  </span>
                </div>
              ) : performanceMetrics.length > 0 ? (
                performanceMetrics.map((metric) => (
                  <div key={metric.label}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-medium">{metric.label}</span>
                      <span className="text-muted-foreground">
                        {metric.value}/100
                      </span>
                    </div>
                    <Progress value={metric.value} />
                  </div>
                ))
              ) : (
                <p className="py-8 text-center text-muted-foreground">
                  No performance data available yet.
                </p>
              )}
              {performanceMetrics.length > 0 && (
                <p className="pt-2 text-xs border-t text-muted-foreground border-border">
                  Based on all recorded match performances.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === "Notes" && (
          <Card>
            <CardHeader>
              <CardTitle>Notes about {displayName}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {isRecruiter || isCoach
                  ? "Add your private notes about this player. Only you can see them."
                  : "Notes are available for recruiters and coaches."}
              </p>
            </CardHeader>
            <CardContent>
              {isRecruiter || isCoach ? (
                <div className="space-y-4">
                  {notesError && (
                    <div className="px-4 py-3 text-sm text-red-700 border border-red-300 rounded-md bg-red-50">
                      {notesError}
                    </div>
                  )}
                  {notesSuccess && (
                    <div className="px-4 py-3 text-sm text-green-700 border border-green-300 rounded-md bg-green-50">
                      <CheckCircle2 className="inline w-4 h-4 mr-2" />
                      Note saved successfully.
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="player-note">Your note</Label>
                    <Textarea
                      id="player-note"
                      rows={6}
                      placeholder="Write your observations, feedback, or anything you want to remember about this player..."
                      value={playerNotes}
                      onChange={(e) => setPlayerNotes(e.target.value)}
                      disabled={notesLoading}
                      className="resize-y"
                    />
                    <p className="text-xs text-muted-foreground">
                      This note is private and will only be visible to you.
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      onClick={handleSaveNote}
                      disabled={notesSaving || notesLoading}
                    >
                      {notesSaving ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Save Note
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="py-4 text-sm text-muted-foreground">
                  You do not have permission to add notes for this player.
                </p>
              )}
            </CardContent>
          </Card>
        )}
        
          <TransferCard
          playerId={player.id || player.PlayerID}
          playerName={displayName}
          role={role}
          currentUser={currentUser}
          coachId={player.CoachID || player.coachId}
        />

      </div>

      <ConfirmDialog
        open={confirmClearHistory}
        onOpenChange={setConfirmClearHistory}
        title="Clear transfer history?"
        description={`This permanently deletes all transfer history and team interests for ${displayName}. This cannot be undone.`}
        confirmLabel="Clear History"
        onConfirm={handleClearTransferHistory}
      />
    </AppLayout>
  );
}
