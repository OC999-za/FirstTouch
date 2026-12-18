import {
    ResponsiveContainer,
    BarChart,
    Bar,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip
} from "recharts";

export default function RegistrationStatusChart({ data }) {
    //Check if there is backend communication
     console.log("Chart Data:", data);
    return (
        <ResponsiveContainer width="100%" height={320}>
            <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />

                <XAxis dataKey="status" />

                <YAxis allowDecimals={false} />

                <Tooltip />

                <Bar
                    dataKey="total"
                    fill="#2563eb"
                    radius={[5,5,0,0]}
                />
            </BarChart>
        </ResponsiveContainer>
    );
}