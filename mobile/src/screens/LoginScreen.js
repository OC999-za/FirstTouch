import { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { Button, Input, Label, Card } from "../components/ui";
import Logo from "../../assets/images/logo-sidebar.svg";
import PitchBackground from "../components/PitchBackground";
export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const { colors } = useTheme();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState("");

  useFocusEffect(
    useCallback(() => {
      setAuthError("");
      setErrors({});
      setEmail("");
      setPassword("");
    }, []),
  );

  function validate() {
    const e = {};
    if (!email.trim()) e.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      e.email = "Enter a valid email address.";
    if (!password) e.password = "Password is required.";
    return e;
  }

  async function handleLogin() {
    const e = validate();
    if (Object.keys(e).length > 0) {
      setErrors(e);
      return;
    }
    try {
      setLoading(true);
      setErrors({});
      setAuthError("");

      await login(email, password);
    } catch (error) {
      console.error("Login error:", error);

      const errorMessage = error.message || "Invalid email or password.";

      if (
        errorMessage.toLowerCase().includes("players only") ||
        errorMessage.toLowerCase().includes("mobile")
      ) {
        toast.error("This app is for players only. Please use the web platform.");
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <PitchBackground>
    <KeyboardAvoidingView
      style={{ flex: 1}}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={0}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ paddingHorizontal: 24, paddingVertical: 28 }}>
          <View className="items-center mb-5">
            <Logo width={200} height={50} />
          </View>

          <Card>
            <Text
              style={{
                fontSize: 22,
                fontWeight: "bold",
                color: colors.foreground,
                marginBottom: 4,
              }}
            >
              Login
            </Text>
            <Text
              style={{
                fontSize: 15,
                color: colors.mutedForeground,
                marginBottom: 24,
              }}
            >
              Enter your player credentials to access your profile.
            </Text>

            {authError ? (
              <View
                style={{
                  backgroundColor: colors.destructive + "15",
                  padding: 12,
                  borderRadius: 8,
                  marginBottom: 16,
                  borderWidth: 1,
                  borderColor: colors.destructive + "30",
                }}
              >
                <Text style={{ color: colors.destructive, fontSize: 14 }}>
                  {authError}
                </Text>
              </View>
            ) : null}

            <Label>Email</Label>
            <Input
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                setErrors((p) => ({ ...p, email: undefined }));
                setAuthError("");
              }}
              placeholder="you@example.com"
              keyboardType="email-address"
              error={errors.email}
            />

            <Label>Password</Label>
            <Input
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                setErrors((p) => ({ ...p, password: undefined }));
                setAuthError("");
              }}
              placeholder="Enter your password"
              secureTextEntry
              error={errors.password}
            />

            <Button
              onPress={handleLogin}
              disabled={loading}
              style={{ marginTop: 8 }}
            >
              {loading ? "Signing in..." : "Sign in"}
            </Button>

            {/*<View
              style={{
                flexDirection: "row",
                justifyContent: "center",
                marginTop: 24,
              }}
            >
              <Text style={{ fontSize: 15, color: colors.mutedForeground }}>
                Don't have an account?{" "}
              </Text>
              <Text
                style={{
                  fontSize: 15,
                  color: colors.primary,
                  fontWeight: "500",
                }}
                onPress={() => navigation.navigate("Register")}
              >
                Create account
              </Text>
            </View>*/}

            <View style={{ alignItems: "center", marginTop: 12 }}>
              <Text
                style={{
                  fontSize: 15,
                  color: colors.primary,
                  fontWeight: "500",
                }}
                onPress={() => navigation.navigate("Rankings")}
              >
                View public rankings
              </Text>
            </View>
          </Card>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
    </PitchBackground>
  );
}
