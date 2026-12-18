import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { registerUser } from "../api/auth";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { Button, Input, Label, Card, StatGrid } from "../components/ui";
import PitchBackground from "../components/PitchBackground";
const INITIAL = {
  firstName: "",
  lastName: "",
  email: "",
  role: "",
  organisation: "",
  password: "",
  confirmPassword: "",
};

const ROLES = ["player", "coach", "recruiter"];

export default function RegisterScreen({ navigation }) {
  const { colors } = useTheme();
  const toast = useToast();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate() {
    const e = {};
    if (!form.firstName.trim()) e.firstName = "First name is required.";
    if (!form.lastName.trim()) e.lastName = "Last name is required.";
    if (!form.email.trim()) e.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = "Enter a valid email address.";
    if (!form.role) e.role = "Please select a role.";
    if (!form.organisation.trim()) e.organisation = "Organisation is required.";
    if (!form.password) e.password = "Password is required.";
    else if (form.password.length < 8)
      e.password = "Password must be at least 8 characters.";
    if (form.password !== form.confirmPassword)
      e.confirmPassword = "Passwords do not match.";
    return e;
  }

  async function handleRegister() {
    const e = validate();
    if (Object.keys(e).length > 0) {
      setErrors(e);
      return;
    }
    try {
      setLoading(true);
      await registerUser({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        role: form.role,
        password: form.password,
        phoneNumber: null,
      });
      toast.success("Account created. You can now sign in.");
      navigation.navigate("Login");
    } catch (error) {
      toast.error(error.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <PitchBackground>
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={0}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ paddingHorizontal: 24, paddingVertical: 48 }}>
          <View style={{ marginBottom: 32 }}>
            <Text
              style={{
                fontSize: 32,
                fontWeight: "bold",
                color: colors.foreground,
                textAlign: "center",
              }}
            >
              First Touch
            </Text>
            <Text
              style={{
                fontSize: 15,
                color: colors.mutedForeground,
                textAlign: "center",
                marginTop: 6,
              }}
            >
              Create your account
            </Text>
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
              Create account
            </Text>
            <Text
              style={{
                fontSize: 15,
                color: colors.mutedForeground,
                marginBottom: 24,
              }}
            >
              Select your role and complete your details.
            </Text>

            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Label>First Name</Label>
                <Input
                  value={form.firstName}
                  onChangeText={(v) => setField("firstName", v)}
                  placeholder="First name"
                  autoCapitalize="words"
                  error={errors.firstName}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Label>Last Name</Label>
                <Input
                  value={form.lastName}
                  onChangeText={(v) => setField("lastName", v)}
                  placeholder="Last name"
                  autoCapitalize="words"
                  error={errors.lastName}
                />
              </View>
            </View>

            <Label>Email</Label>
            <Input
              value={form.email}
              onChangeText={(v) => setField("email", v)}
              placeholder="you@example.com"
              keyboardType="email-address"
              error={errors.email}
            />

            <Label>Organisation / Team</Label>
            <Input
              value={form.organisation}
              onChangeText={(v) => setField("organisation", v)}
              placeholder="Club, academy, school..."
              autoCapitalize="words"
              error={errors.organisation}
            />

            <Label>Role</Label>
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 20 }}>
              {ROLES.map((role) => (
                <View key={role} style={{ flex: 1 }}>
                  <Button
                    variant={form.role === role ? "default" : "outline"}
                    onPress={() => setField("role", role)}
                  >
                    {role.charAt(0).toUpperCase() + role.slice(1)}
                  </Button>
                </View>
              ))}
            </View>
            {errors.role && (
              <Text
                style={{
                  color: colors.destructive,
                  fontSize: 13,
                  marginTop: -12,
                  marginBottom: 16,
                }}
              >
                {errors.role}
              </Text>
            )}

            <Label>Password</Label>
            <Input
              value={form.password}
              onChangeText={(v) => setField("password", v)}
              placeholder="Min 8 characters"
              secureTextEntry
              error={errors.password}
            />

            <Label>Confirm Password</Label>
            <Input
              value={form.confirmPassword}
              onChangeText={(v) => setField("confirmPassword", v)}
              placeholder="Confirm your password"
              secureTextEntry
              error={errors.confirmPassword}
            />

            <Button
              onPress={handleRegister}
              disabled={loading}
              style={{ marginTop: 8 }}
            >
              {loading ? "Submitting..." : "Create account"}
            </Button>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "center",
                marginTop: 24,
              }}
            >
              <Text style={{ fontSize: 15, color: colors.mutedForeground }}>
                Already have an account?{" "}
              </Text>
              <Text
                style={{
                  fontSize: 15,
                  color: colors.primary,
                  fontWeight: "500",
                }}
                onPress={() => navigation.navigate("Login")}
              >
                Sign in
              </Text>
            </View>
          </Card>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
    </PitchBackground>
  );
}
