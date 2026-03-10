"use client";

import { useAuth } from "@/hooks/use-auth";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Hospital, Appointment, Doctor } from "@/types/database";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Stethoscope,
  Calendar,
  CalendarCheck,
  Users,
  Plus,
  ArrowRight,
  Clock,
  FileText,
  MessageSquare,
  User,
} from "lucide-react";
import { format, isToday } from "date-fns";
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
        <Skeleton className="h-8 w-64 mb-2" />
        <Skeleton className="h-5 w-80" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

export default function HospitalDashboard() {
  const { user, supabase } = useAuth();
  const [hospital, setHospital] = useState<Hospital | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [recentAppointments, setRecentAppointments] = useState<
    (Appointment & { patient_name: string; doctor_name: string })[]
  >([]);
  const [todaysAppointments, setTodaysAppointments] = useState<
    (Appointment & { patient_name: string; doctor_name: string })[]
  >([]);
  const [uniquePatientCount, setUniquePatientCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      const { data: hosp } = await supabase
        .from("hospitals")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (!hosp) return;
      setHospital(hosp);

      const [doctorsRes, appointmentsRes] = await Promise.all([
        supabase.from("doctors").select("*").eq("hospital_id", hosp.id),
        supabase
          .from("appointments")
          .select("*, doctor:doctors(name)")
          .eq("hospital_id", hosp.id)
          .order("date", { ascending: false }),
      ]);

      setDoctors(doctorsRes.data || []);

      const allAppointments = appointmentsRes.data || [];
      setAppointments(allAppointments);

      const patientIds = [
        ...new Set(allAppointments.map((a: any) => a.patient_id)),
      ];
      setUniquePatientCount(patientIds.length);

      let patientMap: Record<string, string> = {};
      if (patientIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", patientIds);
        if (profiles) {
          patientMap = Object.fromEntries(
            profiles.map((p: any) => [p.user_id, p.full_name])
          );
        }
      }

      const mapped = allAppointments.map((a: any) => ({
        ...a,
        patient_name: patientMap[a.patient_id] || "Patient",
        doctor_name: a.doctor?.name || "Unknown",
      }));

      setRecentAppointments(mapped.slice(0, 5));

      const todayStr = format(new Date(), "yyyy-MM-dd");
      const todays = mapped
        .filter((a: any) => a.date === todayStr)
        .sort((a: any, b: any) => a.time_slot.localeCompare(b.time_slot));
      setTodaysAppointments(todays);

      setLoading(false);
    };

    fetchData();
  }, [user, supabase]);

  if (loading) return <DashboardSkeleton />;

  const todayStr = format(new Date(), "yyyy-MM-dd");
  const todayCount = appointments.filter((a) => a.date === todayStr).length;

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome back, ${hospital?.name || "Hospital"}`}
        description={`Here's what's happening today, ${format(new Date(), "EEEE, MMMM d")}.`}
      />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Doctors"
          value={doctors.length}
          icon={<Stethoscope size={22} />}
        />
        <StatCard
          title="Today's Appointments"
          value={todayCount}
          icon={<Calendar size={22} />}
        />
        <StatCard
          title="Total Appointments"
          value={appointments.length}
          icon={<CalendarCheck size={22} />}
        />
        <StatCard
          title="Total Patients"
          value={uniquePatientCount}
          icon={<Users size={22} />}
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Add Doctor",
            href: "/hospital/doctors",
            icon: Plus,
            color: "text-cyan-600",
            bg: "bg-cyan-50 dark:bg-cyan-950/50",
          },
          {
            label: "Appointments",
            href: "/hospital/appointments",
            icon: Calendar,
            color: "text-teal-600",
            bg: "bg-teal-50 dark:bg-teal-950/50",
          },
          {
            label: "Prescriptions",
            href: "/hospital/prescriptions",
            icon: FileText,
            color: "text-violet-600",
            bg: "bg-violet-50 dark:bg-violet-950/50",
          },
          {
            label: "Messages",
            href: "/hospital/chat",
            icon: MessageSquare,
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Timeline */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">
              Today&apos;s Schedule
            </CardTitle>
            <Link href="/hospital/appointments">
              <Button variant="ghost" size="sm" className="text-xs">
                View All
                <ArrowRight size={14} className="ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {todaysAppointments.length === 0 ? (
              <EmptyState
                icon={<Calendar size={22} />}
                title="No appointments today"
                description="You're all clear for today."
                className="py-8"
              />
            ) : (
              <div className="relative space-y-0">
                {todaysAppointments.map((appt, i) => {
                  const config = statusConfig[appt.status] || statusConfig.pending;
                  return (
                    <div key={appt.id} className="flex gap-3">
                      {/* Timeline line */}
                      <div className="flex flex-col items-center">
                        <div
                          className={cn(
                            "h-3 w-3 rounded-full mt-1.5 shrink-0",
                            config.dot
                          )}
                        />
                        {i < todaysAppointments.length - 1 && (
                          <div className="w-px flex-1 bg-border" />
                        )}
                      </div>
                      {/* Content */}
                      <div className="pb-4 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-muted-foreground">
                            {appt.time_slot}
                          </span>
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                            {config.label}
                          </Badge>
                        </div>
                        <p className="text-sm font-medium mt-0.5">
                          {appt.patient_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Dr. {appt.doctor_name}
                        </p>
                      </div>
                    </div>
                  );
                })}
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
            <Link href="/hospital/appointments">
              <Button variant="ghost" size="sm" className="text-xs">
                View All
                <ArrowRight size={14} className="ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentAppointments.length === 0 ? (
              <EmptyState
                icon={<CalendarCheck size={22} />}
                title="No appointments yet"
                description="Appointments will appear here once patients book."
                className="py-8"
              />
            ) : (
              <div className="space-y-3">
                {recentAppointments.map((appt) => {
                  const config = statusConfig[appt.status] || statusConfig.pending;
                  return (
                    <div
                      key={appt.id}
                      className="flex items-center justify-between rounded-lg border border-border/60 p-3 transition-colors hover:bg-muted/30"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-950 dark:text-cyan-400">
                          <User size={18} />
                        </div>
                        <div>
                          <p className="text-sm font-medium">
                            {appt.patient_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Dr. {appt.doctor_name} &middot;{" "}
                            {format(new Date(appt.date), "MMM d")} at{" "}
                            {appt.time_slot}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" className="gap-1.5 text-xs">
                        <span
                          className={cn("h-1.5 w-1.5 rounded-full", config.dot)}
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
