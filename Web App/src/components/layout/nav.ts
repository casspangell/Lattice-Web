import {
  ClipboardList,
  LayoutDashboard,
  Package,
  Settings,
  Users,
  CalendarClock,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/products", label: "Product Catalog", icon: Package },
  { href: "/assignments", label: "Assignments", icon: ClipboardList },
  { href: "/follow-ups", label: "Follow-ups", icon: CalendarClock },
  { href: "/settings", label: "Settings", icon: Settings },
];
