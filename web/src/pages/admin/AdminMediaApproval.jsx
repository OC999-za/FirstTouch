import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/context/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, CheckCircle2, XCircle, Clock, Film, User, Calendar } from "lucide-react";


const API_URL = "http://localhost:5000/api";

export default function AdminMediaApproval() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [pendingMedia, setPendingMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionInProgress, setActionInProgress] = useState(null);
  const [rejectNotes, setRejectNotes] = useState({});

  // ── State for inline messages ──
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  //const [processingId, setProcessingId] = useState(null); // to disable buttons
  const [actionMessage, setActionMessage] = useState({ type: '', text: '' });
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmAction, setConfirmAction] = useState({ mediaId: null, type: null }); // type: 'approve' or 'reject'
  const showSuccess = (msg) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(""), 10000);
  };
  const showError = (msg) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(""), 10000);
  };
  const requestApprove = (mediaId) => {
  setConfirmAction({ mediaId, type: 'approve' });
};

const requestReject = (mediaId) => {
  // Check if reason is filled before asking
  const reason = rejectNotes[mediaId]?.trim();
  if (!reason) {
    setActionMessage({ type: 'error', text: 'Please provide a rejection reason.' });
    setTimeout(() => setActionMessage({ type: '', text: '' }), 4000);
    return;
  }
  setConfirmAction({ mediaId, type: 'reject' });
};

const cancelConfirm = () => {
  setConfirmAction({ mediaId: null, type: null });
};

  useEffect(() => {
    fetchPendingMedia();
  }, []);

  const fetchPendingMedia = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("firsttouch_token");
      const response = await axios.get(`${API_URL}/media/pending`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPendingMedia(response.data.data || []);
    } catch (error) {
     setActionMessage({ type: 'error', text: 'Could not load pending videos.' });
      setTimeout(() => setActionMessage({ type: '', text: '' }), 4000);
    } finally {
      setLoading(false);
    }
  };

const handleApprove = async (mediaId) => {
  setActionInProgress(mediaId);
  setActionLoading(true);
  try {
    const token = localStorage.getItem("firsttouch_token");
    await axios.put(
      `${API_URL}/media/approve/${mediaId}`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );
    setPendingMedia((prev) => prev.filter((m) => m.MediaID !== mediaId));
    setActionMessage({ type: 'success', text: 'Video approved successfully.' });
    setTimeout(() => setActionMessage({ type: '', text: '' }), 3000);
  } catch (error) {
    console.error("Approval failed:", error);
    setActionMessage({ type: 'error', text: 'Failed to approve video.' });
    setTimeout(() => setActionMessage({ type: '', text: '' }), 4000);
  } finally {
    setActionInProgress(null);
    setActionLoading(false);
    setConfirmAction({ mediaId: null, type: null }); // clear confirmation
  }
};

const handleReject = async (mediaId) => {
  const reason = rejectNotes[mediaId]?.trim();
  if (!reason) {
    setActionMessage({ type: 'error', text: 'Please provide a rejection reason.' });
    setTimeout(() => setActionMessage({ type: '', text: '' }), 4000);
    return;
  }
  setActionInProgress(mediaId);
  setActionLoading(true);
  try {
    const token = localStorage.getItem("firsttouch_token");
    await axios.put(
      `${API_URL}/media/reject/${mediaId}`,
      { reason },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    setPendingMedia((prev) => prev.filter((m) => m.MediaID !== mediaId));
    setActionMessage({ type: 'success', text: 'Video rejected successfully.' });
    setTimeout(() => setActionMessage({ type: '', text: '' }), 3000);
    setRejectNotes((prev) => {
      const newNotes = { ...prev };
      delete newNotes[mediaId];
      return newNotes;
    });
  } catch (error) {
    console.error("Rejection failed:", error);
    setActionMessage({ type: 'error', text: 'Failed to reject video.' });
    setTimeout(() => setActionMessage({ type: '', text: '' }), 4000);
  } finally {
    setActionInProgress(null);
    setActionLoading(false);
    setConfirmAction({ mediaId: null, type: null });
  }
};

  const updateRejectNote = (mediaId, value) => {
    setRejectNotes((prev) => ({ ...prev, [mediaId]: value }));
  };

  const getPlayerNames = (media) => {
    if (media.players && media.players.length > 0) {
      return media.players.map((p) => `${p.firstName} ${p.lastName}`).join(", ");
    }
   return "No players linked";
  };

 

  return (
    <AppLayout role="admin" title="Pending Video Approvals">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Pending Video Approvals</h1>
            <p className="text-muted-foreground">
              Review and approve or reject uploaded videos (highlights and match footage).
            </p>
          </div>
          <Badge variant="secondary" className="px-4 py-2 text-sm">
            {pendingMedia.length} pending
          </Badge>
        </div>
        {/* ── Success/Error messages ── */}
          {successMessage && (
            <div className="p-3 mb-4 text-sm border border-green-200 bg-green-50 text-green-700 rounded-md">
              <CheckCircle2 className="w-4 h-4 inline mr-2" />
              {successMessage}
            </div>
          )}
          {errorMessage && (
            <div className="p-3 mb-4 text-sm border border-red-200 bg-red-50 text-red-700 rounded-md">
              <XCircle className="w-4 h-4 inline mr-2" />
              {errorMessage}
            </div>
          )}
          {actionMessage.text && (
              <div className={`p-3 mb-4 text-sm border rounded-md ${
                actionMessage.type === 'success'
                  ? 'border-green-200 bg-green-50 text-green-700'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}>
                {actionMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 inline mr-2" />
                ) : (
                  <XCircle className="w-4 h-4 inline mr-2" />
                )}
                {actionMessage.text}
              </div>
            )}

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : pendingMedia.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center text-muted-foreground">
              <CheckCircle2 className="w-12 h-12 mx-auto text-green-500 mb-4" />
              <p className="text-lg font-medium">All clear!</p>
              <p>No pending videos to approve.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {pendingMedia.map((media) => (
              <Card key={media.MediaID}>
                <CardContent className="p-6 space-y-4">
                  <div className="flex flex-wrap gap-4 md:flex-nowrap">
                    <div className="shrink-0 w-full md:w-48 h-32 bg-black rounded-md overflow-hidden">
                      {media.FilePath ? (
                        <video
                          src={`http://localhost:5000/uploads/${media.FilePath}`}
                          className="object-cover w-full h-full"
                          controls
                          muted
                          preload="metadata"
                        />
                      ) : (
                        <div className="flex items-center justify-center w-full h-full bg-muted">
                          <Film className="w-8 h-8 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <h3 className="text-lg font-semibold">{media.Title}</h3>
                      {media.Description && (
                        <p className="text-sm text-muted-foreground">{media.Description}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          Uploaded by: {media.uploadedByCoachName || `Coach ID ${media.UploadedByCoach}`}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {media.UploadedAt ? new Date(media.UploadedAt).toLocaleDateString() : "Unknown date"}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {media.MediaType}
                        </Badge>
                      </div>
                      <div className="text-sm">
                        <span className="font-medium">Players: </span>
                        {getPlayerNames(media)}
                      </div>
                    </div>
                  </div>

                {/* ── Approval / Rejection Controls ── */}
<div className="flex flex-wrap items-start gap-4">
  {confirmAction.mediaId === media.MediaID ? (
    // Inline confirmation
    <div className="flex items-center gap-3 p-3 border border-yellow-200 bg-yellow-50 rounded">
      <span className="text-sm text-yellow-800">
        {confirmAction.type === 'approve' ? 'Approve this video?' : 'Reject this video?'}
      </span>
      <Button
        size="sm"
        variant="destructive"
        onClick={() => {
          if (confirmAction.type === 'approve') {
            handleApprove(media.MediaID);
          } else {
            handleReject(media.MediaID);
          }
        }}
        disabled={actionLoading}
      >
        Yes, {confirmAction.type === 'approve' ? 'Approve' : 'Reject'}
      </Button>
      <Button size="sm" variant="outline" onClick={cancelConfirm}>
        Cancel
      </Button>
    </div>
  ) : (
    // Normal buttons
    <div className="flex gap-2">
      <Button
        size="sm"
        onClick={() => requestApprove(media.MediaID)}
        disabled={actionLoading}
      >
        <CheckCircle2 className="w-4 h-4 mr-1.5" />
        Approve
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={() => requestReject(media.MediaID)}
        disabled={actionLoading}
      >
        <XCircle className="w-4 h-4 mr-1.5" />
        Reject
      </Button>
    </div>
  )}
  {/* Reject note textarea – always visible */}
  <div className="flex-1 min-w-[200px]">
    <Textarea
      id={`reject-note-${media.MediaID}`}
      rows={1}
      placeholder="Reason for rejection (required)"
      value={rejectNotes[media.MediaID] || ""}
      onChange={(e) => updateRejectNote(media.MediaID, e.target.value)}
      className="text-sm resize-none"
      disabled={actionLoading}
    />
  </div>
</div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}