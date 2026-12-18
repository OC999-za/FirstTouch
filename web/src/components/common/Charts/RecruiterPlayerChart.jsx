import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from "recharts";

export default function RecruiterPlayerChart({ data }) {

    console.log("Player Chart:", data);

    return (
        <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data}>

                <CartesianGrid strokeDasharray="3 3" />

                <XAxis dataKey="month" />

                <YAxis />

                <Tooltip />

                <Line
                    type="monotone"
                    dataKey="total"
                    stroke="#3b82f6"
                    strokeWidth={3}
                />

            </LineChart>
        </ResponsiveContainer>
    );
}