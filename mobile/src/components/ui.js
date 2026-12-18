import { View, Text, TouchableOpacity, TextInput, Platform} from "react-native";
import { useTheme } from "../context/ThemeContext";

export function Card({ children, style }) {
  const { colors, isDark } = useTheme();

  const shadowColor = colors.shadowColor ?? "#2a6b56";
  const radius = 32;
  const padding = 24;

  const cardBody = (
    <View
      style={[
        {
          backgroundColor: colors.card,
          borderRadius: radius,
          padding,
          borderWidth: 1,
          borderColor: isDark
            ? "rgba(236,239,232,0.10)" 
            : "rgba(16,21,18,0.05)",  
        },
        style,
      ]}
    >
      {children}
    </View>
  );

  if (Platform.OS === "android") {
    return (
      <View style={{ marginBottom: 16 }}>
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 2,
            left: 2,
            right: -2,
            bottom: -2,
            backgroundColor: shadowColor,
            borderRadius: radius,
          }}
        />
        {cardBody}
      </View>
    );
  }

  return (
    <View style={{ marginBottom: 16 }}>
      <View
        style={{
          shadowColor,
          shadowOffset: { width: 2, height: 2 },
          shadowOpacity: 1,
          shadowRadius: 0, 
          borderRadius: radius,
        }}
      >
        {cardBody}
      </View>
    </View>
  );
}

export function CardTitle({ children, style }) {
  const { colors } = useTheme();
  return (
    <Text
      style={[
        {
          color: colors.foreground,
          fontSize: 16,
          fontWeight: "500",
          marginBottom: 4,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function CardDescription({ children, style }) {
  const { colors } = useTheme();
  return (
    <Text style={[{ color: colors.mutedForeground, fontSize: 14 }, style]}>
      {children}
    </Text>
  );
}

export function Badge({ children, variant = "default", style }) {
  const { colors } = useTheme();

  const variants = {
    default: {
      bg: colors.primary,
      text: colors.primaryForeground,
      border: "transparent",
      borderRadius: 32,
    },
    secondary: {
      bg: colors.secondary,
      text: colors.secondaryForeground,
      border: "transparent",
      borderRadius: 32,
    },
    destructive: {
      bg: colors.destructive,
      text: "#ffffff",
      border: "transparent",
      borderRadius: 32,
    },
    outline: {
      bg: "transparent",
      text: colors.foreground,
      border: colors.border,
      borderRadius: 32,
    },
  };

  const v = variants[variant];

  return (
    <View
      style={[
        {
          paddingHorizontal: 10,
          paddingVertical: 4,
          alignSelf: "flex-start",
          backgroundColor: v.bg,
          borderWidth: 1,
          borderColor: v.border,
          borderRadius: v.borderRadius,
        },
        style,
      ]}
    >
      <Text style={{ fontSize: 13, fontWeight: "500", color: v.text }}>
        {children}
      </Text>
    </View>
  );
}

export function Button({
  children,
  onPress,
  variant = "default",
  disabled = false,
  style,
}) {
  const { colors } = useTheme();

  const variants = {
    default: {
      bg: colors.primary,
      text: colors.primaryForeground,
      border: "transparent",
      borderRadius: 32,
    },
    outline: {
      bg: "transparent",
      text: colors.foreground,
      border: colors.border,
      borderRadius: 32,
    },
    destructive: {
      bg: "transparent",
      text: colors.destructive,
      border: colors.destructive,
      borderRadius: 32,
    },
    ghost: {
      bg: "transparent",
      text: colors.foreground,
      border: "transparent",
      borderRadius: 32,
    },
  };

  const v = variants[variant];

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      style={[
        {
          paddingVertical: 16,
          paddingHorizontal: 20,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: v.bg,
          borderWidth: 1,
          borderColor: v.border,
          opacity: disabled ? 0.5 : 1,
          borderRadius: v.borderRadius,
        },
        style,
      ]}
    >
      <Text style={{ fontSize: 15, fontWeight: "600", color: v.text }}>
        {children}
      </Text>
    </TouchableOpacity>
  );
}

export function Input({
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  autoCapitalize,
  error,
  style,
}) {
  const { colors } = useTheme();

  return (
    <View style={{ marginBottom: 20 }}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize || "none"}
        style={[
          {
            borderWidth: 1,
            borderColor: error ? colors.destructive : colors.input,
            backgroundColor: colors.background,
            paddingHorizontal: 16,
            paddingVertical: 16,
            fontSize: 16,
            color: colors.foreground,
            borderRadius: 32,
          },
          style,
        ]}
      />
      {error && (
        <Text style={{ color: colors.destructive, fontSize: 13, marginTop: 6 }}>
          {error}
        </Text>
      )}
    </View>
  );
}

export function Label({ children, style }) {
  const { colors } = useTheme();
  return (
    <Text
      style={[
        {
          fontSize: 15,
          fontWeight: "500",
          color: colors.foreground,
          marginBottom: 8,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Separator({ style }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        { height: 1, backgroundColor: colors.border, marginVertical: 12 },
        style,
      ]}
    />
  );
}
{/* StatCard */}

const GRID_GAP = 12;

export function StatGrid({ children, style }) {
  const items = Array.isArray(children) ? children : [children];

  return (
    <View
      style={[
        {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: GRID_GAP,
        },
        style,
      ]}
    >
      {items.map((child, i) => (
        <View
          key={i}
          style={{

            flexBasis: "45%",
            flexGrow: 1,
            minWidth: 0, 
          }}
        >
          {child}
        </View>
      ))}
      {items.length % 2 === 1 && <View style={{ flexBasis: "45%", flexGrow: 1 }} />}
    </View>
  );
}

export function StatCard({ title, value, note, style }) {
  const { colors } = useTheme();

  return (
    <Card
      style={[
        {
          // No flex: 1 — the grid cell controls the width.
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 32,
          padding: 16,
          justifyContent: "center",
          minHeight: 96, // keeps both cards in a row equal height
        },
        style,
      ]}
    >
      <Text
        numberOfLines={1}
        style={{
          color: colors.mutedForeground,
          fontSize: 12,
          marginBottom: 6,
        }}
      >
        {title}
      </Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          color: colors.foreground,
          fontSize: 22,
          fontWeight: "700",
        }}
      >
        {value}
      </Text>
      {note && (
        <Text
          numberOfLines={2}
          style={{
            color: colors.mutedForeground,
            fontSize: 11,
            marginTop: 4,
          }}
        >
          {note}
        </Text>
      )}
    </Card>
  );
}

export function SectionTitle({ children, style }) {
  const { colors } = useTheme();
  return (
    <Text
      style={[
        {
          marginBottom: 16,
          fontSize: 18,
          fontWeight: "bold",
          color: colors.foreground,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

