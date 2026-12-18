import { View, StyleSheet } from "react-native";
import Svg, {
  Rect,
  Line,
  Circle,
  Path,
  Defs,
  Marker,
  G,
} from "react-native-svg";
import { useTheme } from "../context/ThemeContext";

export default function PitchBackground({ children, style }) {
  const { colors } = useTheme();
  const color = colors.primary;

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background }, style]}
    >
      {/* SVG pitch pattern — fixed behind content */}
      <View style={styles.svgContainer} pointerEvents="none">
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 320 220"
          preserveAspectRatio="xMidYMid slice"
          style={styles.svg}
        >
          {/* Pitch outline + markings */}
          <G fill="none" stroke={color} strokeWidth="1.2" opacity="0.15">
            <Rect x="20" y="20" width="280" height="180" rx="4" />
            <Line x1="160" y1="20" x2="160" y2="200" />
            <Circle cx="160" cy="110" r="28" />
            <Rect x="20" y="60" width="40" height="100" />
            <Rect x="260" y="60" width="40" height="100" />
          </G>

          {/* Player dots */}
          <G fill={color} opacity="0.15">
            <Circle cx="60" cy="110" r="3.5" />
            <Circle cx="110" cy="60" r="3.5" />
            <Circle cx="110" cy="160" r="3.5" />
            <Circle cx="160" cy="40" r="3.5" />
            <Circle cx="160" cy="180" r="3.5" />
            <Circle cx="210" cy="60" r="3.5" />
            <Circle cx="210" cy="160" r="3.5" />
            <Circle cx="260" cy="110" r="3.5" />
          </G>

          {/* Tactical arrows */}
          <Defs>
            <Marker
              id="arr"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <Path d="M0 0 L10 5 L0 10 z" fill={color} opacity="0.15" />
            </Marker>
          </Defs>
          <G fill="none" stroke={color} strokeWidth="1.1" opacity="0.15">
            <Path d="M115 65 L155 45" markerEnd="url(#arr)" />
            <Path d="M115 155 L155 175" markerEnd="url(#arr)" />
            <Path d="M215 65 L255 105" markerEnd="url(#arr)" />
          </G>
        </Svg>
      </View>

      {/* Screen content sits on top */}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  svgContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 1,
  },
  svg: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
});
