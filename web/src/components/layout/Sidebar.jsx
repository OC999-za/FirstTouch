import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { Settings } from "lucide-react";

import { navigation } from "@/data/navigation";
import { useAuth } from "@/context/useAuth";
import sidebarLogo from "@/assets/images/logo-words.svg";
import sidebarLogoF from "@/assets/images/logo-F.svg";
import {
  Sidebar as SidebarPrimitive,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarRail,
} from "@/components/ui/sidebar";

function getInitials(user) {
  if (!user) return "?";
  if (user.firstName && user.lastName)
    return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
  if (user.name) {
    const parts = user.name.trim().split(" ");
    return parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : parts[0][0].toUpperCase();
  }
  return "?";
}

function getDisplayName(user) {
  if (!user) return "";
  if (user.firstName && user.lastName)
    return `${user.firstName} ${user.lastName}`;
  return user.name || user.email || "";
}

const ROLE_LABELS = {
  admin: "Administrator",
  coach: "Coach",
  recruiter: "Recruiter",
  player: "Player",
};

export default function Sidebar({ role }) {
  const groups = navigation[role] || [];
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const initials = getInitials(currentUser);
  const displayName = getDisplayName(currentUser);
  const roleLabel = ROLE_LABELS[role] || role;

  function handleProfileClick() {
    navigate("/settings/profile");
  }

  return (
    <SidebarPrimitive collapsible="icon">
      <SidebarHeader className="h-16 border-b border-sidebar-border">
        <div className="flex items-center w-full h-full gap-1 pl-0">
          {/* Fixed-width slot so the icon never moves */}
          <div className="flex items-center justify-center h-9 w-9 shrink-0">
            <img
              src={sidebarLogoF}
              alt="First Touch"
              className="object-contain h-9 w-9"
            />
          </div>

          {/* Wordmark — only shows when expanded */}
          <img
            src={sidebarLogo}
            alt=""
            aria-hidden="true"
            className="h-9 shrink-0 group-data-[collapsible=icon]:hidden"
          />
        </div>
      </SidebarHeader>

      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((link) => {
                  const isActive = location.pathname === link.path;
                  const Icon = link.icon;
                  return (
                    <SidebarMenuItem key={link.path}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={link.label}
                      >
                        <NavLink to={link.path}>
                          {Icon && <Icon className={link.color} />}
                          <span>{link.label}</span>
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      {/* Top border above the footer, same treatment as the header's
          bottom border, so the profile block reads as its own section. */}
      <SidebarFooter className="pt-3 border-t border-sidebar-border">
        <button
          onClick={handleProfileClick}
          className="flex items-center w-full gap-3 px-2 py-2.5 rounded-xl hover:bg-sidebar-accent transition-colors group/profile text-left group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          {/* Avatar, stays visible in both expanded and collapsed states */}
          <div className="w-10 h-10 overflow-hidden rounded-full bg-primary shrink-0 group-data-[collapsible=icon]:size-8!">
            {currentUser?.playerImageURL ? (
              <img
                src={`http://localhost:5000/${currentUser.playerImageURL}`}
                alt={displayName}
                className="object-cover w-full h-full"
              />
            ) : (
              <div className="flex items-center justify-center w-full h-full text-sm font-bold text-primary-foreground">
                {initials}
              </div>
            )}
          </div>

          {/* Name + role — hidden when collapsed to icon rail */}
          <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="text-sm font-semibold truncate">{displayName}</p>
            <p className="text-xs truncate text-sidebar-foreground/70">
              {roleLabel}
            </p>
          </div>

          {/* Settings icon on hover — hidden when collapsed */}
          <Settings className="w-4 h-4 transition-opacity text-sidebar-foreground/70 shrink-0 group-hover/profile:opacity-100 group-data-[collapsible=icon]:hidden" />
        </button>
      </SidebarFooter>

      <SidebarRail />
    </SidebarPrimitive>
  );
}
