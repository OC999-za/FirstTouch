/**
 * Demo presets for RegisterPlayer.jsx.
 *
 * Purely a presentation aid ; picking a preset just fills the form's local
 * React state (same as typing would), so nothing is sent anywhere and
 * nothing is saved until the coach actually clicks "Register Player".
 * Safe to use against the deployed environment.
 *
 * Field names match RegisterPlayer.jsx's `INITIAL` state object exactly,
 *
 * if that shape changes, update the presets below to match.
 */
export const mockPlayerPresets = [
  {
    id: "demo-striker",
    label: "Demo: Lethabo Mokoena (Striker)",
    avatarColor: "#0f766e",
    firstName: "Lethabo",
    lastName: "Mokoena",
    dateOfBirth: "2008-04-12",
    email: "lethabo.mokoena.demo@example.com",
    phoneNumber: "+27 71 234 5678",
    guardianContactNumber: "+27 82 345 6789",
    guardianEmail: "guardian.mokoena.demo@example.com",
    primaryPosition: "Striker",
    jerseyNumber: "9",
    heightinCM: "178",
    WeightinKg: "68",
    preferredFoot: "RIGHT",
    weakfootRating: "7",
    playStyle:
      "An aggressive striker who leads the line with physical presence and clinical finishing.",
    medicalNotes: "No known allergies.",
  },
  {
    id: "demo-midfielder",
    label: "Demo: Aiden Ndlovu (Central Midfielder)",
    avatarColor: "#1d4ed8",
    firstName: "Aiden",
    lastName: "Ndlovu",
    dateOfBirth: "2007-11-03",
    email: "aiden.ndlovu.demo@example.com",
    phoneNumber: "+27 72 345 6789",
    guardianContactNumber: "+27 83 456 7890",
    guardianEmail: "guardian.ndlovu.demo@example.com",
    primaryPosition: "Central Midfielder",
    jerseyNumber: "8",
    heightinCM: "172",
    WeightinKg: "63",
    preferredFoot: "LEFT",
    weakfootRating: "8",
    playStyle:
      "A composed box-to-box midfielder with strong passing range and work rate.",
    medicalNotes: "Mild asthma, carries inhaler during matches.",
  },
  {
    id: "demo-defender",
    label: "Demo: Karabo Sithole (Centre Back)",
    avatarColor: "#b45309",
    firstName: "Karabo",
    lastName: "Sithole",
    dateOfBirth: "2008-01-27",
    email: "karabo.sithole.demo@example.com",
    phoneNumber: "+27 73 456 7890",
    guardianContactNumber: "+27 84 567 8901",
    guardianEmail: "guardian.sithole.demo@example.com",
    primaryPosition: "Centre Back",
    jerseyNumber: "4",
    heightinCM: "183",
    WeightinKg: "74",
    preferredFoot: "RIGHT",
    weakfootRating: "5",
    playStyle:
      "A dominant aerial defender who reads the game well and starts attacks from the back.",
    medicalNotes: "No known allergies.",
  },
  {
    id: "demo-goalkeeper",
    label: "Demo: Sipho Dlamini (Goalkeeper)",
    avatarColor: "#16a34a",
    firstName: "Sipho",
    lastName: "Dlamini",
    dateOfBirth: "2007-08-19",
    email: "sipho.dlamini.demo@example.com",
    phoneNumber: "+27 74 567 8901",
    guardianContactNumber: "+27 85 678 9012",
    guardianEmail: "guardian.dlamini.demo@example.com",
    primaryPosition: "Goalkeeper",
    jerseyNumber: "1",
    heightinCM: "188",
    WeightinKg: "79",
    preferredFoot: "RIGHT",
    weakfootRating: "6",
    playStyle:
      "A commanding shot-stopper with good distribution and organisation of the back line.",
    medicalNotes: "Previous ankle sprain (2025), fully recovered.",
  },
];

/**
 * Draws a simple initials avatar on an in-memory <canvas> and returns it as
 * a real File object, so it can be dropped straight into the same `file`
 * state the real upload flow uses (including preview + the 5MB/type checks).
 * Entirely client-side, no fetch, no asset files, no network request.
 */
export function generateDemoPhotoFile({
  firstName,
  lastName,
  avatarColor = "#0f766e",
}) {
  return new Promise((resolve, reject) => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 400;
      canvas.height = 400;
      const ctx = canvas.getContext("2d");

      ctx.fillStyle = avatarColor;
      ctx.fillRect(0, 0, 400, 400);

      const initials =
        `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 160px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(initials, 200, 215);

      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("Could not generate demo photo."));
          return;
        }
        resolve(
          new File([blob], `demo-${firstName}-${lastName}.png`, {
            type: "image/png",
          }),
        );
      }, "image/png");
    } catch (err) {
      reject(err);
    }
  });
}
