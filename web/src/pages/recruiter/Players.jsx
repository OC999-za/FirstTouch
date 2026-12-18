import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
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
import SearchInput from "@/components/common/SearchInput";
import { playersApi } from "@/lib/api/players";
import { Loader2, ChevronLeft, ChevronRight } from "lucide-react";

const STATUS_VARIANT = {
  Recommended: "default",
  Shortlisted: "default",
  Available: "outline",
};

export default function Players() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const limit = 20;

  // ── Debounce search ──
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(0);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // ── Fetch players ──
  const fetchPlayers = useCallback(async () => {
    try {
      setLoading(true);
      const offset = currentPage * limit;
      const response = await playersApi.search(
        { query: debouncedSearch },
        limit,
        offset
      );
      const data = response.data || response;
      if (data?.success) {
        setPlayers(data.players || []);
        setTotalCount(data.count || 0);
        setError(null);
      } else {
        setError(data?.message || "Failed to load players");
      }
    } catch (err) {
      console.error("Error fetching players:", err);
      setError(err.message || "Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, currentPage]);

  useEffect(() => {
    fetchPlayers();
  }, [fetchPlayers]);

  // ── Pagination ──
  const totalPages = Math.ceil(totalCount / limit);
  const goToPage = (page) => {
    if (page >= 0 && page < totalPages) {
      setCurrentPage(page);
    }
  };

  // ── Map players for display ──
  const mappedPlayers = players.map((p) => ({
    id: p.PlayerID || p.id,
    name: `${p.firstName || ''} ${p.lastName || ''}`.trim(),
    position: p.position || p.primaryPosition || "N/A",
    age: p.age || "-",
    team: p.teamName || p.team || "Free Agent",
    rating: p.overallRating || p.rating || "N/A",
    status: p.status || "Available",
  }));

  return (
    <AppLayout role="recruiter" title="Players">
      <div className="space-y-6">
        <Card>
          <CardHeader className="gap-4 md:flex-row md:items-center md:justify-between">
            <CardTitle>Player Database</CardTitle>
            <SearchInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search players..."
            />
          </CardHeader>

          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : error ? (
              <div className="text-center py-8 text-destructive">
                <p>{error}</p>
                <Button variant="outline" className="mt-2" onClick={() => fetchPlayers()}>
                  Retry
                </Button>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Player</TableHead>
                      <TableHead>Position</TableHead>
                      <TableHead>Age</TableHead>
                      <TableHead>Team</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Rating</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {mappedPlayers.map((player) => (
                      <TableRow
                        key={player.id}
                        className="cursor-pointer hover:bg-muted/40"
                        onClick={() => navigate(`/player/${player.id}/profile`)}
                      >
                        <TableCell className="font-medium">{player.name}</TableCell>
                        <TableCell>{player.position}</TableCell>
                        <TableCell>{player.age}</TableCell>
                        <TableCell>{player.team}</TableCell>
                        <TableCell>
                          <Badge variant={STATUS_VARIANT[player.status] || "outline"}>
                            {player.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-semibold text-right">{player.rating}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/player/${player.id}/profile`);
                            }}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {mappedPlayers.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                          {search ? "No players match your search." : "No players available yet."}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>

                {/* Pagination */}
                {totalCount > limit && (
                  <div className="flex items-center justify-between mt-4 text-sm text-muted-foreground">
                    <span>
                      Showing {currentPage * limit + 1}–
                      {Math.min((currentPage + 1) * limit, totalCount)} of {totalCount}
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