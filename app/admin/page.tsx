"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Building2,
  Users,
  Calendar,
  Clock,
  ArrowRight,
  BarChart3,
  CheckCircle,
  XCircle,
  User,
  MapPin,
} from "lucide-react";
import { Hospital, Appointment } from "@/types/database";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const statusConfig: Record<string, { dot: string; label: string }> = {
  pending: { dot: "bg-amber-400", label: "Pending" },
  confirmed: { dot: "bg-blue-400", label: "Confirmed" },
  completed: { dot: "bg-emerald-400", label: "Completed" },
  cancelled: { dot: "bg-red-400", label: "Cancelled" },
};

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div>
        <Skeleton className="h-8 w-56 mb-2" />
        <Skeleton className="h-5 w-72" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { supabase } = useAuth();
  const [hospitalCount, setHospitalCount] = useState(0);
  const [patientCount, setPatientCount] = useState(0);
  const [appointmentCount, setAppointmentCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [pendingHospitals, setPendingHospitals] = useState<Hospital[]>([]);
  const [recentAppointments, setRecentAppointments] = useState<Appointment[]>(
    []
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      const [
        { count: hospitals },
        { count: patients },
        { count: appointments },
        { count: pending },
        { data: pendingList },
        { data: recentAppts },
      ] = await Promise.all([
        supabase
          .from("hospitals")
          .select("*", { count: "exact", head: true })
          .eq("status", "approved"),
        supabase
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .eq("role", "patient"),
        supabase
          .from("appointments")
          .select("*", { count: "exact", head: true }),
        supabase
          .from("hospitals")
          .select("*", { count: "exact", head: true })
          .eq("status", "pending"),
        supabase
          .from("hospitals")
          .select("*")
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(5),
        supabase
          .from("appointments")
          .select(
            "*, doctor:doctors(name, specialization), hospital:hospitals(name)"
          )
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

      setHospitalCount(hospitals ?? 0);
      setPatientCount(patients ?? 0);
      setAppointmentCount(appointments ?? 0);
      setPendingCount(pending ?? 0);
      setPendingHospitals(pendingList ?? []);
      setRecentAppointments(recentAppts ?? []);
      setLoading(false);
    }

    fetchData();
  }, [supabase]);

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Admin Dashboard"
        description="Overview of the entire platform"
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Hospitals"
          value={hospitalCount}
          icon={<Building2 size={22} />}
          description="Approved hospitals"
        />
        <StatCard
          title="Total Patients"
          value={patientCount}
          icon={<Users size={22} />}
          description="Registered patients"
        />
        <StatCard
          title="Total Appointments"
          value={appointmentCount}
          icon={<Calendar size={22} />}
          description="All time"
        />
        <StatCard
          title="Pending Approvals"
          value={pendingCount}
          icon={<Clock size={22} />}
          description="Awaiting review"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: "Manage Hospitals",
            href: "/admin/hospitals",
            icon: Building2,
            color: "text-cyan-600",
            bg: "bg-cyan-50 dark:bg-cyan-950/50",
          },
          {
            label: "View Analytics",
            href: "/admin/analytics",
            icon: BarChart3,
            color: "text-violet-600",
            bg: "bg-violet-50 dark:bg-violet-950/50",
          },
          {
            label: "Pending Reviews",
            href: "/admin/hospitals",
            icon: Clock,
            color: "text-amber-600",
            bg: "bg-amber-50 dark:bg-amber-950/50",
            badge: pendingCount > 0 ? pendingCount : undefined,
          },
        ].map((action) => (
          <Link key={action.label} href={action.href}>
            <Card className="group cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <CardContent className="flex items-center gap-3 p-4">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${action.bg} ${action.color} transition-transform group-hover:scale-105`}
                >
                  <action.icon size={20} />
                </div>
                <span className="text-sm font-medium">{action.label}</span>
                {"badge" in action && action.badge && (
                  <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-100 px-1.5 text-xs font-semibold text-amber-700 dark:bg-amber-900 dark:text-amber-300">
                    {action.badge}
                  </span>
                )}
                {!("badge" in action && action.badge) && (
                  <ArrowRight
                    size={16}
                    className="ml-auto text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  />
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Hospital Approvals */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">
              Pending Approvals
            </CardTitle>
            <Link href="/admin/hospitals">
              <Button variant="ghost" size="sm" className="text-xs">
                View All
                <ArrowRight size={14} className="ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {pendingHospitals.length === 0 ? (
              <EmptyState
                icon={<CheckCircle size={22} />}
                title="All reviewed"
                description="No hospitals waiting for approval."
                className="py-8"
              />
            ) : (
              <div className="space-y-3">
                {pendingHospitals.map((hospital) => (
                  <div
                    key={hospital.id}
                    className="flex items-center justify-between rounded-lg border border-border/60 p-3 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                        <Building2 size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{hospital.name}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <span className="flex items-center gap-1">
                            <MapPin size={10} />
                            {hospital.city}
                          </span>
                          <span>&middot;</span>
                          <span>{hospital.email}</span>
                        </div>
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className="gap-1.5 text-xs shrink-0"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                      Pending
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Appointments */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">
              Recent Appointments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentAppointments.length === 0 ? (
              <EmptyState
                icon={<Calendar size={22} />}
                title="No appointments yet"
                description="Appointments will appear here once booked."
                className="py-8"
              />
            ) : (
              <div className="space-y-3">
                {recentAppointments.map((appt) => {
                  const config =
                    statusConfig[appt.status] || statusConfig.pending;
                  return (
                    <div
                      key={appt.id}
                      className="flex items-center justify-between rounded-lg border border-border/60 p-3 transition-colors hover:bg-muted/30"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-950 dark:text-cyan-400">
                          <User size={18} />
                        </div>
                        <div>
                          <p className="text-sm font-medium">
                            Dr. {appt.doctor?.name ?? "Doctor"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {(appt.hospital as any)?.name ?? "Hospital"} &middot;{" "}
                            {format(new Date(appt.date), "MMM d")} at{" "}
                            {appt.time_slot}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className="gap-1.5 text-xs shrink-0"
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            config.dot
                          )}
                        />
                        {config.label}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
