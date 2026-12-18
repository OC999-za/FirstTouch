import { Star } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

/**
 * Reusable player rating list used on dashboards.
 * players: Array<{ name: string; position: string; rating: number; status?: string }>
 */
export default function PlayerRatingList({
  title = "Top Players",
  players = [],
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Star className="w-5 h-5 text-primary" />
          <CardTitle>{title}</CardTitle>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {players.map((player, i) => (
          <div
            key={i}
            className="flex items-center justify-between p-4 border rounded-lg border-border bg-background"
          >
            <div>
              <p className="font-medium">{player.name}</p>
              <p className="text-sm text-muted-foreground">{player.position}</p>
            </div>

            <div className="flex items-center gap-2">
              {player.status && (
                <Badge variant="secondary">{player.status}</Badge>
              )}
              <div className="px-3 py-1 text-sm font-semibold rounded-md bg-primary text-primary-foreground">
                {player.rating}
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
