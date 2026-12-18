import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Trophy, Search, Star, Loader2, ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ThemeSelector from "@/components/theme/ThemeSelector";
import { playersApi } from "@/lib/api/players";

export default function PublicRankings() {
  const [search, setSearch] = useState("");
  const [allPlayers, setAllPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // ── Pagination State ──
  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage] = useState(10);

  // ── Fetch players from backend ──
  useEffect(() => {
    const fetchPlayers = async () => {
      try {
        setLoading(true);
        const response = await playersApi.getAvailable(100); // Fetch more players
        const data = response.data || response;
        
        const playerList = Array.isArray(data) ? data : data?.players || [];
        
        if (playerList.length > 0) {
          setAllPlayers(playerList);
          setError(null);
        } else {
          setError("No players available yet.");
        }
      } catch (err) {
        console.error("Error fetching players:", err);
        setError("Failed to load players. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchPlayers();
  }, []);

  // ── Filter players based on search ──
  const filteredPlayers = allPlayers
    .map((p, i) => ({
      ...p,
      rank: i + 1,
      name: `${p.firstName || ''} ${p.lastName || ''}`.trim(),
      position: p.position || p.primaryPosition || "N/A",
      team: p.teamName || p.team || "Free Agent",
      location: p.region || p.location || "Unknown",
      rating: p.overallRating || p.rating || "N/A",
    }))
    .filter(
      (p) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.position.toLowerCase().includes(search.toLowerCase()) ||
        p.location.toLowerCase().includes(search.toLowerCase()),
    );

  // ── Pagination ──
  const totalFiltered = filteredPlayers.length;
  const totalPages = Math.ceil(totalFiltered / itemsPerPage);
  const startIndex = currentPage * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalFiltered);
  const currentPlayers = filteredPlayers.slice(startIndex, endIndex);

  const goToPage = (page) => {
    if (page >= 0 && page < totalPages) {
      setCurrentPage(page);
    }
  };

  // Reset to first page when search changes
  useEffect(() => {
    setCurrentPage(0);
  }, [search]);

  // ── Calculate stats ──
  const topRating = allPlayers.length > 0 ? allPlayers[0]?.overallRating || allPlayers[0]?.rating || "—" : "—";
  const totalPlayers = allPlayers.length;
  const uniqueRegions = new Set(allPlayers.map((p) => p.region || p.location)).size;

  // ── Loading State ──
  if (loading) {
    return (
      <main className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border bg-background">
          <div className="flex items-center justify-between max-w-6xl px-4 py-4 mx-auto">
            <Link to="/" className="text-xl font-bold tracking-tight">
              First Touch
            </Link>
            <div className="flex items-center gap-2">
              <ThemeSelector />
              <Button asChild variant="outline">
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild>
                <Link to="/register">Register</Link>
              </Button>
            </div>
          </div>
        </header>

        <section className="max-w-6xl px-4 py-20 mx-auto text-center">
          <Loader2 className="w-12 h-12 mx-auto animate-spin text-primary" />
          <p className="mt-4 text-muted-foreground">Loading rankings...</p>
        </section>
      </main>
    );
  }

  // ── Error State ──
  if (error) {
    return (
      <main className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border bg-background">
          <div className="flex items-center justify-between max-w-6xl px-4 py-4 mx-auto">
            <Link to="/" className="text-xl font-bold tracking-tight">
              First Touch
            </Link>
            <div className="flex items-center gap-2">
              <ThemeSelector />
              <Button asChild variant="outline">
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild>
                <Link to="/register">Register</Link>
              </Button>
            </div>
          </div>
        </header>

        <section className="max-w-6xl px-4 py-10 mx-auto">
          <div className="py-12 text-center">
            <p className="text-destructive">{error}</p>
            <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>
              Retry
            </Button>
          </div>
        </section>
      </main>
    );
  }

  // ── Success State ──
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-background">
        <div className="flex items-center justify-between max-w-6xl px-4 py-4 mx-auto">
          <Link to="/" className="text-xl font-bold tracking-tight">
            First Touch
          </Link>
          <div className="flex items-center gap-2">
            <ThemeSelector />
            <Button asChild variant="outline">
              <Link to="/login">Sign in</Link>
            </Button>
            <Button asChild>
              <Link to="/register">Register</Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="max-w-6xl px-4 py-10 mx-auto">
        <div className="max-w-3xl mb-8">
          <Badge className="mb-4" variant="secondary">
            Public Rankings
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight">
            Discover emerging football talent
          </h1>
          <p className="mt-3 text-lg text-muted-foreground">
            View publicly available player rankings based on performance,
            development progress, and scouting indicators.
          </p>
        </div>

        <section className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-primary" />
                <CardTitle>Top Rated</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{topRating}</p>
              <p className="text-sm text-muted-foreground">
                Highest public player rating
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-primary" />
                <CardTitle>Listed Players</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{totalPlayers}</p>
              <p className="text-sm text-muted-foreground">
                Players visible to scouts
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Regions</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{uniqueRegions}</p>
              <p className="text-sm text-muted-foreground">
                Active talent regions
              </p>
            </CardContent>
          </Card>
        </section>

        <Card className="mt-6">
          <CardHeader className="gap-4 md:flex-row md:items-center md:justify-between">
            <CardTitle>Player Rankings</CardTitle>

            <div className="relative w-full md:w-80">
              <Search className="absolute w-4 h-4 -translate-y-1/2 left-3 top-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search player or position..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </CardHeader>

          <CardContent>
            {currentPlayers.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                {search ? "No players match your search." : "No players available yet."}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rank</TableHead>
                      <TableHead>Player</TableHead>
                      <TableHead>Position</TableHead>
                      <TableHead>Team</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead className="text-right">Rating</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {currentPlayers.map((player) => (
                      <TableRow key={player.id || player.PlayerID}>
                        <TableCell>
                          <Badge
                            variant={player.rank <= 3 ? "default" : "secondary"}
                          >
                            #{player.rank}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">{player.name}</TableCell>
                        <TableCell>{player.position}</TableCell>
                        <TableCell>{player.team}</TableCell>
                        <TableCell>{player.location}</TableCell>
                        <TableCell className="font-semibold text-right">
                          {player.rating}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* ── Pagination ── */}
                {totalFiltered > itemsPerPage && (
                  <div className="flex items-center justify-between mt-4 text-sm text-muted-foreground">
                    <span>
                      Showing {startIndex + 1}–{endIndex} of {totalFiltered}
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
                      <div className="flex items-center gap-1">
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          const page = i;
                          return (
                            <Button
                              key={page}
                              variant={currentPage === page ? "default" : "outline"}
                              size="sm"
                              onClick={() => goToPage(page)}
                              className="w-8 h-8 p-0 text-sm"
                            >
                              {page + 1}
                            </Button>
                          );
                        })}
                        {totalPages > 5 && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-8 h-8 p-0"
                            disabled
                          >
                            …
                          </Button>
                        )}
                      </div>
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
      </section>
    </main>
  );
}