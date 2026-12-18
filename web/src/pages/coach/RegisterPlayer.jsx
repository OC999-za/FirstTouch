import { useState, useRef, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Shield, Upload, CheckCircle2, X } from "lucide-react";
import { playersApi } from "@/lib/api/players";
import { useToast } from "@/context/ToastContext";
import {
  mockPlayerPresets,
  generateDemoPhotoFile,
} from "@/data/mockRegisterPlayer";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

const POSITIONS = [
  "Goalkeeper",
  "Centre Back",
  "Left Back",
  "Right Back",
  "Defensive Midfielder",
  "Central Midfielder",
  "Attacking Midfielder",
  "Left Winger",
  "Right Winger",
  "Striker",
];

const INITIAL = {
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  email: "",
  phoneNumber: "",
  guardianContactNumber: "",
  guardianEmail: "",
  primaryPosition: "",
  jerseyNumber: "",
  heightinCM: "",
  WeightinKg: "",
  preferredFoot: "",
  weakfootRating: "",
  playStyle: "",
  medicalNotes: "",
};

const FEET = ["LEFT", "RIGHT", "BOTH"];

const RATINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function Field({ label, error, required, children }) {
  return (
    <div className="space-y-1.5">
      <Label>
        {label}
        {required && <span className="text-destructive ml-0.5">*</span>}
      </Label>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function SelectInput({ id, value, onChange, options, placeholder }) {
  return (
    <select
      id={id}
      value={value}
      onChange={onChange}
      className="flex h-9 w-full border border-input bg-background px-3 py-1 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

export default function RegisterPlayer() {
  const toast = useToast();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [consentParent, setConsentParent] = useState(false);
  const [consentPopia, setConsentPopia] = useState(false);
  const [consentErrors, setConsentErrors] = useState({});
  const [file, setFile] = useState(null);
  const [popiaForm, setPopiaForm] = useState(null);
  const [fileError, setFileError] = useState("");
  const [popiaFormError, setPopiaFormError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef();
  const popiaFormInputRef = useRef();
  const [date, setDate] = useState("");

  function handleChange(e) {
    const { id, value } = e.target;
    setForm((prev) => ({ ...prev, [id]: value }));
    if (errors[id]) setErrors((prev) => ({ ...prev, [id]: undefined }));
  }

  function handleFile(incoming) {
    setFileError("");
    if (!incoming) return;
    const maxSize = 5 * 1024 * 1024;
    const allowed = ["image/jpeg", "image/png", "image/jpg"];
    if (incoming.size > maxSize) {
      setFileError("File exceeds 5MB limit. Please choose a smaller file.");
      return;
    }
    if (!allowed.includes(incoming.type)) {
      setFileError("Invalid format. Please upload PDF, JPG or PNG.");
      return;
    }
    setFile(incoming);
  }

  function handlePopiaForm(incoming) {
    setPopiaFormError("");
    if (!incoming) return;

    const maxSize = 5 * 1024 * 1024;
    const allowed = [
      "image/jpeg",
      "image/png",
      "image/jpg",
      "application/pdf",
    ];

    if (incoming.size > maxSize) {
      setPopiaFormError("File exceeds 5MB limit. Please choose a smaller file.");
      return;
    }

    if (!allowed.includes(incoming.type)) {
      setPopiaFormError("Invalid format. Please upload PDF, JPG or PNG.");
      return;
    }

    setPopiaForm(incoming);
  }

  async function handleLoadRandomDemoPlayer() {
    const preset =
      mockPlayerPresets[Math.floor(Math.random() * mockPlayerPresets.length)];

    const { id, label, avatarColor, ...fields } = preset;
    setForm({ ...INITIAL, ...fields });
    setErrors({});
    setConsentParent(true);
    setConsentPopia(true);
    setConsentErrors({});
    setFileError("");
    setPopiaForm(null);
    setPopiaFormError("");

    try {
      const photo = await generateDemoPhotoFile(preset);
      setFile(photo);
    } catch (err) {
      console.error("Could not generate demo photo:", err);
    }
  }

  // Auto-fill with a random demo player on every page load/reload.
  useEffect(() => {
    handleLoadRandomDemoPlayer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function validate() {
    const e = {};

    if (!form.firstName.trim()) e.firstName = "First name is required.";

    if (!form.lastName.trim()) e.lastName = "Last name is required.";

    if (!form.dateOfBirth) e.dateOfBirth = "Date of birth is required.";

    if (!form.email.trim()) e.email = "Email is required.";

    if (!form.phoneNumber.trim())
      e.phoneNumber = "Player phone number is required.";

    if (!form.guardianContactNumber.trim())
      e.guardianContactNumber = "Guardian phone number is required.";

    if (!form.guardianEmail.trim())
      e.guardianEmail = "Guardian email is required.";

    if (!form.primaryPosition) e.primaryPosition = "Position is required.";

    if (!form.jerseyNumber) e.jerseyNumber = "Jersey number is required.";

    if (!form.heightinCM) e.heightinCM = "Height is required.";

    if (!form.WeightinKg) e.WeightinKg = "Weight is required.";

    if (!form.preferredFoot) e.preferredFoot = "Preferred foot is required.";

    if (!form.weakfootRating)
      e.weakfootRating = "Weak foot rating is required.";

    return e;
  }

  function validateConsent() {
    const e = {};
    if (!consentParent)
      e.consentParent = "You must confirm parent/guardian consent.";
    if (!consentPopia)
      e.consentPopia = "You must agree to POPIA data processing terms.";
    if (!popiaForm) e.popiaForm = "Please upload the POPIA Compliance Form.";
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const formErrors = validate();
    const consentErr = validateConsent();

    setErrors(formErrors);
    setConsentErrors(consentErr);

    if (
      Object.keys(formErrors).length > 0 ||
      Object.keys(consentErr).length > 0
    ) {
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();

    setSuccess(true);
    console.log("Success set to true");
    //setSuccess(true);
    //setTimeout(() => {
    //  setSuccess(false);
    //}, 7000);
      // Add all text fields
      Object.keys(form).forEach((key) => {
        formData.append(key, form[key]);
      });

      // Add the player's image
      if (file) {
        formData.append("playerImage", file);
      }

      // Add the POPIA Compliance Form
      if (popiaForm) {
        formData.append("popiaComplianceFormURL", popiaForm);
      }

      const response = await playersApi.register(formData);

      console.log(response);

      setSuccess(true);
      console.log("Success set to true");
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
      }, 7000);

      setForm(INITIAL);
      setConsentParent(false);
      setConsentPopia(false);
      setFile(null);
      setPopiaForm(null);
      setPopiaFormError("");
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to register player");
    } finally {
      setLoading(false);
    }
  }
  console.log("Success:", success);

  return (
    <AppLayout role="coach" title="Register Player">
      <div className="max-w-3xl mx-auto space-y-5">
        <section className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleLoadRandomDemoPlayer}
          >
            Quick-fill demo player
          </Button>
        </section>

        {success && (
          <Card className="border-green-500 shadow-md bg-green-50">
            <CardContent className="flex items-start gap-4 py-5">
              <div className="p-2 bg-green-100 rounded-full">
                <CheckCircle2 className="text-green-600 w-7 h-7" />
              </div>

              <div className="flex-1">
                <h3 className="text-lg font-semibold text-green-700">
                  Player Registered Successfully!
                </h3>

                <p className="mt-2 text-sm text-gray-700">
                  The player has been added to your squad and a profile has been
                  created.
                </p>

                <p className="mt-2 text-sm text-gray-700">
                  An <strong>activation email</strong> has been sent to the
                  player containing the player's verification code.
                </p>

                <p className="mt-2 text-sm text-gray-700">
                  The player must verify their account using the activation code
                  before they can sign in to First Touch.
                </p>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSuccess(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </CardContent>
          </Card>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* ── Player Info ── */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Player Information</CardTitle>
                <Badge variant="secondary">U17 / Academy</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="First Name" required error={errors.firstName}>
                  <Input
                    id="firstName"
                    placeholder="e.g. Lethabo"
                    value={form.firstName}
                    onChange={handleChange}
                  />
                </Field>
                <Field label="Last Name" required error={errors.lastName}>
                  <Input
                    id="lastName"
                    placeholder="e.g. Mokoena"
                    value={form.lastName}
                    onChange={handleChange}
                  />
                </Field>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <Field
                  label="Date of Birth"
                  required
                  error={errors.dateOfBirth}
                >
                  <Input
                    id="dateOfBirth"
                    type="date"
                    placeholder="e.g. 2004-05-18"
                    value={form.dateOfBirth}
                    onChange={handleChange}
                  />
                </Field>
                <Field label="Position" required error={errors.primaryPosition}>
                  <SelectInput
                    id="primaryPosition"
                    value={form.primaryPosition}
                    onChange={handleChange}
                    options={POSITIONS}
                    placeholder="Select position"
                  />
                </Field>
                <Field label="Jersey Number">
                  <Input
                    id="jerseyNumber"
                    placeholder="e.g. 7"
                    value={form.jerseyNumber}
                    onChange={handleChange}
                  />
                </Field>
              </div>

              <Field label="Play Style" required error={errors.playStyle}>
                <Input
                  id="playStyle"
                  placeholder="e.g. An aggressive striker who leads the line with physical..."
                  value={form.playStyle}
                  onChange={handleChange}
                />
              </Field>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Height (cm)">
                  <Input
                    id="heightinCM"
                    placeholder="e.g. 175 "
                    value={form.heightinCM}
                    onChange={handleChange}
                  />
                </Field>
                <Field label="Weight (kg)">
                  <Input
                    id="WeightinKg"
                    placeholder="e.g. 65"
                    value={form.WeightinKg}
                    onChange={handleChange}
                  />
                </Field>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label="Preferred Foot"
                  required
                  error={errors.preferredFoot}
                >
                  <SelectInput
                    id="preferredFoot"
                    value={form.preferredFoot}
                    onChange={handleChange}
                    options={FEET}
                    placeholder="Select foot"
                  />
                </Field>
                <Field
                  label="Weak Foot Rating"
                  required
                  error={errors.weakfootRating}
                >
                  <SelectInput
                    id="weakfootRating"
                    value={form.weakfootRating}
                    onChange={handleChange}
                    options={RATINGS}
                    placeholder="Select rating"
                  />
                </Field>
              </div>
            </CardContent>
          </Card>

          {/* ── Contact Information ── */}
          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <Field label="Player Phone">
                  <Input
                    id="phoneNumber"
                    type="tel"
                    placeholder="+27 61 234 5678"
                    value={form.phoneNumber}
                    onChange={handleChange}
                  />
                </Field>
                <Field
                  label="Guardian / Parent Phone"
                  required
                  error={errors.guardianContactNumber}
                >
                  <Input
                    id="guardianContactNumber"
                    type="tel"
                    placeholder="Guardian mobile"
                    value={form.guardianContactNumber}
                    onChange={handleChange}
                  />
                </Field>
                <Field label="Guardian Email">
                  <Input
                    id="guardianEmail"
                    type="email"
                    placeholder="parent@example.com"
                    value={form.guardianEmail}
                    onChange={handleChange}
                  />
                </Field>
              </div>

              <Field label="Player Email">
                <Input
                  id="email"
                  type="email"
                  placeholder="player@example.com"
                  value={form.email}
                  onChange={handleChange}
                />
              </Field>

              <p className="text-xs text-muted-foreground">
                Guardian contact is required for emergency communication and
                consent verification.
              </p>
            </CardContent>
          </Card>

          {/* ── Medical Notes ── */}
          <Card>
            <CardHeader>
              <CardTitle>
                Medical Notes{" "}
                <span className="text-sm font-normal text-muted-foreground">
                  (optional)
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Textarea
                id="medicalNotes"
                rows={3}
                placeholder="Allergies, medical conditions, or special requirements..."
                value={form.medicalNotes}
                onChange={handleChange}
              />
              <p className="text-xs text-muted-foreground">
                This information is stored securely and shared only with
                coaching staff.
              </p>
            </CardContent>
          </Card>

          {/* ── Profile Photo ── */}
          <Card>
            <CardHeader>
              <CardTitle>Profile Photo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {/* File upload */}
              <div className="space-y-2">
                <Label>
                  Upload Player Photo: Accepted formats: JPG, PNG (max 5MB).
                  <span className="text-destructive">*</span>
                </Label>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    handleFile(e.dataTransfer.files[0]);
                  }}
                  className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed px-6 py-8 cursor-pointer transition-colors ${
                    dragOver
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50 hover:bg-muted/30"
                  }`}
                >
                  <Upload className="w-6 h-6 text-muted-foreground" />
                  <p className="text-sm text-center text-muted-foreground">
                    Click or drag file to upload
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) => handleFile(e.target.files[0])}
                  />
                </div>

                {/* File status */}
                {file ? (
                  <div className="flex items-center gap-2 px-3 py-2 text-sm border border-primary/30 bg-primary/5 text-primary">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span className="flex-1 truncate">
                      {file.name} ({(file.size / 1024).toFixed(1)} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setFile(null);
                        fileInputRef.current.value = "";
                      }}
                      className="shrink-0 hover:text-destructive"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Accepted formats: PDF, JPG, PNG (max 5MB). Proof of consent
                    required for minors.
                  </p>
                )}

                {fileError && (
                  <p className="text-sm text-destructive">{fileError}</p>
                )}
                {consentErrors.file && !file && (
                  <p className="text-sm text-destructive">
                    {consentErrors.file}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* ── POPIA Compliance ── */}
          <Card>
            <CardHeader>
              <CardTitle>
                POPIA Compliance{" "}
                <span className="text-sm text-destructive">
                  (Required by law)
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Checkboxes */}
              <div className="space-y-3">
                <label className="flex gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentParent}
                    onChange={(e) => {
                      setConsentParent(e.target.checked);
                      if (e.target.checked)
                        setConsentErrors((p) => ({
                          ...p,
                          consentParent: undefined,
                        }));
                    }}
                    className="mt-0.5 h-4 w-4 accent-primary shrink-0"
                  />
                  <span className="text-sm leading-relaxed">
                    I confirm that I have obtained{" "}
                    <strong>parent/guardian consent</strong> for this player to
                    participate and for their data to be processed on First
                    Touch.
                  </span>
                </label>
                {consentErrors.consentParent && (
                  <p className="text-sm text-destructive pl-7">
                    {consentErrors.consentParent}
                  </p>
                )}

                <label className="flex gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentPopia}
                    onChange={(e) => {
                      setConsentPopia(e.target.checked);
                      if (e.target.checked)
                        setConsentErrors((p) => ({
                          ...p,
                          consentPopia: undefined,
                        }));
                    }}
                    className="mt-0.5 h-4 w-4 accent-primary shrink-0"
                  />
                  <span className="text-sm leading-relaxed">
                    I agree that all personal data is processed in accordance
                    with{" "}
                    <strong>
                      POPIA (Protection of Personal Information Act)
                    </strong>
                    . First Touch will store this data confidentially and use it
                    solely for the purposes of player management and
                    recruitment.
                  </span>
                </label>
                {consentErrors.consentPopia && (
                  <p className="text-sm text-destructive pl-7">
                    {consentErrors.consentPopia}
                  </p>
                )}
              </div>


              {/* POPIA Compliance Form */}
              <div className="space-y-2">
                <Label>
                  POPIA Compliance Form: Accepted formats: PDF, JPG, PNG (max 5MB).
                  <span className="text-destructive">*</span>
                </Label>

                <div
                  onClick={() => popiaFormInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handlePopiaForm(e.dataTransfer.files[0]);
                  }}
                  className="flex flex-col items-center justify-center gap-2 px-6 py-8 transition-colors border-2 border-dashed cursor-pointer border-border hover:border-primary/50 hover:bg-muted/30"
                >
                  <Upload className="w-6 h-6 text-muted-foreground" />
                  <p className="text-sm text-center text-muted-foreground">
                    Click or drag file to upload
                  </p>
                  <input
                    ref={popiaFormInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) => handlePopiaForm(e.target.files[0])}
                  />
                </div>

                {popiaForm ? (
                  <div className="flex items-center gap-2 px-3 py-2 text-sm border border-primary/30 bg-primary/5 text-primary">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span className="flex-1 truncate">
                      {popiaForm.name} ({(popiaForm.size / 1024).toFixed(1)} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPopiaForm(null);
                        if (popiaFormInputRef.current) {
                          popiaFormInputRef.current.value = "";
                        }
                      }}
                      className="shrink-0 hover:text-destructive"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Accepted formats: PDF, JPG, PNG (max 5MB). Proof of consent required for minors.
                  </p>
                )}

                {popiaFormError && (
                  <p className="text-sm text-destructive">{popiaFormError}</p>
                )}
                {consentErrors.popiaForm && !popiaForm && (
                  <p className="text-sm text-destructive">
                    {consentErrors.popiaForm}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* ── Actions ── */}
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              type="button"
              onClick={() => {
                setForm(INITIAL);
                setErrors({});
                setConsentErrors({});
                setConsentParent(false);
                setConsentPopia(false);
                setFile(null);
                setPopiaForm(null);
                setFileError("");
                setPopiaFormError("");
              }}
            >
              Clear Form
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Registering..." : "Register Player"}
            </Button>
          </div>
        </form>

        {/* ── Data Protection Info Card ── */}
        <div className="flex items-start gap-4 px-5 py-4 border border-primary/20 bg-primary/5">
          <Shield className="w-6 h-6 text-primary shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold">
              Data Protection & Player Safety
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              All player records are encrypted and stored securely. Uploaded
              consent forms are retained as part of the audit trail and are
              accessible only to authorised coaching staff and platform
              administrators.
            </p>
          </div>
        </div>
      </div>
      <AlertDialog open={success}>
        <AlertDialogContent>

          <AlertDialogHeader>

            <AlertDialogTitle className="text-green-600">
               Player Registered Successfully
            </AlertDialogTitle>

            <AlertDialogDescription className="pt-3 space-y-3">

              <p>
                The player has successfully been added to your squad.
              </p>

              <p>
                A <strong>temporary password</strong> and an
                <strong> activation code</strong> have been sent to the player's
                email address.
              </p>

              <p>
                The player must activate their account using the activation code
                before they can sign in to FirstTouch.
              </p>

            </AlertDialogDescription>

          </AlertDialogHeader>

          <AlertDialogFooter>

            <AlertDialogAction
              onClick={() => setSuccess(false)}
            >
              OK
            </AlertDialogAction>

          </AlertDialogFooter>

        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}
