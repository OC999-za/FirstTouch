import React from "react";

export default function ShortlistedByPositionChart({ data }) {
    // data should be an object like { Strikers: 0, Midfielders: 0, ... }
    const entries = Object.entries(data).filter(([key]) => key !== 'Other');
    const maxVal = Math.max(...entries.map(([_, val]) => val), 1);

    const colors = {
        Strikers: "#ef4444",
        Midfielders: "#3b82f6",
        Defenders: "#22c55e",
        Goalkeepers: "#f59e0b",
    };

    return (
        <div className="space-y-3">
            {entries.map(([label, value]) => (
                <div key={label} className="space-y-1">
                    <div className="flex justify-between text-sm">
                        <span>{label}</span>
                        <span className="font-medium">{value}</span>
                    </div>
                    <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                        <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                                width: `${(value / maxVal) * 100}%`,
                                backgroundColor: colors[label] || "#8884d8",
                            }}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
}