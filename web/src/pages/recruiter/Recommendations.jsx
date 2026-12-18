import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { Star, UserPlus, Loader2, CheckCircle, UserMinus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { recruiterApi } from "@/lib/api/recruiterApi";
import { useToast } from "@/context/ToastContext";

export default function Recommendations() {
  const navigate = useNavigate();
  const toast = useToast();
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [shortlistedIds, setShortlistedIds] = useState([]);

  // ── Fetch recommendations ──
  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      const response = await recruiterApi.getRecommendations(12);
      const data = response.data || response;
      if (data.success) {
        // Map backend fields to frontend expectations
        const mapped = (data.recommendations || []).map((p) => ({
          id: p.PlayerID || p.id,
          name: `${p.firstName || ""} ${p.lastName || ""}`.trim(),
          position: p.position || p.primaryPosition || "N/A",
          age: p.age || "-",
          rating: p.overallRating || p.rating || "N/A",
          matchScore: p.recommendationScore || 0,
          teamName: p.teamName || "Free Agent",
          region: p.region || "Unknown",
          status: p.status || "Available",
          isShortlisted: p.isShortlisted || false,
          reason: getRecommendationReason(p),
          playerData: p,
        }));
        setRecommendations(mapped);

        // Track shortlisted IDs
        const shortlisted = mapped
          .filter((p) => p.isShortlisted)
          .map((p) => p.id);
        setShortlistedIds(shortlisted);

        setError(null);
      } else {
        setError(data.message || "Failed to load recommendations");
      }
    } catch (err) {
      console.error("Error fetching recommendations:", err);
      setError(err.message || "Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, []);

  // ── Generate a reason for the recommendation ──
  const getRecommendationReason = (player) => {
    const reasons = [];
    if (player.recommendationScore >= 90) {
      reasons.push("Excellent match for your scouting profile");
    } else if (player.recommendationScore >= 75) {
      reasons.push("Strong potential, fits your preferences");
    } else {
      reasons.push("Emerging talent worth considering");
    }
    if (player.formScore && player.formScore > 70) {
      reasons.push("Currently in good form");
    }
    if (player.matchesPlayed && player.matchesPlayed >= 5) {
      reasons.push("Consistent playing time");
    }
    return reasons.join(". ") || "Recommended based on performance data";
  };

  // ── Add to shortlist ──
  const handleAddToShortlist = async (playerId) => {
    try {
      setActionLoading(playerId);
      await recruiterApi.addToShortlist(playerId, "Recommended by algorithm");
      // Update local state
      setShortlistedIds((prev) => [...prev, playerId]);
      // Refresh recommendations to update status
      await fetchRecommendations();
    } catch (err) {
      console.error("Error adding to shortlist:", err);
      toast.error("Failed to add player to shortlist. Please try again.");
    } finally {
      setActionLoading(null);
    }
  };

  // ── Remove from shortlist ──
  const handleRemoveFromShortlist = async (playerId) => {
    try {
      setActionLoading(playerId);
      await recruiterApi.removeFromShortlist(playerId);
      // Update local state
      setShortlistedIds((prev) => prev.filter((id) => id !== playerId));
      // Refresh recommendations to update status
      await fetchRecommendations();
    } catch (err) {
      console.error("Error removing from shortlist:", err);
      toast.error("Failed to remove from shortlist. Please try again.");
    } finally {
      setActionLoading(null);
    }
  };

  // ── Loading state ──
  if (loading) {
    return (
      <AppLayout role="recruiter" title="Recommendations">
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  // ── Error state ──
  if (error) {
    return (
      <AppLayout role="recruiter" title="Recommendations">
        <div className="py-12 text-center text-destructive">
          <p>{error}</p>
          <Button
            variant="outline"
            className="mt-2"
            onClick={fetchRecommendations}
          >
            Retry
          </Button>
        </div>
      </AppLayout>
    );
  }

  // ── Empty state ──
  if (recommendations.length === 0) {
    return (
      <AppLayout role="recruiter" title="Recommendations">
        <div className="space-y-6">
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              No recommendations found.
              <br />
              <Button
                variant="link"
                onClick={() => navigate("/recruiter/settings")}
                className="mt-2"
              >
                Update your scouting preferences
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  // ── Success state ──
  return (
    <AppLayout role="recruiter" title="Recommendations">
      <div className="space-y-6">

        <section className="grid gap-4 lg:grid-cols-3">
          {recommendations.map((player) => {
            const isShortlisted = shortlistedIds.includes(player.id);
            const isLoading = actionLoading === player.id;

            return (
              <Card
                key={player.id}
                className={`transition-all duration-300 hover:shadow-md ${
                  isShortlisted ? "border-l-4 border-l-green-500" : ""
                }`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {player.name}
                        {isShortlisted && (
                          <Badge variant="success" className="text-xs">
                            ★ Shortlisted
                          </Badge>
                        )}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {player.position} • Age {player.age}
                      </p>
                    </div>
                    <Badge
                      variant={player.rating >= 8 ? "default" : "secondary"}
                    >
                      {player.rating}
                    </Badge>
                  </div>
                  {player.teamName && (
                    <p className="text-xs text-muted-foreground">
                      {player.teamName} • {player.region}
                    </p>
                  )}
                </CardHeader>

                <CardContent className="space-y-5">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <Star className="w-4 h-4 text-primary" />
                        Match Score
                      </span>
                      <span className="font-medium">{player.matchScore}%</span>
                    </div>
                    <Progress value={player.matchScore} />
                  </div>

                  <p className="text-sm text-muted-foreground">
                    {player.reason}
                  </p>

                  <div className="flex gap-2">
                    <Button
                      className="flex-1"
                      onClick={() => navigate(`/player/${player.id}/profile`)}
                    >
                      View Profile
                    </Button>

                    {/*  Conditional Button Rendering */}
                    {isShortlisted ? (
                      <Button
                        variant="destructive"
                        size="icon"
                        onClick={() => handleRemoveFromShortlist(player.id)}
                        disabled={isLoading}
                        className="hover:bg-red-600"
                      >
                        {isLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <UserMinus className="w-4 h-4" />
                        )}
                        <span className="sr-only">Remove from shortlist</span>
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleAddToShortlist(player.id)}
                        disabled={isLoading}
                        className="transition-colors hover:bg-primary hover:text-primary-foreground"
                      >
                        {isLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <UserPlus className="w-4 h-4" />
                        )}
                        <span className="sr-only">Add to shortlist</span>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </section>
      </div>
    </AppLayout>
  );
}
