import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from "recharts";

export default function RecruiterMonthlyViewsChart({ data }) {

    return (
        <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data}>

                <CartesianGrid strokeDasharray="3 3"/>

                <XAxis dataKey="month"/>

                <YAxis allowDecimals={false}/>

                <Tooltip/>

                <Line
                    type="monotone"
                    dataKey="total"
                    stroke="#2563eb"
                    strokeWidth={3}
                />

            </LineChart>
        </ResponsiveContainer>
    );
}