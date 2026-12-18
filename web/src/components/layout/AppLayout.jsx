import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";

// Faint role-specific background patterns (inline SVGs as data URIs).
// Each pattern is rendered at low opacity so it doesn't interfere with content,
// while giving each user role a distinct ambient "theme".
const ROLE_BACKGROUNDS = {
  // Player → football pitch lines from a player's ground-level view:
  // flowing horizontal grass blades + a ball motif.
  player: {
    color: "#0f766e",
    image: `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220">
        <g fill="none" stroke="#0f766e" stroke-width="1.2" opacity="0.9">
          <rect x="20" y="20" width="280" height="180" rx="4"/>
          <line x1="160" y1="20" x2="160" y2="200"/>
          <circle cx="160" cy="110" r="28"/>
          <rect x="20" y="60" width="40" height="100"/>
          <rect x="260" y="60" width="40" height="100"/>
        </g>
        <g fill="#0f766e" opacity="0.55">
          <circle cx="60" cy="110" r="3.5"/>
          <circle cx="110" cy="60" r="3.5"/>
          <circle cx="110" cy="160" r="3.5"/>
          <circle cx="160" cy="40" r="3.5"/>
          <circle cx="160" cy="180" r="3.5"/>
          <circle cx="210" cy="60" r="3.5"/>
          <circle cx="210" cy="160" r="3.5"/>
          <circle cx="260" cy="110" r="3.5"/>
        </g>
        <g fill="none" stroke="#0f766e" stroke-width="1.1" opacity="0.5">
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill="#0f766e"/>
            </marker>
          </defs>
          <path d="M115 65 L155 45" marker-end="url(#arr)"/>
          <path d="M115 155 L155 175" marker-end="url(#arr)"/>
          <path d="M215 65 L255 105" marker-end="url(#arr)"/>
        </g>
      </svg>`,
    )}")`,
    size: "320px 220px",
  },

  // Coach → tactical board top-down view: pitch markings, formation dots, arrows.
  coach: {
    color: "#0f766e",
    image: `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220">
        <g fill="none" stroke="#0f766e" stroke-width="1.2" opacity="0.9">
          <rect x="20" y="20" width="280" height="180" rx="4"/>
          <line x1="160" y1="20" x2="160" y2="200"/>
          <circle cx="160" cy="110" r="28"/>
          <rect x="20" y="60" width="40" height="100"/>
          <rect x="260" y="60" width="40" height="100"/>
        </g>
        <g fill="#0f766e" opacity="0.55">
          <circle cx="60" cy="110" r="3.5"/>
          <circle cx="110" cy="60" r="3.5"/>
          <circle cx="110" cy="160" r="3.5"/>
          <circle cx="160" cy="40" r="3.5"/>
          <circle cx="160" cy="180" r="3.5"/>
          <circle cx="210" cy="60" r="3.5"/>
          <circle cx="210" cy="160" r="3.5"/>
          <circle cx="260" cy="110" r="3.5"/>
        </g>
        <g fill="none" stroke="#0f766e" stroke-width="1.1" opacity="0.5">
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill="#0f766e"/>
            </marker>
          </defs>
          <path d="M115 65 L155 45" marker-end="url(#arr)"/>
          <path d="M115 155 L155 175" marker-end="url(#arr)"/>
          <path d="M215 65 L255 105" marker-end="url(#arr)"/>
        </g>
      </svg>`,
    )}")`,
    size: "320px 220px",
  },

  // Recruiter → soccer balls pattern (scattered balls being scouted)
  recruiter: {
    color: "#0f766e",
    image: `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220">
        <g fill="none" stroke="#0f766e" stroke-width="1.2" opacity="0.9">
          <rect x="20" y="20" width="280" height="180" rx="4"/>
          <line x1="160" y1="20" x2="160" y2="200"/>
          <circle cx="160" cy="110" r="28"/>
          <rect x="20" y="60" width="40" height="100"/>
          <rect x="260" y="60" width="40" height="100"/>
        </g>
        <g fill="#0f766e" opacity="0.55">
          <circle cx="60" cy="110" r="3.5"/>
          <circle cx="110" cy="60" r="3.5"/>
          <circle cx="110" cy="160" r="3.5"/>
          <circle cx="160" cy="40" r="3.5"/>
          <circle cx="160" cy="180" r="3.5"/>
          <circle cx="210" cy="60" r="3.5"/>
          <circle cx="210" cy="160" r="3.5"/>
          <circle cx="260" cy="110" r="3.5"/>
        </g>
        <g fill="none" stroke="#0f766e" stroke-width="1.1" opacity="0.5">
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill="#0f766e"/>
            </marker>
          </defs>
          <path d="M115 65 L155 45" marker-end="url(#arr)"/>
          <path d="M115 155 L155 175" marker-end="url(#arr)"/>
          <path d="M215 65 L255 105" marker-end="url(#arr)"/>
        </g>
      </svg>`,
    )}")`,
    size: "320px 220px",
  },

  // Admin → goal posts pattern (authority and oversight of the game)
  admin: {
    color: "#0f766e",
    image: `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220">
        <g fill="none" stroke="#0f766e" stroke-width="1.2" opacity="0.9">
          <rect x="20" y="20" width="280" height="180" rx="4"/>
          <line x1="160" y1="20" x2="160" y2="200"/>
          <circle cx="160" cy="110" r="28"/>
          <rect x="20" y="60" width="40" height="100"/>
          <rect x="260" y="60" width="40" height="100"/>
        </g>
        <g fill="#0f766e" opacity="0.55">
          <circle cx="60" cy="110" r="3.5"/>
          <circle cx="110" cy="60" r="3.5"/>
          <circle cx="110" cy="160" r="3.5"/>
          <circle cx="160" cy="40" r="3.5"/>
          <circle cx="160" cy="180" r="3.5"/>
          <circle cx="210" cy="60" r="3.5"/>
          <circle cx="210" cy="160" r="3.5"/>
          <circle cx="260" cy="110" r="3.5"/>
        </g>
        <g fill="none" stroke="#0f766e" stroke-width="1.1" opacity="0.5">
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill="#0f766e"/>
            </marker>
          </defs>
          <path d="M115 65 L155 45" marker-end="url(#arr)"/>
          <path d="M115 155 L155 175" marker-end="url(#arr)"/>
          <path d="M215 65 L255 105" marker-end="url(#arr)"/>
        </g>
      </svg>`,
    )}")`,
    size: "320px 220px",
  },
};

// Valid role types
const VALID_ROLES = ["player", "coach", "recruiter", "admin"];

export default function AppLayout({ role, title, children }) {
  // Safely get the role key
  const roleKey = role?.toLowerCase?.() || "";
  const theme = VALID_ROLES.includes(roleKey)
    ? ROLE_BACKGROUNDS[roleKey]
    : null;

  const backgroundStyle = theme
    ? {
        backgroundImage: theme.image,
        backgroundSize: theme.size,
        backgroundRepeat: "repeat",
        backgroundPosition: "center",
      }
    : undefined;

  return (
    <div
      className="relative h-screen overflow-hidden bg-background text-foreground"
      data-role-theme={roleKey || "default"}
    >
      {/* Faint per-role ambient background. Sits behind all content,
          pointer-events disabled so it never blocks interactions. */}
      {theme && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 opacity-[0.14]"
          style={backgroundStyle}
        />
      )}

      <SidebarProvider className="relative z-10 h-full min-h-0">
        <Sidebar role={role} />

        <SidebarInset className="min-h-0 bg-transparent">
          <Topbar title={title} role={role} />

          <section className="flex-1 min-h-0 p-6 overflow-y-auto">
            {children}
          </section>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
