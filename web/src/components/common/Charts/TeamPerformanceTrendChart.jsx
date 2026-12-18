import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

export default function TeamPerformanceTrendChart({ data }) {
    if (!data || data.length === 0) {
        return (
            <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                No match data to display.
            </div>
        );
    }

    // Compute cumulative wins, draws, losses
    let cumulative = { wins: 0, draws: 0, losses: 0 };
    const chartData = data.map(match => {
        if (match.result === 'win') cumulative.wins += 1;
        else if (match.result === 'draw') cumulative.draws += 1;
        else if (match.result === 'loss') cumulative.losses += 1;
        return {
            date: new Date(match.date).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' }),
            wins: cumulative.wins,
            draws: cumulative.draws,
            losses: cumulative.losses,
        };
    });

    return (
        <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="wins" stroke="#22c55e" strokeWidth={2} dot={{ r: 4 }} name="Wins" />
                <Line type="monotone" dataKey="draws" stroke="#f59e0b" strokeWidth={2} dot={{ r: 4 }} name="Draws" />
                <Line type="monotone" dataKey="losses" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} name="Losses" />
            </LineChart>
        </ResponsiveContainer>
    );
}