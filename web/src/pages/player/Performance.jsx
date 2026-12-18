import AppLayout from "@/components/layout/AppLayout";
import StatCard from "@/components/common/StatCard";
import { playerRatingTrend, playerMatchStats } from "@/data/mockMatches";
import { Goal, Percent, Timer, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

export default function Performance() {
  return (
    <AppLayout role="player" title="Performance">
      <div className="space-y-6">
        {/*<section>
          <h2 className="text-2xl font-bold tracking-tight">Performance</h2>
          <p className="text-muted-foreground">
            Review your match statistics and performance trends.
          </p>
        </section>*/}

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Goals" value="11" note="This season" icon={Goal} />
          <StatCard
            title="Assists"
            value="7"
            note="This season"
            icon={TrendingUp}
          />
          <StatCard
            title="Pass Accuracy"
            value="84%"
            note="+5% improvement"
            icon={Percent}
          />
          <StatCard
            title="Minutes Played"
            value="1,420"
            note="18 appearances"
            icon={Timer}
          />
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Rating Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={playerRatingTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="rating"
                      stroke="currentColor"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Match Contributions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={playerMatchStats}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="stat" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="currentColor" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </AppLayout>
  );
}
