"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Calendar,
  Stethoscope,
  Users,
  FileText,
  Bell,
  FlaskConical,
  MessageSquare,
  Building2,
  BarChart3,
  LogOut,
  Menu,
  X,
  Settings,
  ClipboardList,
} from "lucide-react";
import { UserRole } from "@/types/database";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const adminNav: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: <LayoutDashboard size={20} /> },
  { label: "Hospitals", href: "/admin/hospitals", icon: <Building2 size={20} /> },
  { label: "Analytics", href: "/admin/analytics", icon: <BarChart3 size={20} /> },
  { label: "Settings", href: "/admin/settings", icon: <Settings size={20} /> },
];

const hospitalNav: NavItem[] = [
  { label: "Dashboard", href: "/hospital", icon: <LayoutDashboard size={20} /> },
  { label: "Doctors", href: "/hospital/doctors", icon: <Stethoscope size={20} /> },
  { label: "Appointments", href: "/hospital/appointments", icon: <Calendar size={20} /> },
  { label: "Prescriptions", href: "/hospital/prescriptions", icon: <FileText size={20} /> },
  { label: "Patients", href: "/hospital/patients", icon: <Users size={20} /> },
  { label: "Chat", href: "/hospital/chat", icon: <MessageSquare size={20} /> },
  { label: "Analytics", href: "/hospital/analytics", icon: <BarChart3 size={20} /> },
  { label: "Settings", href: "/hospital/settings", icon: <Settings size={20} /> },
];

const patientNav: NavItem[] = [
  { label: "Dashboard", href: "/patient", icon: <LayoutDashboard size={20} /> },
  { label: "Appointments", href: "/patient/appointments", icon: <Calendar size={20} /> },
  { label: "Doctors", href: "/patient/doctors", icon: <Stethoscope size={20} /> },
  { label: "Prescriptions", href: "/patient/prescriptions", icon: <FileText size={20} /> },
  { label: "Reminders", href: "/patient/reminders", icon: <Bell size={20} /> },
  { label: "Lab Reports", href: "/patient/lab-reports", icon: <FlaskConical size={20} /> },
  { label: "Medical History", href: "/patient/history", icon: <ClipboardList size={20} /> },
  { label: "Chat", href: "/patient/chat", icon: <MessageSquare size={20} /> },
  { label: "Settings", href: "/patient/settings", icon: <Settings size={20} /> },
];

const navByRole: Record<UserRole, NavItem[]> = {
  admin: adminNav,
  hospital: hospitalNav,
  patient: patientNav,
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function SidebarNav({
  role,
  userName,
  onSignOut,
}: {
  role: UserRole;
  userName: string;
  onSignOut: () => void;
}) {
  const pathname = usePathname();
  const items = navByRole[role];
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <>
      <div className="flex h-16 items-center border-b border-border/50 px-6">
        <Link href={`/${role}`} className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br from-cyan-500 to-teal-500 text-white font-bold text-sm shadow-sm">
            M
          </div>
          <span className="text-lg font-semibold">MediApp</span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {items.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== `/${role}` && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-cyan-50 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="sidebar-active-indicator"
                  className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-cyan-600"
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
              <span className={cn(
                "transition-colors",
                isActive ? "text-cyan-600 dark:text-cyan-400" : "text-muted-foreground group-hover:text-foreground"
              )}>
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border/50 p-4">
        <div className="mb-3 flex items-center gap-3 rounded-lg px-2 py-1.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-cyan-500 to-teal-500 text-xs font-semibold text-white shadow-sm">
            {getInitials(userName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">{userName}</p>
            <p className="text-xs text-muted-foreground capitalize">{role}</p>
          </div>
        </div>
        <button
          onClick={onSignOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 md:hidden"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X size={22} /> : <Menu size={22} />}
      </Button>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-30 bg-black/50 md:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile sidebar (animated slide) */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r bg-card shadow-xl md:hidden"
          >
            {sidebarContent}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Desktop sidebar (always visible) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r bg-card md:flex">
        {sidebarContent}
      </aside>
    </>
  );
}
