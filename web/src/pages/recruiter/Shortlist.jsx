import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { Trash2, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { recruiterApi } from "@/lib/api/recruiterApi";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { useToast } from "@/context/ToastContext";

export default function Shortlist() {
  const navigate = useNavigate();
  const toast = useToast();
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);

  // ── Fetch shortlist ──
  const fetchShortlist = async () => {
    try {
      setLoading(true);
      const response = await recruiterApi.getShortlist(100, 0);
      const data = response.data || response;
      if (data?.success) {
        // Map backend fields to the expected shape
        const mapped = (data.players || []).map((p) => ({
          id: p.PlayerID || p.id,
          name: `${p.firstName || ''} ${p.lastName || ''}`.trim(),
          position: p.position || p.primaryPosition || "N/A",
          rating: p.overallRating || p.rating || "N/A",
          notes: p.notes || "No notes added.",
          priority: p.priority || "Medium Priority", // Default until priority is added
          
        }));
        setPlayers(mapped);
        setError(null);
      } else {
        setError(data?.message || "Failed to load shortlist");
      }
    } catch (err) {
      console.error("Error fetching shortlist:", err);
      setError(err.message || "Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShortlist();
  }, []);

  // ── Remove from shortlist ──
  const handleRemove = async (playerId) => {
    setConfirmRemoveId(null);
    try {
      setRemovingId(playerId);
      await recruiterApi.removeFromShortlist(playerId);
      // Refresh the list after removal
      await fetchShortlist();
    } catch (err) {
      console.error("Error removing player:", err);
      toast.error("Failed to remove player. Please try again.");
    } finally {
      setRemovingId(null);
    }
  };

  // ── Loading state ──
  if (loading) {
    return (
      <AppLayout role="recruiter" title="Shortlist">
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  // ── Error state ──
  if (error) {
    return (
      <AppLayout role="recruiter" title="Shortlist">
        <div className="text-center py-12 text-destructive">
          <p>{error}</p>
          <Button variant="outline" className="mt-2" onClick={fetchShortlist}>
            Retry
          </Button>
        </div>
      </AppLayout>
    );
  }

  // ── Empty state ──
  if (players.length === 0) {
    return (
      <AppLayout role="recruiter" title="Shortlist">
        <div className="space-y-6">
          <section>
            <h2 className="text-2xl font-bold tracking-tight">Shortlist</h2>
            <p className="text-muted-foreground">
              Manage players you are actively considering for recruitment.
            </p>
          </section>
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              Your shortlist is empty.
              <br />
              <Button
                variant="link"
                onClick={() => navigate("/recruiter/dashboard")}
              >
                Browse players
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  // ── Success state (exact same UI as before, but with real data) ──
  return (
    <AppLayout role="recruiter" title="Shortlist">
      <div className="space-y-6">
        {/*<section>
          <h2 className="text-2xl font-bold tracking-tight">Shortlist</h2>
          <p className="text-muted-foreground">
            Manage players you are actively considering for recruitment.
          </p>
        </section> */}

        <section className="grid gap-4">
          {players.map((player) => (
            <Card key={player.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <CardTitle>{player.name}</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      {player.position} • Rating {player.rating}
                    </p>
                  </div>
                  {/*<Badge
                    variant={
                      player.priority === "High" || player.priority === "Critical"
                        ? "default"
                        : "secondary"
                    }
                  >
                    {player.priority} Priority
                  </Badge>*/}
                  <Badge
    variant={
        player.priority === "Critical Priority" || player.priority === "High Priority"
            ? "default"
            : "secondary"
    }
>
    {player.priority}
    {player.recommendationScore && ` (${player.recommendationScore}%)`}
</Badge>
                </div>
              </CardHeader>

              <CardContent className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <p className="text-sm text-muted-foreground">{player.notes}</p>
                <div className="flex gap-2">
                  <Button
                    onClick={() => navigate(`/player/${player.id}/profile`)}
                  >
                    View Profile
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setConfirmRemoveId(player.id)}
                    disabled={removingId === player.id}
                  >
                    {removingId === player.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                    <span className="sr-only">Remove from shortlist</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>
      </div>

      <ConfirmDialog
        open={confirmRemoveId != null}
        onOpenChange={(open) => !open && setConfirmRemoveId(null)}
        title="Remove from shortlist?"
        description="This player will be removed from your shortlist."
        confirmLabel="Remove"
        onConfirm={() => handleRemove(confirmRemoveId)}
      />
    </AppLayout>
  );
}