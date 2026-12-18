import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/useAuth";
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
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxSeparator,
} from "@/components/ui/combobox";
import { SAFA_PROVINCES } from "@/data/safaDistricts";
import { FOOTBALL_DIVISIONS } from "@/data/footballDivisions";
import { CheckCircle2, Clock } from "lucide-react";

import loginBg from "@/assets/images/login-bg.jpeg";
import logo from "@/assets/images/logo.svg";

const INITIAL = {
  firstName: "",
  lastName: "",
  email: "",
  role: "",
  organisation: "",
  password: "",
  confirmPassword: "",
  district: "",
  mySaffaNumber: "",
  ageGroup: "",
  division: "",
};

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState("");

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

    // Role-specific fields
    if (form.role === "coach" || form.role === "recruiter") {
      if (!form.district) e.district = "Please select a district.";
    }
    if (form.role === "coach") {
      if (!form.ageGroup.trim()) e.ageGroup = "Age group is required.";
      if (!form.division) e.division = "Please select a division.";
    }

    return e;
  }

  function handleChange(ev) {
    const { id, value } = ev.target;
    setForm((prev) => {
      const next = { ...prev, [id]: value };
      // Switching role clears fields that only apply to the previous role
      if (id === "role") {
        next.district = "";
        next.mySaffaNumber = "";
        next.ageGroup = "";
        next.division = "";
      }
      return next;
    });
    if (errors[id]) setErrors((prev) => ({ ...prev, [id]: undefined }));
  }

  function setField(id, value) {
    setForm((prev) => ({ ...prev, [id]: value }));
    if (errors[id]) setErrors((prev) => ({ ...prev, [id]: undefined }));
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
      await register({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        role: form.role,
        password: form.password,
        organisation: form.organisation,
        phoneNumber: null,
        district: form.district || null,
        mySaffaNumber: form.mySaffaNumber || null,
        ageGroup: form.role === "coach" ? form.ageGroup : null,
        division: form.role === "coach" ? form.division : null,
      });

      // Do NOT navigate to dashboard — show pending screen instead
      setSubmittedEmail(form.email);
      setSubmitted(true);
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setLoading(false);
    }
  }

  // ── Success / pending screen ──────────────────────────────────────────────

  if (submitted) {
    return (
      <main className="relative min-h-screen text-foreground">
        {/* Background image */}
        <div
          className="fixed inset-0 bg-center bg-cover -z-20"
          style={{ backgroundImage: `url(${loginBg})` }}
        />
        {/* Subtle overlay so text stays legible without hiding the artwork */}
        <div className="fixed inset-0 -z-10 bg-black/25" />

        <div className="absolute p-1 rounded-full right-4 top-4 backdrop-blur-sm [&_button]:border-white/20 [&_button]:bg-white/10 [&_button]:text-white [&_button]:hover:bg-white/20">
          <ThemeSelector />
        </div>
        <div className="flex items-center justify-center min-h-screen px-4 py-10">
          <div className="w-full max-w-md space-y-6 text-center">
            <img src={logo} alt="First Touch" className="mx-auto h-14" />

            <div className="flex justify-center">
              <div className="flex items-center justify-center w-20 h-20 rounded-full bg-white/10 backdrop-blur-sm">
                <Clock className="w-10 h-10 text-white" />
              </div>
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">
                Registration submitted
              </h1>
              <p className="mt-2 text-white/70">
                Your account is pending approval from the platform
                administrator.
              </p>
            </div>

            <Card className="text-white bg-black/35 backdrop-blur-xl ring-white/10">
              <CardContent className="pt-6 space-y-4">
                <div className="flex items-start gap-3 text-left">
                  <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Account created</p>
                    <p className="text-xs text-white/60 mt-0.5">
                      Your details have been received and are under review.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-left">
                  <Clock className="w-5 h-5 text-white/60 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">
                      Approval within 24 hours
                    </p>
                    <p className="text-xs text-white/60 mt-0.5">
                      An administrator will review your registration. You will
                      receive a confirmation email at{" "}
                      <strong>{submittedEmail}</strong> once your account is
                      approved or if further information is required.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-left">
                  <CheckCircle2 className="w-5 h-5 text-white/60 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Then you can sign in</p>
                    <p className="text-xs text-white/60 mt-0.5">
                      Once approved, return to the sign in page and log in with
                      your registered email and password.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Link
              to="/login"
              className="inline-block text-sm text-primary hover:underline"
            >
              Return to sign in
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // ── Registration form ─────────────────────────────────────────────────────

  return (
    <main className="relative min-h-screen text-foreground">
      {/* Background image */}
      <div
        className="fixed inset-0 bg-center bg-cover -z-20"
        style={{ backgroundImage: `url(${loginBg})` }}
      />
      {/* Subtle overlay so text stays legible without hiding the artwork */}
      <div className="fixed inset-0 -z-10 bg-black/25" />

      <div className="absolute p-1 rounded-full right-4 top-4 backdrop-blur-sm [&_button]:border-white/20 [&_button]:bg-white/10 [&_button]:text-white [&_button]:hover:bg-white/20">
        <ThemeSelector />
      </div>

      <div className="flex items-center justify-center min-h-screen px-4 py-10">
        <div className="w-full max-w-2xl space-y-6">
          <div className="text-center">
            <img src={logo} alt="First Touch" className="mx-auto mb-4 h-14" />
            <p className="mt-2 text-white/80">
              Create your account and request access to the platform.
            </p>
          </div>

          <Card className="text-white bg-black/35 backdrop-blur-xl ring-white/10">
            <CardHeader>
              <CardTitle>Create account</CardTitle>
              <CardDescription className="text-white/70">
                Select your role and complete your registration details. Your
                account will be reviewed by an administrator before you can sign
                in.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form className="space-y-5" onSubmit={handleSubmit}>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      placeholder="Enter first name"
                      value={form.firstName}
                      onChange={handleChange}
                      className="text-white border-transparent placeholder:text-Indigo-50"
                    />
                    {errors.firstName && (
                      <p className="text-sm text-destructive">
                        {errors.firstName}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      placeholder="Enter last name"
                      value={form.lastName}
                      onChange={handleChange}
                      className="text-white border-transparent placeholder:text-Indigo-50"
                    />
                    {errors.lastName && (
                      <p className="text-sm text-destructive">
                        {errors.lastName}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={handleChange}
                      className="text-white border-transparent placeholder:text-Indigo-50"
                    />
                    {errors.email && (
                      <p className="text-sm text-destructive">{errors.email}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <select
                      id="role"
                      value={form.role}
                      onChange={handleChange}
                      className="flex h-9 w-full rounded-3xl border border-transparent bg-input/50 px-3 py-1 text-sm text-white outline-none transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <option value="" className="text-foreground">
                        Select role
                      </option>
                      <option value="coach" className="text-foreground">
                        Coach
                      </option>
                      <option value="recruiter" className="text-foreground">
                        Recruiter
                      </option>
                    </select>
                    {errors.role && (
                      <p className="text-sm text-destructive">{errors.role}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="organisation">Organisation / Club</Label>
                  <Input
                    id="organisation"
                    placeholder="Academy, club, agency, etc."
                    value={form.organisation}
                    onChange={handleChange}
                    className="text-white border-transparent placeholder:text-Indigo-50"
                  />
                  {errors.organisation && (
                    <p className="text-sm text-destructive">
                      {errors.organisation}
                    </p>
                  )}
                </div>

                {/* ── Role-specific fields ── */}
                {(form.role === "coach" || form.role === "recruiter") && (
                  <div className="pt-1 space-y-4 border-t border-white/10">
                    <p className="pt-4 text-xs font-medium tracking-wide uppercase text-white/50">
                      {form.role === "coach"
                        ? "Coach details"
                        : "Recruiter details"}
                    </p>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="district-combobox">District</Label>
                        <Combobox
                          value={form.district}
                          onValueChange={(v) => setField("district", v)}
                          showClear
                        >
                          <ComboboxInput
                            id="district-combobox"
                            placeholder="Select district"
                          />
                          <ComboboxContent>
                            <ComboboxEmpty>No district found.</ComboboxEmpty>
                            <ComboboxList>
                              {SAFA_PROVINCES.flatMap((p, i) =>
                                [
                                  <ComboboxGroup
                                    key={`group-${p.province}`}
                                    heading={p.province}
                                  >
                                    {p.districts.map((d) => (
                                      <ComboboxItem key={d} value={d}>
                                        {d}
                                      </ComboboxItem>
                                    ))}
                                  </ComboboxGroup>,
                                  i < SAFA_PROVINCES.length - 1 && (
                                    <ComboboxSeparator
                                      key={`sep-${p.province}`}
                                    />
                                  ),
                                ].filter(Boolean),
                              )}
                            </ComboboxList>
                          </ComboboxContent>
                        </Combobox>
                        {errors.district && (
                          <p className="text-sm text-destructive">
                            {errors.district}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="mySaffaNumber">
                          MySaffa#{" "}
                          <span className="font-normal text-white/50">
                            (optional)
                          </span>
                        </Label>
                        <Input
                          id="mySaffaNumber"
                          placeholder="e.g. SAFA-123456"
                          value={form.mySaffaNumber}
                          onChange={handleChange}
                          className="text-white border-transparent placeholder:text-Indigo-50"
                        />
                      </div>
                    </div>

                    {form.role === "coach" && (
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="ageGroup">Age Group</Label>
                          <Input
                            id="ageGroup"
                            placeholder="e.g. U18"
                            value={form.ageGroup}
                            onChange={handleChange}
                            className="text-white border-transparent placeholder:text-Indigo-50"
                          />
                          {errors.ageGroup && (
                            <p className="text-sm text-destructive">
                              {errors.ageGroup}
                            </p>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="division-combobox">Division</Label>
                          <Combobox
                            value={form.division}
                            onValueChange={(v) => setField("division", v)}
                            showClear
                          >
                            <ComboboxInput
                              id="division-combobox"
                              placeholder="Select division"
                            />
                            <ComboboxContent>
                              <ComboboxEmpty>No division found.</ComboboxEmpty>
                              <ComboboxList>
                                {FOOTBALL_DIVISIONS.map((d) => (
                                  <ComboboxItem key={d} value={d}>
                                    {d}
                                  </ComboboxItem>
                                ))}
                              </ComboboxList>
                            </ComboboxContent>
                          </Combobox>
                          {errors.division && (
                            <p className="text-sm text-destructive">
                              {errors.division}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="Create password (min 8 chars)"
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
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm Password</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      placeholder="Confirm password"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      className="text-white border-transparent placeholder:text-Indigo-50"
                    />
                    {errors.confirmPassword && (
                      <p className="text-sm text-destructive">
                        {errors.confirmPassword}
                      </p>
                    )}
                  </div>
                </div>

                {authError && (
                  <p className="px-3 py-2 text-sm rounded-md bg-destructive/10 text-destructive">
                    {authError}
                  </p>
                )}

                <Button className="w-full" type="submit" disabled={loading}>
                  {loading ? "Submitting..." : "Submit registration"}
                </Button>
              </form>

              <p className="mt-6 text-sm text-center text-white/70">
                Already have an account?{" "}
                <Link to="/login" className="text-primary hover:underline">
                  Sign in
                </Link>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
