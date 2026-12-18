import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { mockMatches } from "@/data/mockMatches";
import { useAuth } from "@/context/useAuth";
import SearchInput from "@/components/common/SearchInput";
import { CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function TeamMatches() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [search, setSearch] = useState("");

  const filtered = mockMatches.filter(
    (m) =>
      m.opponent.toLowerCase().includes(search.toLowerCase()) ||
      m.result.toLowerCase().includes(search.toLowerCase()),
  );

  // Use currentUser id when backend is ready — fallback to 1
  const playerId = currentUser?.UserID || currentUser?.id || 1;

  return (
    <AppLayout role="player" title="Team Matches">
      <div className="space-y-6">
        <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          {/*<div>
            <h2 className="text-2xl font-bold tracking-tight">Team Matches</h2>
            <p className="text-muted-foreground">
              Click any match to view your full performance breakdown.
            </p>
          </div>*/}
          <SearchInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search matches..."
          />
        </section>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-primary" />
              <CardTitle>Recent Matches</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Opponent</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Minutes</TableHead>
                  <TableHead className="text-right">Your Rating</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((match) => (
                  <TableRow
                    key={match.id}
                    className="cursor-pointer hover:bg-muted/40"
                    onClick={() =>
                      navigate(`/player/${playerId}/match/${match.id}`)
                    }
                  >
                    <TableCell className="font-medium">
                      {match.opponent}
                    </TableCell>
                    <TableCell>{match.date}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          match.result === "Won"
                            ? "default"
                            : match.result === "Draw"
                              ? "secondary"
                              : "destructive"
                        }
                      >
                        {match.result}
                      </Badge>
                    </TableCell>
                    <TableCell>{match.score}</TableCell>
                    <TableCell>{match.minutes}</TableCell>
                    <TableCell className="font-semibold text-right">
                      {match.playerRating}
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-8 text-center text-muted-foreground"
                    >
                      No matches match your search.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
