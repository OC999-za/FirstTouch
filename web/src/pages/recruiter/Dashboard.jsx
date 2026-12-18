import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { playersApi } from "@/lib/api/players";
import { recruiterApi } from "@/lib/api/recruiterApi";
import { taskApi } from "@/lib/api/taskApi";
import PendingTasksWidget from "@/components/common/PendingTasksWidget";
import { useToast } from "@/context/ToastContext";
import {
  Loader2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Users,
  Star,
  Trophy,
  TrendingUp,
  Plus,
  Minus,
  Search,
  X,
  Medal,
} from "lucide-react";
import { useAuth } from "@/context/useAuth";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

// ── Recent Form Stars ──
function FormStars({ score }) {
  const filled = Math.round((score / 100) * 5);
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`w-4 h-4 ${
            i <= filled
              ? "text-amber-400 fill-amber-400"
              : "text-muted-foreground/30"
          }`}
        />
      ))}
    </div>
  );
}

// ── Rank Badge Component ──
function RankBadge({ rank }) {
  const getRankStyle = (rank) => {
    if (rank === 1) return "bg-yellow-500 text-white";
    if (rank === 2) return "bg-gray-400 text-white";
    if (rank === 3) return "bg-amber-600 text-white";
    return "bg-muted text-muted-foreground";
  };

  const getRankIcon = (rank) => {
    if (rank === 1) return <Medal className="w-4 h-4" />;
    if (rank === 2) return <Medal className="w-4 h-4" />;
    if (rank === 3) return <Medal className="w-4 h-4" />;
    return null;
  };

  return (
    <Badge className={`${getRankStyle(rank)} px-2 py-1 text-xs font-semibold`}>
      {getRankIcon(rank)}
      <span className="ml-1">#{rank}</span>
    </Badge>
  );
}

export default function RecruiterDashboard() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const toast = useToast();

  // ── State ──
  const [searchInput, setSearchInput] = useState("");
  const [players, setPlayers] = useState([]);
  const [allPlayers, setAllPlayers] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [actionLoading, setActionLoading] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    position: "",
    ageMin: "",
    ageMax: "",
    ratingMin: "",
    status: "",
    region: "",
    preferredFoot: "",
  });
  const [stats, setStats] = useState({
    available: 0,
    recommended: 0,
    shortlisted: 0,
    total: 0,
  });
  const [pendingTasks, setPendingTasks] = useState([]);
  const limit = 10;

  // ── Get recruiter name ──
  const recruiterName = currentUser?.firstName
    ? `${currentUser.firstName} ${currentUser.lastName || ""}`.trim()
    : "Recruiter";

  // ── Debounce search ──
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput);
      setCurrentPage(0);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // ── Fetch all players for ranking ──
  useEffect(() => {
    const fetchAllPlayers = async () => {
      try {
        const response = await playersApi.getAllForRanking();
        const data = response.data || response;
        if (data?.success) {
          setAllPlayers(data.players || []);
        }
      } catch (err) {
        console.error("Error fetching ranking players:", err);
      }
    };
    fetchAllPlayers();
  }, []);

  useEffect(() => {
    const fetchPendingTasks = async () => {
      try {
        const taskData = await taskApi.getPendingTasks(5, 0);
        setPendingTasks(
          (taskData.tasks || []).map((t) => ({
            id: t.TaskID,
            title: t.title,
            description: t.description,
            createdAt: t.createdAt,
          }))
        );
      } catch (err) {
        console.error("Failed to load pending tasks:", err);
      }
    };
    fetchPendingTasks();
  }, []);

  // ── Fetch recommended players with filters ──
  const fetchRecommendations = useCallback(async () => {
    try {
      setLoading(true);
      const offset = currentPage * limit;

      const params = new URLSearchParams({
        limit,
        offset,
        query: debouncedQuery,
      });

      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });

      const response = await recruiterApi.getRecommendationsWithFilters(params);
      const data = response.data || response;

      if (data?.success) {
        const playersList = data.recommendations || [];
        setPlayers(playersList);
        setTotalCount(data.count || playersList.length);

        const available = playersList.filter(
          (p) => p.status === "Available",
        ).length;
        const recommended = playersList.filter(
          (p) => p.status === "Recommended",
        ).length;
        const shortlisted = playersList.filter(
          (p) => p.status === "Shortlisted",
        ).length;

        setStats({
          available,
          recommended,
          shortlisted,
          total: playersList.length,
        });

        setError(null);
      } else {
        setError(data?.message || "Failed to load recommendations");
      }
    } catch (err) {
      console.error("Error fetching recommendations:", err);
      setError(err.message || "Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, currentPage, filters]);

  useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  // ── Pagination helpers ──
  const totalPages = Math.ceil(totalCount / limit);
  const goToPage = (page) => {
    if (page >= 0 && page < totalPages) {
      setCurrentPage(page);
    }
  };

  // ── Shortlist handlers ──
  const handleAddToShortlist = async (playerId) => {
    try {
      setActionLoading(playerId);
      await recruiterApi.addToShortlist(playerId);
      await fetchRecommendations();
    } catch (err) {
      console.error("Error adding to shortlist:", err);
      toast.error("Failed to add to shortlist");
    } finally {
      setActionLoading(null);
    }
  };

  const handleRemoveFromShortlist = async (playerId) => {
    try {
      setActionLoading(playerId);
      await recruiterApi.removeFromShortlist(playerId);
      await fetchRecommendations();
    } catch (err) {
      console.error("Error removing from shortlist:", err);
      toast.error("Failed to remove from shortlist");
    } finally {
      setActionLoading(null);
    }
  };

  // ── Clear all filters ──
  const clearFilters = () => {
    setFilters({
      position: "",
      ageMin: "",
      ageMax: "",
      ratingMin: "",
      status: "",
      region: "",
      preferredFoot: "",
    });
  };

  // ── Count active filters ──
  const activeFilterCount = Object.values(filters).filter((v) => v).length;

  // ── Create global rank map ──
  const globalRankMap = useMemo(() => {
    const map = {};
    allPlayers.forEach((p, index) => {
      map[p.PlayerID] = index + 1;
    });
    return map;
  }, [allPlayers]);

  // ── Map players for display ──
  const mappedPlayers = players.map((p) => ({
    rank: globalRankMap[p.PlayerID || p.id] || 0,
    id: p.PlayerID || p.id,
    name: `${p.firstName || ""} ${p.lastName || ""}`.trim(),
    age: p.age || "-",
    position: p.position || p.primaryPosition || "N/A",
    team: p.teamName || p.team || "Free Agent",
    location: p.region || p.location || "Unknown",
    rating: p.overallRating || p.rating || "N/A",
    matchScore: p.formScore || p.recommendationScore || 70,
    status: p.status || "Available",
    recommendationScore: p.recommendationScore || 0,
  }));

  // ── Filter players client-side (search only) ──
  const filteredPlayers = useMemo(() => {
    if (!searchInput.trim()) return mappedPlayers;
    const query = searchInput.toLowerCase().trim();
    return mappedPlayers.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.position.toLowerCase().includes(query) ||
        p.team.toLowerCase().includes(query) ||
        p.location.toLowerCase().includes(query),
    );
  }, [mappedPlayers, searchInput]);

  // ── Render ──
  return (
    <AppLayout role="recruiter" title="Recruiter Dashboard">
      <div className="space-y-6">
        {/* ── Header ── */}
        <section>
          <h2 className="text-2xl font-bold tracking-tight">
            Welcome Recruiter, {recruiterName}!
          </h2>
          <p className="text-muted-foreground">
            Discover recommended players, track your shortlist, and manage
            recruitment.
          </p>
        </section>

        <section>
          <PendingTasksWidget items={pendingTasks} />
        </section>

        {/* ── Recommended Players Table ── */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <CardTitle className="text-2xl font-bold tracking-tight">
                  Recommended Players
                </CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  {totalCount} players matching your recruitment profile
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute w-4 h-4 -translate-y-1/2 left-3 top-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search players, teams..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="w-64 pl-9"
                  />
                </div>

                {/* ── Filters Dialog ── */}
                <Dialog open={showFilters} onOpenChange={setShowFilters}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="relative">
                      <Filter className="w-4 h-4 mr-2" />
                      Filters
                      {activeFilterCount > 0 && (
                        <Badge
                          variant="secondary"
                          className="ml-2 px-1.5 py-0.5 text-xs"
                        >
                          {activeFilterCount}
                        </Badge>
                      )}
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Filter Players</DialogTitle>
                      <DialogDescription className="text-sm text-muted-foreground">
                        Apply filters to narrow down your player
                        recommendations.
                      </DialogDescription>
                    </DialogHeader>

                    <div className="py-4 space-y-4">
                      {/* Position */}
                      <div className="space-y-2">
                        <Label>Position</Label>
                        <Select
                          value={filters.position || "all"}
                          onValueChange={(value) =>
                            setFilters({
                              ...filters,
                              position: value === "all" ? "" : value,
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="All Positions" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Positions</SelectItem>
                            <SelectItem value="ST">ST</SelectItem>
                            <SelectItem value="LW">LW</SelectItem>
                            <SelectItem value="RW">RW</SelectItem>
                            <SelectItem value="CAM">CAM</SelectItem>
                            <SelectItem value="CM">CM</SelectItem>
                            <SelectItem value="CDM">CDM</SelectItem>
                            <SelectItem value="CB">CB</SelectItem>
                            <SelectItem value="LB">LB</SelectItem>
                            <SelectItem value="RB">RB</SelectItem>
                            <SelectItem value="GK">GK</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Age Range */}
                      <div className="space-y-2">
                        <Label>Age Range</Label>
                        <div className="flex items-center gap-3">
                          <Input
                            type="number"
                            placeholder="Min"
                            value={filters.ageMin}
                            onChange={(e) =>
                              setFilters({ ...filters, ageMin: e.target.value })
                            }
                            className="w-24"
                            min="0"
                          />
                          <span className="text-muted-foreground">to</span>
                          <Input
                            type="number"
                            placeholder="Max"
                            value={filters.ageMax}
                            onChange={(e) =>
                              setFilters({ ...filters, ageMax: e.target.value })
                            }
                            className="w-24"
                            min="0"
                          />
                        </div>
                      </div>

                      {/* Minimum Rating */}
                      <div className="space-y-2">
                        <Label>Minimum Rating</Label>
                        <div className="flex items-center gap-4">
                          <input
                            type="range"
                            min="0"
                            max="10"
                            step="0.5"
                            value={filters.ratingMin || 0}
                            onChange={(e) =>
                              setFilters({
                                ...filters,
                                ratingMin: e.target.value,
                              })
                            }
                            className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary"
                          />
                          <span className="w-10 text-sm font-medium">
                            {filters.ratingMin || "0"}
                          </span>
                        </div>
                      </div>

                      {/* Status */}
                      <div className="space-y-2">
                        <Label>Status</Label>
                        <Select
                          value={filters.status || "all"}
                          onValueChange={(value) =>
                            setFilters({
                              ...filters,
                              status: value === "all" ? "" : value,
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="All Status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Status</SelectItem>
                            <SelectItem value="Recommended">
                              Recommended
                            </SelectItem>
                            <SelectItem value="Shortlisted">
                              Shortlisted
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Region */}
                      <div className="space-y-2">
                        <Label>Region</Label>
                        <Select
                          value={filters.region || "all"}
                          onValueChange={(value) =>
                            setFilters({
                              ...filters,
                              region: value === "all" ? "" : value,
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="All Regions" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Regions</SelectItem>
                            <SelectItem value="Gauteng">Gauteng</SelectItem>
                            <SelectItem value="Western Cape">
                              Western Cape
                            </SelectItem>
                            <SelectItem value="KwaZulu-Natal">
                              KwaZulu-Natal
                            </SelectItem>
                            <SelectItem value="Limpopo">Limpopo</SelectItem>
                            <SelectItem value="Mpumalanga">
                              Mpumalanga
                            </SelectItem>
                            <SelectItem value="Eastern Cape">
                              Eastern Cape
                            </SelectItem>
                            <SelectItem value="Free State">
                              Free State
                            </SelectItem>
                            <SelectItem value="Northern Cape">
                              Northern Cape
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Preferred Foot */}
                      <div className="space-y-2">
                        <Label>Preferred Foot</Label>
                        <Select
                          value={filters.preferredFoot || "all"}
                          onValueChange={(value) =>
                            setFilters({
                              ...filters,
                              preferredFoot: value === "all" ? "" : value,
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Any" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Any</SelectItem>
                            <SelectItem value="LEFT">Left</SelectItem>
                            <SelectItem value="RIGHT">Right</SelectItem>
                            <SelectItem value="BOTH">Both</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Actions */}
                      <div className="flex justify-between gap-2 pt-4 border-t">
                        <Button
                          variant="outline"
                          onClick={clearFilters}
                          disabled={activeFilterCount === 0}
                        >
                          Clear All
                        </Button>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            onClick={() => setShowFilters(false)}
                          >
                            Cancel
                          </Button>
                          <Button
                            onClick={() => {
                              setShowFilters(false);
                              fetchRecommendations();
                            }}
                          >
                            Apply Filters
                          </Button>
                        </div>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {/* ── Active Filters Display ── */}
            {activeFilterCount > 0 && (
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {Object.entries(filters).map(([key, value]) => {
                  if (!value) return null;
                  const labels = {
                    position: `Position: ${value}`,
                    ageMin: `Age: ${filters.ageMin} - ${filters.ageMax || "∞"}`,
                    ageMax: `Age: ${filters.ageMin || "0"} - ${filters.ageMax}`,
                    ratingMin: `Rating: ${value}+`,
                    status: `Status: ${value}`,
                    region: `Region: ${value}`,
                    preferredFoot: `Foot: ${value}`,
                  };
                  return (
                    <Badge
                      key={key}
                      variant="secondary"
                      className="flex items-center gap-1 px-2 py-1 text-xs"
                    >
                      {labels[key]}
                      <button
                        onClick={() => setFilters({ ...filters, [key]: "" })}
                        className="ml-1 transition-colors hover:text-destructive"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  );
                })}
              </div>
            )}
          </CardHeader>

          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : error ? (
              <div className="py-8 text-center text-destructive">
                <p>{error}</p>
                <Button
                  variant="outline"
                  className="mt-2"
                  onClick={() => fetchRecommendations()}
                >
                  Retry
                </Button>
              </div>
            ) : mappedPlayers.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                {searchInput
                  ? "No players match your search."
                  : activeFilterCount > 0
                    ? "No players match your filters. Try adjusting them."
                    : "No recommendations available. Try updating your presets."}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">Rank</TableHead>
                        <TableHead>Player</TableHead>
                        <TableHead>Age</TableHead>
                        <TableHead>Position</TableHead>
                        <TableHead>Team</TableHead>
                        <TableHead className="hidden md:table-cell">
                          Location
                        </TableHead>
                        <TableHead>Rating</TableHead>
                        <TableHead className="hidden sm:table-cell">
                          Match Score
                        </TableHead>
                        <TableHead className="hidden sm:table-cell">
                          Recent Form
                        </TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {filteredPlayers.map((player) => (
                        <TableRow
                          key={player.id}
                          className="cursor-pointer hover:bg-muted/50"
                          onClick={() =>
                            navigate(`/player/${player.id}/profile`)
                          }
                        >
                          <TableCell className="font-medium text-center">
                            <RankBadge rank={player.rank} />
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-semibold">{player.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {player.position}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>{player.age}</TableCell>
                          <TableCell>{player.position}</TableCell>
                          <TableCell>{player.team}</TableCell>
                          <TableCell className="hidden md:table-cell">
                            {player.location}
                          </TableCell>
                          <TableCell>
                            <span className="text-base font-bold">
                              {player.rating}
                            </span>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">
                            {player.recommendationScore > 0 ? (
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium">
                                  {player.recommendationScore}%
                                </span>
                                <div className="w-12 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                  <div
                                    className="h-full transition-all rounded-full bg-primary"
                                    style={{
                                      width: `${player.recommendationScore}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <span className="text-sm text-muted-foreground">
                                —
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">
                            <FormStars score={player.matchScore} />
                          </TableCell>
                          <TableCell className="text-right">
                            {player.status === "Shortlisted" ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveFromShortlist(player.id);
                                }}
                                disabled={actionLoading === player.id}
                                className="text-red-600 border-red-200 hover:text-red-700 hover:bg-red-50"
                              >
                                {actionLoading === player.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <>
                                    <Minus className="w-3.5 h-3.5 mr-1" />
                                    Remove
                                  </>
                                )}
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAddToShortlist(player.id);
                                }}
                                disabled={actionLoading === player.id}
                                className="text-primary hover:text-primary hover:bg-primary/10"
                              >
                                {actionLoading === player.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <>
                                    <Plus className="w-3.5 h-3.5 mr-1" />
                                    Shortlist
                                  </>
                                )}
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* ── Pagination ── */}
                {totalCount > limit && (
                  <div className="flex items-center justify-between mt-4 text-sm text-muted-foreground">
                    <span>
                      Showing {currentPage * limit + 1}–
                      {Math.min((currentPage + 1) * limit, totalCount)} of{" "}
                      {totalCount}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => goToPage(currentPage - 1)}
                        disabled={currentPage === 0}
                      >
                        <ChevronLeft className="w-4 h-4 mr-1" />
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => goToPage(currentPage + 1)}
                        disabled={currentPage >= totalPages - 1}
                      >
                        Next
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}