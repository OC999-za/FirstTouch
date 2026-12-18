import { View, Text } from "react-native";
import Svg, { Circle, Line, Polygon, Text as SvgText } from "react-native-svg";

/**
 * Radar / spider chart for React Native.
 *
 * @param data      Array of { metric: string, value: number } (0–100)
 * @param size      Outer diameter in px
 * @param color     Line + dot color (defaults to theme primary)
 * @param gridColor Subtle ring color
 * @param labelColor Text color for labels
 * @param maxValue  Value that maps to the outermost ring (default 100)
 */
export default function RadarChart({
  data = [],
  size = 260,
  color = "#00a63e",
  gridColor = "rgba(0,0,0,0.12)",
  labelColor = "#53615b",
  maxValue = 100,
  showDots = true,
  fillOpacity = 0.25,
}) {
  if (!data || data.length < 3) {
    return (
      <View style={{ alignItems: "center", justifyContent: "center", padding: 24 }}>
        <Text style={{ color: labelColor, fontSize: 13 }}>
          Not enough metrics to plot
        </Text>
      </View>
    );
  }

  const cx = size / 2;
  const cy = size / 2;
  // Leave room for labels around the outside
  const radius = size / 2 - 36;
  const rings = 4;
  const n = data.length;
  const angleStep = (Math.PI * 2) / n;
  // Start at -90deg so the first axis points up
  const startAngle = -Math.PI / 2;

  const pointAt = (index, r) => {
    const angle = startAngle + index * angleStep;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  // Grid rings (concentric polygons)
  const gridPolys = Array.from({ length: rings }, (_, ri) => {
    const r = (radius * (ri + 1)) / rings;
    return data
      .map((_, i) => {
        const p = pointAt(i, r);
        return `${p.x},${p.y}`;
      })
      .join(" ");
  });

  // Spokes
  const spokes = data.map((_, i) => pointAt(i, radius));

  // Data polygon
  const dataPoly = data
    .map((d, i) => {
      const ratio = Math.max(0, Math.min(1, (d.value ?? 0) / maxValue));
      const p = pointAt(i, radius * ratio);
      return `${p.x},${p.y}`;
    })
    .join(" ");

  // Data dots
  const dataDots = data.map((d, i) => {
    const ratio = Math.max(0, Math.min(1, (d.value ?? 0) / maxValue));
    return pointAt(i, radius * ratio);
  });

  // Label positions (just outside the outer ring)
  const labelRadius = radius + 18;

  return (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size}>
        {/* Grid rings */}
        {gridPolys.map((points, i) => (
          <Polygon
            key={`ring-${i}`}
            points={points}
            fill="none"
            stroke={gridColor}
            strokeWidth={1}
          />
        ))}

        {/* Spokes */}
        {spokes.map((p, i) => (
          <Line
            key={`spoke-${i}`}
            x1={cx}
            y1={cy}
            x2={p.x}
            y2={p.y}
            stroke={gridColor}
            strokeWidth={1}
          />
        ))}

        {/* Data polygon */}
        <Polygon
          points={dataPoly}
          fill={color}
          fillOpacity={fillOpacity}
          stroke={color}
          strokeWidth={2}
        />

        {/* Data dots */}
        {showDots &&
          dataDots.map((p, i) => (
            <Circle
              key={`dot-${i}`}
              cx={p.x}
              cy={p.y}
              r={3.5}
              fill={color}
            />
          ))}

        {/* Axis labels */}
        {data.map((d, i) => {
          const angle = startAngle + i * angleStep;
          const lx = cx + labelRadius * Math.cos(angle);
          const ly = cy + labelRadius * Math.sin(angle);
          return (
            <SvgText
              key={`label-${i}`}
              x={lx}
              y={ly}
              fontSize={11}
              fontWeight="600"
              fill={labelColor}
              textAnchor="middle"
              alignmentBaseline="middle"
            >
              {d.metric}
            </SvgText>
          );
        })}
      </Svg>
    </View>
  );
}