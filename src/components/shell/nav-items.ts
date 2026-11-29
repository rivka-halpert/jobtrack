import {
  BarChart3Icon,
  BellIcon,
  BriefcaseBusinessIcon,
  Building2Icon,
  CalendarClockIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  ListChecksIcon,
  SettingsIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n/config";

export interface NavItem {
  href: string;
  key: keyof Dictionary["nav"];
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", key: "dashboard", icon: LayoutDashboardIcon },
  { href: "/jobs", key: "jobs", icon: BriefcaseBusinessIcon },
  { href: "/companies", key: "companies", icon: Building2Icon },
  { href: "/contacts", key: "contacts", icon: UsersIcon },
  { href: "/cvs", key: "cvs", icon: FileTextIcon },
  { href: "/interviews", key: "interviews", icon: CalendarClockIcon },
  { href: "/followups", key: "followups", icon: ListChecksIcon },
  { href: "/notifications", key: "notifications", icon: BellIcon },
  { href: "/analytics", key: "analytics", icon: BarChart3Icon },
  { href: "/settings", key: "settings", icon: SettingsIcon },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
