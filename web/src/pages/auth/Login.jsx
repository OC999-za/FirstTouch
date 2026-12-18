import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/useAuth";
import { mockUsers } from "@/data/mockUsers";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ThemeSelector from "@/components/theme/ThemeSelector";
import loginBg from "@/assets/images/login-bg.jpeg";
import logo from "@/assets/images/logo.svg";
import BlurText from "@/components/ui/blur-text";
const ROLE_HOME = {
  coach: "/coach/dashboard",
  player: "/player/dashboard",
  recruiter: "/recruiter/dashboard",
  admin: "/admin/dashboard",
};


export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);

  function validate() {
    const e = {};
    if (!form.email.trim()) e.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = "Enter a valid email address.";
    if (!form.password) e.password = "Password is required.";
    return e;
  }

  function handleChange(ev) {
    const { id, value } = ev.target;
    setForm((prev) => ({ ...prev, [id]: value }));
    if (errors[id]) setErrors((prev) => ({ ...prev, [id]: undefined }));
    if (authError) setAuthError("");
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    const e2 = validate();

    if (Object.keys(e2).length > 0) {
      setErrors(e2);
      return;
    }

    try {
      setLoading(true);
      setAuthError("");
      const user = await login(form.email, form.password);

      // Navigate to the dashboard - ProtectedRoute will handle role checking
      const rolePath = user.role.toLowerCase();
      navigate(`/${rolePath}/dashboard`);
    } catch (error) {
      console.error("Login error:", error);
      setAuthError(error.message || "Invalid email or password.");
      setLoading(false);
    }
  }

  // Dev only — quick login still uses mock users
  async function quickLogin(mockUser) {
    try {
      const user = await login(mockUser.email, mockUser.password);
      const rolePath = user.role.toLowerCase();
      navigate(`/${rolePath}/dashboard`);
    } catch (error) {
      console.error("Quick login failed:", error);
      setAuthError("Quick login failed — make sure backend is running.");
    }
  }

  return (
    <main className="relative min-h-screen text-foreground">
      {/* Background image */}
      <div
        className="fixed inset-0 bg-center bg-cover -z-20"
        style={{ backgroundImage: `url(${loginBg})` }}
      />
      {/* Subtle overlay so the heading text stays legible without hiding the artwork */}
      <div className="fixed inset-0 -z-10 bg-black/25" />

      <div className="absolute p-1 rounded-full right-4 top-4 backdrop-blur-sm [&_button]:border-white/20 [&_button]:bg-white/10 [&_button]:text-white [&_button]:hover:bg-white/20">
        <ThemeSelector />
      </div>
      <div className="flex items-center justify-center min-h-screen px-4 py-10">
        <div className="w-full max-w-md space-y-6">
          <div className="grid items-center justify-center text-center">
            <img src={logo} alt="First Touch" className="mx-auto mb-4 h-14" />
            <BlurText
              className="mt-2 text-white/80 "
              text="Football scouting and player development platform"
            />
          </div>

          <Card className="text-white bg-black/35 backdrop-blur-xl ring-white/10">
            <CardHeader>
              <CardTitle>Sign in</CardTitle>
              <CardDescription className="text-white/70">
                Enter your details to access your workspace.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-5" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={handleChange}
                    className="border-transparent placeholder:text-Indigo-50"
                  />
                  {errors.email && (
                    <p className="text-sm text-destructive">{errors.email}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <Link
                      to="#"
                      className="text-sm text-primary hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={handleChange}
                    className="text-white border-transparent placeholder:text-Indigo-50"
                  />
                  {errors.password && (
                    <p className="text-sm text-destructive">
                      {errors.password}
                    </p>
                  )}
                </div>
                {authError && (
                  <p className="px-3 py-2 text-sm rounded-md bg-destructive/10 text-destructive">
                    {authError}
                  </p>
                )}
                <Button className="w-full" type="submit" disabled={loading}>
                  {loading ? "Signing in..." : "Sign in"}
                </Button>
              </form>

              <p className="mt-6 text-sm text-center text-white/70">
                Do not have an account?{" "}
                <Link to="/register" className="text-primary hover:underline">
                  Create account
                </Link>
              </p>
              <p className="mt-3 text-sm text-center text-white/70">
                Want to view public data?{" "}
                <Link to="/rankings" className="text-primary hover:underline">
                  View rankings
                </Link>
              </p>

              {/* Dev quick-login — remove before production */}
              {/*<div className="pt-6 mt-8 space-y-3 border-t border-dashed border-white/15">
                <p className="text-xs font-medium tracking-widest text-center uppercase text-white/50">
                  Dev quick login
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {mockUsers.map((user) => (
                    <Button
                      key={user.role}
                      variant="outline"
                      size="sm"
                      onClick={() => quickLogin(user)}
                      className="text-white capitalize border-white/20 bg-white/5 hover:bg-white/15"
                    >
                      {user.role}
                    </Button>
                  ))}
                </div>
              </div>*/}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
