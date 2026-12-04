import {
  Bookmark,
  Building2,
  ClipboardList,
  FileText,
  LayoutDashboard,
  MessageSquare,
  Package,
  Settings,
  ShoppingCart,
  Store,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Role } from "@/lib/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  external?: boolean;
  badge?: number;
}

export function dashboardNav(role: Role, t: Dictionary, badges: { messages?: number; inquiries?: number } = {}): NavItem[][] {
  const n = t.dash.nav;
  if (role === "supplier") {
    return [
      [
        { href: "/dashboard", label: n.overview, icon: LayoutDashboard, exact: true },
        { href: "/dashboard/products", label: n.products, icon: Package },
        { href: "/dashboard/inquiries", label: n.inquiries, icon: ClipboardList, badge: badges.inquiries },
        { href: "/dashboard/orders", label: n.orders, icon: ShoppingCart },
        { href: "/dashboard/customers", label: n.customers, icon: Users },
        { href: "/dashboard/messages", label: n.messages, icon: MessageSquare, badge: badges.messages },
      ],
      [
        { href: "/dashboard/company", label: n.company, icon: Building2 },
        { href: "/dashboard/settings", label: n.settings, icon: Settings },
      ],
    ];
  }
  return [
    [
      { href: "/dashboard", label: n.overview, icon: LayoutDashboard, exact: true },
      { href: "/marketplace", label: n.marketplace, icon: Store, external: true },
      { href: "/dashboard/inquiries", label: n.myInquiries, icon: ClipboardList },
      { href: "/dashboard/quotations", label: n.quotations, icon: FileText, badge: badges.inquiries },
      { href: "/dashboard/orders", label: n.orders, icon: ShoppingCart },
      { href: "/dashboard/saved", label: n.saved, icon: Bookmark },
      { href: "/dashboard/messages", label: n.messages, icon: MessageSquare, badge: badges.messages },
    ],
    [
      { href: "/dashboard/company", label: n.company, icon: Building2 },
      { href: "/dashboard/settings", label: n.settings, icon: Settings },
    ],
  ];
}
