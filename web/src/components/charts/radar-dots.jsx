// components/charts/radar-dots.jsx
import { TrendingUp } from "lucide-react";
import { PolarAngleAxis, PolarGrid, Radar, RadarChart } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

export default function RadarDots({
  data = [],
  config = {},
  dataKey = "value",
  nameKey = "metric",
  title = "Radar Chart",
  description = "Data overview",
  footer,
  footerIcon = <TrendingUp className="w-4 h-4" />,
}) {
  // If no data, show a placeholder
  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col w-full h-full p-4">
        <div className="mb-2 text-center">
          <h3 className="text-lg font-semibold">{title}</h3>
          <p className="text-sm text-muted-foreground">No metrics available</p>
        </div>
        <div className="flex items-center justify-center flex-1 min-h-0">
          <div className="flex items-center justify-center border-2 border-dashed rounded-full w-80 h-80 border-muted-foreground/20">
            <p className="text-sm text-muted-foreground">No data to display</p>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col w-full h-full p-4">
      <div className="mb-2 text-center">
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="flex items-center justify-center flex-1 min-h-0">
        <ChartContainer className="aspect-square w-80 h-80" config={config}>
          <RadarChart data={data}>
            <ChartTooltip content={<ChartTooltipContent />} cursor={false} />
            <PolarAngleAxis dataKey={nameKey} />
            <PolarGrid />
            <Radar
              dataKey={dataKey}
              dot={{ r: 4, fillOpacity: 1 }}
              fill={config[dataKey]?.color || "var(--color-primary)"}
              fillOpacity={0.6}
            />
          </RadarChart>
        </ChartContainer>
      </div>
      {footer && (
        <div className="flex flex-col gap-1 mt-2 text-sm text-center">
          <div className="flex items-center justify-center gap-2 font-medium leading-none">
            {footer} {footerIcon}
          </div>
        </div>
      )}
    </div>
  );
}
