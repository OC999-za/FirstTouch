import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { recruiterApi } from "@/lib/api/recruiterApi";

// ── Constants ─────────────────────────────────────────────────────────────────

const POSITIONS = [
  "ST",
  "LW",
  "RW",
  "CAM",
  "CM",
  "CDM",
  "CB",
  "LB",
  "RB",
  "GK",
];
const FORMATIONS = ["4-3-3", "4-2-3-1", "4-4-2", "3-5-2", "5-3-2", "4-1-4-1"];
const FOOT_OPTIONS = ["LEFT", "RIGHT", "BOTH", "ANY"];
const REGIONS = [
  "Eastern Cape",
  "Free State",
  "Ekurhuleni",
  "Limpopo",
];
const COMPETITIONS = [
  "SAB League",
  "Development League",
  "Friendly",
  "Provincial Cup",
  "National Youth League",
];
const TABS = ["Profile", "Preferences", "Intelligence", "Filters"];

const DEFAULT_PROFILE = {
  firstName: "",
  lastName: "",
  email: "",
  phoneNumber: "",
  teamName: null,
};

const DEFAULT_PREFS = {
  priorityPositions: [],
  secondaryPositions: [],
  positionVersatility: "Specialist",
  preferredFormation: "4-3-3",
  minOverallRating: 6.0,
  minMatchRating: 6.0,
  recentFormWindow: 3,
  minGoals: 0,
  minAssists: 0,
  minDevelopmentScore: 0,
  improvementTrend: null,
  minHeightCM: null,
  maxHeightCM: null,
  minWeightKG: null,
  maxWeightKG: null,
  preferredFoot: "ANY",
  targetAgeMin: null,
  targetAgeMax: null,
  targetRegions: [],
  targetCompetitions: [],
  availability: "Any",
  boostRecentShortlist: true,
  diversityBoost: false,
  unseenPriority: true,
  teamVariety: true,
  minMatchesPlayed: 0,
  minAvgMinutes: 0,
  recentAppearances: "All",
};

// ── Reusable sub-components ────────────────────────────────────────────────────

function SettingsSection({ title, children }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">{children}</CardContent>
    </Card>
  );
}

function FieldRow({ label, children, hint }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function SelectField({ value, onChange, options, placeholder }) {
  return (
    <select
      value={value || ""}
      onChange={(e) => onChange(e.target.value)}
      className="flex h-9 w-full border border-input bg-background px-3 py-1 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value ?? o} value={o.value ?? o}>
          {o.label ?? o}
        </option>
      ))}
    </select>
  );
}

function MultiSelect({ options, selected, onChange }) {
  function toggle(value) {
    onChange(
      selected.includes(value)
        ? selected.filter((v) => v !== value)
        : [...selected, value],
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => toggle(option)}
          className={`h-8 px-3 text-xs font-medium border transition-colors ${
            selected.includes(option)
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-background text-muted-foreground border-border hover:text-foreground"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

function SliderField({ label, value, min, max, step, onChange, suffix = "" }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <span className="text-sm font-semibold text-primary">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 accent-primary cursor-pointer"
      />
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>
          {min}
          {suffix}
        </span>
        <span>
          {max}
          {suffix}
        </span>
      </div>
    </div>
  );
}

function ToggleField({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-border last:border-0">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {description && (
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center transition-colors ${
          checked ? "bg-primary" : "bg-muted"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform bg-white transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

function RangeInputs({
  labelMin,
  labelMax,
  min,
  max,
  onMinChange,
  onMaxChange,
}) {
  return (
    <div className="flex items-center gap-3">
      <Input
        type="number"
        placeholder="Min"
        value={min ?? ""}
        onChange={(e) => onMinChange(parseInt(e.target.value) || null)}
        className="w-24"
      />
      <span className="text-sm text-muted-foreground">to</span>
      <Input
        type="number"
        placeholder="Max"
        value={max ?? ""}
        onChange={(e) => onMaxChange(parseInt(e.target.value) || null)}
        className="w-24"
      />
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export default function RecruiterPresets() {
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [activeTab, setActiveTab] = useState("Profile");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  // ── Fetch profile from backend ──
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const response = await recruiterApi.getProfile();
        const data = response.data || response;
        if (data?.success) {
          const p = data.profile || {};

          // Set profile fields
          setProfile({
            firstName: p.firstName || "",
            lastName: p.lastName || "",
            email: p.email || "",
            phoneNumber: p.phoneNumber || "",
            teamName: p.teamName || null,
          });

          // Set preferences (handle stringified arrays)
          setPrefs({
            priorityPositions: Array.isArray(p.priorityPositions)
              ? p.priorityPositions
              : p.priorityPositions
                ? p.priorityPositions.split(",").map((s) => s.trim())
                : [],
            secondaryPositions: Array.isArray(p.secondaryPositions)
              ? p.secondaryPositions
              : p.secondaryPositions
                ? p.secondaryPositions.split(",").map((s) => s.trim())
                : [],
            positionVersatility: p.positionVersatility || "Specialist",
            preferredFormation: p.preferredFormation || "4-3-3",
            minOverallRating: p.minOverallRating ?? 6.0,
            minMatchRating: p.minMatchRating ?? 6.0,
            recentFormWindow: p.recentFormWindow ?? 3,
            minGoals: p.minGoals ?? 0,
            minAssists: p.minAssists ?? 0,
            minDevelopmentScore: p.minDevelopmentScore ?? 0,
            improvementTrend: p.improvementTrend || null,
            minHeightCM: p.minHeightCM || null,
            maxHeightCM: p.maxHeightCM || null,
            minWeightKG: p.minWeightKG || null,
            maxWeightKG: p.maxWeightKG || null,
            preferredFoot: p.preferredFoot || "ANY",
            targetAgeMin: p.targetAgeMin || null,
            targetAgeMax: p.targetAgeMax || null,
            targetRegions: Array.isArray(p.targetRegions)
              ? p.targetRegions
              : p.targetRegions
                ? p.targetRegions.split(",").map((s) => s.trim())
                : [],
            targetCompetitions: Array.isArray(p.targetCompetitions)
              ? p.targetCompetitions
              : p.targetCompetitions
                ? p.targetCompetitions.split(",").map((s) => s.trim())
                : [],
            availability: p.availability || "Any",
            boostRecentShortlist: p.boostRecentShortlist ?? true,
            diversityBoost: p.diversityBoost ?? false,
            unseenPriority: p.unseenPriority ?? true,
            teamVariety: p.teamVariety ?? true,
            minMatchesPlayed: p.minMatchesPlayed ?? 0,
            minAvgMinutes: p.minAvgMinutes ?? 0,
            recentAppearances: p.recentAppearances || "All",
          });
          setError(null);
        } else {
          setError(data?.message || "Failed to load profile");
        }
      } catch (err) {
        console.error("Error fetching profile:", err);
        setError(err.message || "Network error. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  function handleProfileChange(field, value) {
    setProfile((prev) => ({ ...prev, [field]: value }));
  }

  function handlePrefsChange(field, value) {
    setPrefs((prev) => ({ ...prev, [field]: value }));
  }

  // ── Save to backend ──
  async function handleSave() {
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      // When saving, ensure arrays are properly formatted
      const { teamName, ...editableProfile } = profile;
      const payload = {
        ...editableProfile,
        ...prefs,
        // Ensure arrays are clean arrays, not strings
        priorityPositions: Array.isArray(prefs.priorityPositions)
          ? prefs.priorityPositions
          : [],
        secondaryPositions: Array.isArray(prefs.secondaryPositions)
          ? prefs.secondaryPositions
          : [],
        targetRegions: Array.isArray(prefs.targetRegions)
          ? prefs.targetRegions
          : [],
        targetCompetitions: Array.isArray(prefs.targetCompetitions)
          ? prefs.targetCompetitions
          : [],
      };

      await recruiterApi.updateProfile(payload);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error("Error saving settings:", err);
      setError(err.message || "Failed to save settings. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // ── Loading state ──
  if (loading) {
    return (
      <AppLayout role="recruiter" title="Presets">
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  // ── Error state ──
  if (error && !saving) {
    return (
      <AppLayout role="recruiter" title="Presets">
        <div className="flex items-center gap-3 px-4 py-3 text-sm border border-red-300 bg-red-50 text-red-700 rounded-md">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.reload()}
          >
            Retry
          </Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout role="recruiter" title="Presets">
      <div className="max-w-4xl mx-auto space-y-6">
        {/*<section>
          <h2 className="text-2xl font-bold tracking-tight">Presets</h2>
          <p className="text-muted-foreground">
            Manage your recruiter profile and scouting preferences.
          </p>
        </section>*/}

        {success && (
          <div className="flex items-center gap-2 px-4 py-3 text-sm border border-primary/30 bg-primary/5 text-primary">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Presets saved successfully.
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 px-4 py-3 text-sm border border-red-300 bg-red-50 text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`h-9 px-4 text-sm font-semibold border transition-colors ${
                activeTab === tab
                  ? "bg-primary/5 text-primary border-primary/30"
                  : "bg-background text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* ── Profile Tab ──────────────────────────────────────────────────── */}
        {activeTab === "Profile" && (
          <SettingsSection title="Recruiter Profile">
            <div className="grid gap-4 md:grid-cols-2">
              <FieldRow label="First Name">
                <Input
                  value={profile.firstName}
                  onChange={(e) =>
                    handleProfileChange("firstName", e.target.value)
                  }
                  placeholder="First name"
                />
              </FieldRow>
              <FieldRow label="Last Name">
                <Input
                  value={profile.lastName}
                  onChange={(e) =>
                    handleProfileChange("lastName", e.target.value)
                  }
                  placeholder="Last name"
                />
              </FieldRow>
            </div>

            <FieldRow label="Email">
              <Input
                type="email"
                value={profile.email}
                onChange={(e) => handleProfileChange("email", e.target.value)}
                placeholder="you@example.com"
              />
            </FieldRow>

            <FieldRow label="Phone">
              <Input
                value={profile.phoneNumber}
                onChange={(e) =>
                  handleProfileChange("phoneNumber", e.target.value)
                }
                placeholder="+27 82 123 4567"
              />
            </FieldRow>

            <FieldRow
              label="Team"
              hint="The team you recruit for, assigned by an admin."
            >
              <Input
                value={profile.teamName || "No team assigned yet"}
                disabled
                className="text-muted-foreground"
              />
            </FieldRow>

            <div className="flex justify-end">
              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                {saving ? "Saving..." : "Save Profile"}
              </Button>
            </div>
          </SettingsSection>
        )}

        {/* ── Preferences Tab ──────────────────────────────────────────────── */}
        {activeTab === "Preferences" && (
          <div className="space-y-5">
            <SettingsSection title="Position Preferences">
              <FieldRow
                label="Priority Positions"
                hint="Select the primary positions you are recruiting for."
              >
                <MultiSelect
                  options={POSITIONS}
                  selected={prefs.priorityPositions}
                  onChange={(v) => handlePrefsChange("priorityPositions", v)}
                />
              </FieldRow>

              <FieldRow
                label="Secondary Positions"
                hint="Players who can also play these positions will be considered."
              >
                <MultiSelect
                  options={POSITIONS}
                  selected={prefs.secondaryPositions}
                  onChange={(v) => handlePrefsChange("secondaryPositions", v)}
                />
              </FieldRow>

              <div className="grid gap-4 md:grid-cols-2">
                <FieldRow label="Position Versatility">
                  <SelectField
                    value={prefs.positionVersatility}
                    onChange={(v) =>
                      handlePrefsChange("positionVersatility", v)
                    }
                    options={[
                      {
                        value: "Specialist",
                        label: "Specialist (one position)",
                      },
                      {
                        value: "Versatile",
                        label: "Versatile (multiple positions)",
                      },
                    ]}
                  />
                </FieldRow>

                <FieldRow label="Preferred Formation">
                  <SelectField
                    value={prefs.preferredFormation}
                    onChange={(v) => handlePrefsChange("preferredFormation", v)}
                    options={FORMATIONS}
                  />
                </FieldRow>
              </div>
            </SettingsSection>

            <SettingsSection title="Recruitment Context">
              <div className="grid gap-4 md:grid-cols-2">
                <FieldRow label="Target Age Range">
                  <RangeInputs
                    min={prefs.targetAgeMin}
                    max={prefs.targetAgeMax}
                    onMinChange={(v) => handlePrefsChange("targetAgeMin", v)}
                    onMaxChange={(v) => handlePrefsChange("targetAgeMax", v)}
                  />
                </FieldRow>

                {/*<FieldRow label="Availability">
                  <SelectField
                    value={prefs.availability}
                    onChange={(v) => handlePrefsChange("availability", v)}
                    options={["Available Now", "Season-end", "Any"]}
                  />
                </FieldRow>*/}
              </div>

              <FieldRow label="Target Regions">
                <MultiSelect
                  options={REGIONS}
                  selected={prefs.targetRegions}
                  onChange={(v) => handlePrefsChange("targetRegions", v)}
                />
              </FieldRow>

              <FieldRow label="Target Competitions">
                <MultiSelect
                  options={COMPETITIONS}
                  selected={prefs.targetCompetitions}
                  onChange={(v) => handlePrefsChange("targetCompetitions", v)}
                />
              </FieldRow>
            </SettingsSection>

            <SettingsSection title="Physical Attributes">
              <div className="grid gap-4 md:grid-cols-2">
                <FieldRow label="Height (cm)">
                  <RangeInputs
                    min={prefs.minHeightCM}
                    max={prefs.maxHeightCM}
                    onMinChange={(v) => handlePrefsChange("minHeightCM", v)}
                    onMaxChange={(v) => handlePrefsChange("maxHeightCM", v)}
                  />
                </FieldRow>

                <FieldRow label="Weight (kg)">
                  <RangeInputs
                    min={prefs.minWeightKG}
                    max={prefs.maxWeightKG}
                    onMinChange={(v) => handlePrefsChange("minWeightKG", v)}
                    onMaxChange={(v) => handlePrefsChange("maxWeightKG", v)}
                  />
                </FieldRow>
              </div>

              <FieldRow label="Preferred Foot">
                <SelectField
                  value={prefs.preferredFoot}
                  onChange={(v) => handlePrefsChange("preferredFoot", v)}
                  options={FOOT_OPTIONS.map((f) => ({
                    value: f,
                    label: f === "ANY" ? "Any" : f,
                  }))}
                />
              </FieldRow>
            </SettingsSection>

            <div className="flex justify-end">
              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                {saving ? "Saving..." : "Save Preferences"}
              </Button>
            </div>
          </div>
        )}

        {/* ── Intelligence Tab ─────────────────────────────────────────────── */}
        {activeTab === "Intelligence" && (
          <SettingsSection title="Scouting Intelligence">
            <p className="text-sm text-muted-foreground">
              These settings shape how the recommendation algorithm surfaces
              players for you.
            </p>

            <ToggleField
              label="Boost Recent Shortlist"
              description="Show players similar to those you have recently shortlisted."
              checked={prefs.boostRecentShortlist}
              onChange={(v) => handlePrefsChange("boostRecentShortlist", v)}
            />
            <ToggleField
              label="Diversity Boost"
              description="Surface diverse profiles across different teams and regions."
              checked={prefs.diversityBoost}
              onChange={(v) => handlePrefsChange("diversityBoost", v)}
            />
            <ToggleField
              label="Unseen Players Priority"
              description="Prioritise players you have not yet viewed."
              checked={prefs.unseenPriority}
              onChange={(v) => handlePrefsChange("unseenPriority", v)}
            />
            <ToggleField
              label="Team Variety"
              description="Avoid surfacing too many players from the same team."
              checked={prefs.teamVariety}
              onChange={(v) => handlePrefsChange("teamVariety", v)}
            />

            <div className="flex justify-end pt-2">
              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                {saving ? "Saving..." : "Save Intelligence"}
              </Button>
            </div>
          </SettingsSection>
        )}

        {/* ── Filters Tab ──────────────────────────────────────────────────── */}
        {activeTab === "Filters" && (
          <div className="space-y-5">
            <SettingsSection title="Performance Filters">
              <SliderField
                label="Minimum Overall Rating"
                value={prefs.minOverallRating}
                min={0}
                max={10}
                step={0.5}
                onChange={(v) => handlePrefsChange("minOverallRating", v)}
              />
              <SliderField
                label="Minimum Match Rating"
                value={prefs.minMatchRating}
                min={0}
                max={10}
                step={0.5}
                onChange={(v) => handlePrefsChange("minMatchRating", v)}
              />

              <div className="grid gap-4 md:grid-cols-3">
                <FieldRow label="Min Goals">
                  <Input
                    type="number"
                    min={0}
                    value={prefs.minGoals}
                    onChange={(e) =>
                      handlePrefsChange(
                        "minGoals",
                        parseInt(e.target.value) || 0,
                      )
                    }
                  />
                </FieldRow>
                <FieldRow label="Min Assists">
                  <Input
                    type="number"
                    min={0}
                    value={prefs.minAssists}
                    onChange={(e) =>
                      handlePrefsChange(
                        "minAssists",
                        parseInt(e.target.value) || 0,
                      )
                    }
                  />
                </FieldRow>
                <FieldRow label="Form Window">
                  <SelectField
                    value={String(prefs.recentFormWindow)}
                    onChange={(v) =>
                      handlePrefsChange("recentFormWindow", parseInt(v))
                    }
                    options={[
                      { value: "3", label: "Last 3 matches" },
                      { value: "5", label: "Last 5 matches" },
                      { value: "10", label: "Last 10 matches" },
                    ]}
                  />
                </FieldRow>
              </div>
            </SettingsSection>

            <SettingsSection title="Development & Growth">
              <SliderField
                label="Minimum Development Score"
                value={prefs.minDevelopmentScore}
                min={0}
                max={100}
                step={5}
                suffix="%"
                onChange={(v) => handlePrefsChange("minDevelopmentScore", v)}
              />

              <FieldRow label="Improvement Trend">
                <SelectField
                  value={prefs.improvementTrend || "Any"}
                  onChange={(v) =>
                    handlePrefsChange(
                      "improvementTrend",
                      v === "Any" ? null : v,
                    )
                  }
                  options={["Any", "Rising", "Stable", "Declining"]}
                />
              </FieldRow>
            </SettingsSection>

            <SettingsSection title="Match Experience">
              <div className="grid gap-4 md:grid-cols-2">
                <FieldRow label="Min Matches Played">
                  <Input
                    type="number"
                    min={0}
                    value={prefs.minMatchesPlayed}
                    onChange={(e) =>
                      handlePrefsChange(
                        "minMatchesPlayed",
                        parseInt(e.target.value) || 0,
                      )
                    }
                  />
                </FieldRow>

                <SliderField
                  label="Min Avg Minutes Played"
                  value={prefs.minAvgMinutes}
                  min={0}
                  max={90}
                  step={5}
                  suffix=" mins"
                  onChange={(v) => handlePrefsChange("minAvgMinutes", v)}
                />
              </div>

              <FieldRow label="Recent Appearances">
                <SelectField
                  value={prefs.recentAppearances}
                  onChange={(v) => handlePrefsChange("recentAppearances", v)}
                  options={[
                    { value: "All", label: "All Time" },
                    { value: "Season", label: "This Season" },
                    { value: "90 Days", label: "Last 90 Days" },
                    { value: "30 Days", label: "Last 30 Days" },
                  ]}
                />
              </FieldRow>
            </SettingsSection>

            <div className="flex justify-end">
              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                {saving ? "Saving..." : "Save All Filters"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
