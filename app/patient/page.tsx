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
  Calendar,
  Bell,
  FileText,
  FlaskConical,
  Clock,
  Plus,
  Stethoscope,
  ArrowRight,
  Pill,
} from "lucide-react";
import { format } from "date-fns";
import type { Appointment, MedicineReminder } from "@/types/database";

const statusVariant: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "outline",
  confirmed: "default",
  completed: "secondary",
  cancelled: "destructive",
};

const statusDot: Record<string, string> = {
  pending: "bg-amber-400",
  confirmed: "bg-emerald-400",
  completed: "bg-blue-400",
  cancelled: "bg-red-400",
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div>
        <Skeleton className="h-8 w-64 mb-2" />
        <Skeleton className="h-5 w-96" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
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

export default function PatientDashboard() {
  const { user, profile, supabase } = useAuth();
  const [loading, setLoading] = useState(true);
  const [appointmentCount, setAppointmentCount] = useState(0);
  const [reminderCount, setReminderCount] = useState(0);
  const [prescriptionCount, setPrescriptionCount] = useState(0);
  const [labReportCount, setLabReportCount] = useState(0);
  const [upcomingAppointments, setUpcomingAppointments] = useState<
    (Appointment & { doctor: { name: string } })[]
  >([]);
  const [activeReminders, setActiveReminders] = useState<MedicineReminder[]>(
    []
  );

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      const today = new Date().toISOString().split("T")[0];

      const [apptCount, remCount, presCount, labCount, apptList, remList] =
        await Promise.all([
          supabase
            .from("appointments")
            .select("*", { count: "exact", head: true })
            .eq("patient_id", user.id)
            .gte("date", today)
            .in("status", ["pending", "confirmed"]),
          supabase
            .from("medicine_reminders")
            .select("*", { count: "exact", head: true })
            .eq("patient_id", user.id)
            .eq("active", true),
          supabase
            .from("prescriptions")
            .select("*", { count: "exact", head: true })
            .eq("patient_id", user.id),
          supabase
            .from("lab_reports")
            .select("*", { count: "exact", head: true })
            .eq("patient_id", user.id),
          supabase
            .from("appointments")
            .select("*, doctor:doctors(name)")
            .eq("patient_id", user.id)
            .gte("date", today)
            .in("status", ["pending", "confirmed"])
            .order("date", { ascending: true })
            .order("time_slot", { ascending: true })
            .limit(5),
          supabase
            .from("medicine_reminders")
            .select("*")
            .eq("patient_id", user.id)
            .eq("active", true)
            .order("start_date", { ascending: true })
            .limit(3),
        ]);

      setAppointmentCount(apptCount.count ?? 0);
      setReminderCount(remCount.count ?? 0);
      setPrescriptionCount(presCount.count ?? 0);
      setLabReportCount(labCount.count ?? 0);
      setUpcomingAppointments((apptList.data as any) ?? []);
      setActiveReminders(remList.data ?? []);
      setLoading(false);
    };

    fetchData();
  }, [user, supabase]);

  if (loading) return <DashboardSkeleton />;

  const firstName = profile?.full_name?.split(" ")[0] || "there";

  return (
    <div className="space-y-8">
      <PageHeader
        title={`${getGreeting()}, ${firstName}`}
        description="Here's an overview of your health dashboard."
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Upcoming Appointments"
          value={appointmentCount}
          icon={<Calendar size={22} />}
        />
        <StatCard
          title="Active Reminders"
          value={reminderCount}
          icon={<Bell size={22} />}
        />
        <StatCard
          title="Prescriptions"
          value={prescriptionCount}
          icon={<FileText size={22} />}
        />
        <StatCard
          title="Lab Reports"
          value={labReportCount}
          icon={<FlaskConical size={22} />}
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Book Appointment",
            href: "/patient/appointments/book",
            icon: Plus,
            color: "text-cyan-600",
            bg: "bg-cyan-50 dark:bg-cyan-950/50",
          },
          {
            label: "Find Doctors",
            href: "/patient/doctors",
            icon: Stethoscope,
            color: "text-teal-600",
            bg: "bg-teal-50 dark:bg-teal-950/50",
          },
          {
            label: "My Prescriptions",
            href: "/patient/prescriptions",
            icon: Pill,
            color: "text-violet-600",
            bg: "bg-violet-50 dark:bg-violet-950/50",
          },
          {
            label: "Upload Lab Report",
            href: "/patient/lab-reports",
            icon: FlaskConical,
            color: "text-blue-600",
            bg: "bg-blue-50 dark:bg-blue-950/50",
          },
        ].map((action) => (
          <Link key={action.href} href={action.href}>
            <Card className="group cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <CardContent className="flex items-center gap-3 p-4">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${action.bg} ${action.color} transition-transform group-hover:scale-105`}
                >
                  <action.icon size={20} />
                </div>
                <span className="text-sm font-medium">{action.label}</span>
                <ArrowRight
                  size={16}
                  className="ml-auto text-muted-foreground transition-transform group-hover:translate-x-0.5"
                />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">
              Upcoming Appointments
            </CardTitle>
            <Link href="/patient/appointments">
              <Button variant="ghost" size="sm" className="text-xs">
                View All
                <ArrowRight size={14} className="ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {upcomingAppointments.length === 0 ? (
              <EmptyState
                icon={<Calendar size={22} />}
                title="No upcoming appointments"
                description="You don't have any scheduled appointments."
                action={
                  <Link href="/patient/appointments/book">
                    <Button size="sm">
                      <Plus size={14} className="mr-1" />
                      Book Now
                    </Button>
                  </Link>
                }
                className="py-8"
              />
            ) : (
              <div className="space-y-3">
                {upcomingAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="flex items-center justify-between rounded-lg border border-border/60 p-3 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-950 dark:text-cyan-400">
                        <Clock size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          Dr. {appt.doctor?.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(appt.date), "MMM d, yyyy")} at{" "}
                          {appt.time_slot}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant={statusVariant[appt.status]}
                      className="gap-1.5"
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${statusDot[appt.status]}`}
                      />
                      {appt.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">
              Active Reminders
            </CardTitle>
            <Link href="/patient/reminders">
              <Button variant="ghost" size="sm" className="text-xs">
                View All
                <ArrowRight size={14} className="ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {activeReminders.length === 0 ? (
              <EmptyState
                icon={<Bell size={22} />}
                title="No active reminders"
                description="You don't have any medicine reminders set."
                className="py-8"
              />
            ) : (
              <div className="space-y-3">
                {activeReminders.map((rem) => (
                  <div
                    key={rem.id}
                    className="flex items-center justify-between rounded-lg border border-border/60 p-3 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-400">
                        <Pill size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          {rem.medicine_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {rem.dosage} &middot; {rem.frequency}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 justify-end">
                      {rem.reminder_times.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
