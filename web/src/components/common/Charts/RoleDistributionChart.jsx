import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend,
    ResponsiveContainer
} from "recharts";

const COLORS = [
    "#3b82f6",
    "#22c55e",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6"
];

export default function RoleDistributionChart({ data }) {

    console.log("Chart Data:", data);
    return (
        <ResponsiveContainer
            width="100%"
            height={320}
        >
            <Tooltip
                formatter={(value) => [`${value} users`, "Count"]}
            />
            <Legend
                verticalAlign="bottom"
                height={36}
            />
            <PieChart>
                <Pie
                data={data}
                dataKey="total"
                nameKey="role"
                outerRadius={110}
                label={({ percent }) =>
                    `${(percent * 100).toFixed(0)}%`
                }

                >
                    {data.map((entry,index)=>(
                        <Cell
                            key={index}
                            fill={COLORS[index % COLORS.length]}
                        />
                    ))}
                </Pie>
                <Tooltip/>
                <Legend/>
            </PieChart>
        </ResponsiveContainer>
    );
}

