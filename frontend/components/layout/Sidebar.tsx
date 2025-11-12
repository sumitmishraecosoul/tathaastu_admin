"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  MessageSquare,
  Users,
  BookOpen,
  ShoppingCart,
  Calendar,
  BarChart3,
  Bell,
  Settings,
  UserCog,
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { apiRequest } from "@/lib/api";

const menuItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Query Tracker", href: "/queries", icon: MessageSquare },
  { name: "Partners", href: "/partners", icon: UserCog, roles: ["superadmin"] },
  { name: "Users", href: "/users", icon: Users },
  { name: "Courses", href: "/courses", icon: BookOpen },
  { name: "Orders", href: "/orders", icon: ShoppingCart },
  { name: "Events & Content", href: "/events", icon: Calendar },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Notifications", href: "/notifications", icon: Bell },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const userRole = useAuthStore((state) => state.user?.role);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const token = useAuthStore((state) => state.token);
  const [queryUnreadCount, setQueryUnreadCount] = useState(0);

  const filteredMenuItems = menuItems.filter((item) => {
    if (!item.roles) {
      return true;
    }

    if (!hasHydrated) {
      return false;
    }

    return item.roles.includes(userRole ?? "");
  });

  const itemsToRender = hasHydrated ? filteredMenuItems : menuItems.filter((item) => !item.roles);

  const loadUnreadCount = useCallback(async () => {
    if (!token) {
      setQueryUnreadCount(0);
      return;
    }

    if (pathname === "/queries") {
      setQueryUnreadCount(0);
      return;
    }

    try {
      const response = await apiRequest<{ success: boolean; data: { unreadCount: number } }>(
        "/queries/unread-count",
        {
          method: "GET",
          token,
        }
      );
      setQueryUnreadCount(response.data?.unreadCount ?? 0);
    } catch (error) {
      console.warn("Failed to fetch query unread count:", error);
    }
  }, [token, pathname]);

  useEffect(() => {
    loadUnreadCount();
    const interval = setInterval(loadUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [loadUnreadCount]);

  useEffect(() => {
    const handler = (event: Event) => {
      const customEvent = event as CustomEvent<{ unreadCount?: number }>;
      const unreadCount = customEvent.detail?.unreadCount;

      if (typeof unreadCount === "number") {
        setQueryUnreadCount(unreadCount);
      } else {
        loadUnreadCount();
      }
    };

    window.addEventListener("queriesUpdated", handler as EventListener);
    return () => window.removeEventListener("queriesUpdated", handler as EventListener);
  }, [loadUnreadCount]);

  useEffect(() => {
    if (pathname === "/queries") {
      setQueryUnreadCount(0);
    }
  }, [pathname]);

  return (
    <aside className="w-64 bg-white shadow-lg h-screen fixed left-0 top-0 overflow-y-auto">
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-spiritual-darkPurple">
          Tathasstu
        </h1>
        <p className="text-sm text-gray-500 mt-1">Admin Panel</p>
      </div>

      <nav className="p-4 space-y-2">
        {itemsToRender.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          const showBadge = item.name === "Query Tracker" && queryUnreadCount > 0;

          return (
            <Link key={item.href} href={item.href}>
              <motion.div
                whileHover={{ x: 4 }}
                className={cn(
                  "flex items-center justify-between gap-3 px-4 py-3 rounded-lg transition-colors",
                  isActive
                    ? "bg-gradient-to-r from-spiritual-purple to-spiritual-darkPurple text-white shadow-md"
                    : "text-gray-700 hover:bg-spiritual-lightGold"
                )}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.name}</span>
                </div>
                {showBadge ? (
                  <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold text-white bg-red-500 rounded-full">
                    +{queryUnreadCount}
                  </span>
                ) : null}
              </motion.div>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

