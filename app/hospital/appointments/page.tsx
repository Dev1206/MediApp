"use client";

import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Appointment, AppointmentStatus, Hospital } from "@/types/database";
import { useEffect, useState, useCallback, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Calendar,
  Check,
  X,
  CheckCircle,
  Search,
  User,
  Clock,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const statusConfig: Record<
  AppointmentStatus,
  { dot: string; label: string }
> = {
  pending: { dot: "bg-amber-400", label: "Pending" },
  confirmed: { dot: "bg-blue-400", label: "Confirmed" },
  completed: { dot: "bg-emerald-400", label: "Completed" },
  cancelled: { dot: "bg-red-400", label: "Cancelled" },
};

interface AppointmentRow
  extends Omit<Appointment, "doctor" | "hospital" | "patient"> {
  patient_name: string;
  doctor_name: string;
}

function AppointmentsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
      </div>
      <Skeleton className="h-10 w-full max-w-md" />
      <Skeleton className="h-10 w-96" />
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}

export default function HospitalAppointmentsPage() {
  const { user, supabase } = useAuth();
  const [hospital, setHospital] = useState<Hospital | null>(null);
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");

  const fetchAppointments = useCallback(
    async (hospitalId: string) => {
      const { data } = await supabase
        .from("appointments")
        .select("*, doctor:doctors(name)")
        .eq("hospital_id", hospitalId)
        .order("date", { ascending: false });

      const appts = data || [];
      const patientIds = [...new Set(appts.map((a: any) => a.patient_id))];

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

      const rows: AppointmentRow[] = appts.map((a: any) => ({
        ...a,
        patient_name: patientMap[a.patient_id] || "Patient",
        doctor_name: a.doctor?.name || "Unknown",
      }));

      setAppointments(rows);
    },
    [supabase]
  );

  useEffect(() => {
    if (!user) return;

    const init = async () => {
      const { data: hosp } = await supabase
        .from("hospitals")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (hosp) {
        setHospital(hosp);
        await fetchAppointments(hosp.id);
      }
      setLoading(false);
    };

    init();
  }, [user, supabase, fetchAppointments]);

  const updateStatus = async (id: string, status: AppointmentStatus) => {
    const { error } = await supabase
      .from("appointments")
      .update({ status })
      .eq("id", id);

    if (error) {
      toast.error(`Failed to ${status} appointment`);
    } else {
      toast.success(`Appointment ${status}`);
      if (hospital) await fetchAppointments(hospital.id);
    }
  };

  const filtered = useMemo(() => {
    let result =
      tab === "all"
        ? appointments
        : appointments.filter((a) => a.status === tab);

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (a) =>
          a.patient_name.toLowerCase().includes(q) ||
          a.doctor_name.toLowerCase().includes(q)
      );
    }

    return result;
  }, [appointments, tab, search]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { all: appointments.length };
    for (const a of appointments) {
      counts[a.status] = (counts[a.status] || 0) + 1;
    }
    return counts;
  }, [appointments]);

  if (loading) return <AppointmentsSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Appointments"
        description="Manage hospital appointments"
      />

      <div className="relative max-w-md">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          placeholder="Search by patient or doctor name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-10 pl-9"
        />
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v ?? "all")}>
        <TabsList>
          {["all", "pending", "confirmed", "completed", "cancelled"].map(
            (t) => (
              <TabsTrigger key={t} value={t} className="capitalize">
                {t}
                {(tabCounts[t] || 0) > 0 && (
                  <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 text-xs font-medium">
                    {tabCounts[t]}
                  </span>
                )}
              </TabsTrigger>
            )
          )}
        </TabsList>

        <TabsContent value={tab} className="mt-4">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<Calendar size={22} />}
              title="No appointments"
              description={`No ${tab === "all" ? "" : tab + " "}appointments found.`}
            />
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block rounded-xl border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead>Patient</TableHead>
                      <TableHead>Doctor</TableHead>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((appt) => {
                      const config = statusConfig[appt.status];
                      return (
                        <TableRow
                          key={appt.id}
                          className="hover:bg-muted/30"
                        >
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                                <User size={14} />
                              </div>
                              <span className="font-medium text-sm">
                                {appt.patient_name}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm">
                            Dr. {appt.doctor_name}
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {format(new Date(appt.date), "MMM d, yyyy")}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {appt.time_slot}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className="gap-1.5 text-xs"
                            >
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  config.dot
                                )}
                              />
                              {config.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1.5">
                              {appt.status === "pending" && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 gap-1 text-xs"
                                    onClick={() =>
                                      updateStatus(appt.id, "confirmed")
                                    }
                                  >
                                    <Check size={12} />
                                    Confirm
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 gap-1 text-xs text-destructive hover:text-destructive"
                                    onClick={() =>
                                      updateStatus(appt.id, "cancelled")
                                    }
                                  >
                                    <X size={12} />
                                    Cancel
                                  </Button>
                                </>
                              )}
                              {appt.status === "confirmed" && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 gap-1 text-xs"
                                    onClick={() =>
                                      updateStatus(appt.id, "completed")
                                    }
                                  >
                                    <CheckCircle size={12} />
                                    Complete
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 gap-1 text-xs text-destructive hover:text-destructive"
                                    onClick={() =>
                                      updateStatus(appt.id, "cancelled")
                                    }
                                  >
                                    <X size={12} />
                                    Cancel
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile cards */}
              <div className="md:hidden space-y-3">
                {filtered.map((appt) => {
                  const config = statusConfig[appt.status];
                  return (
                    <div
                      key={appt.id}
                      className="rounded-xl border border-border/60 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted">
                            <User size={16} />
                          </div>
                          <div>
                            <p className="text-sm font-medium">
                              {appt.patient_name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Dr. {appt.doctor_name}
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
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar size={11} />
                          {format(new Date(appt.date), "MMM d, yyyy")}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock size={11} />
                          {appt.time_slot}
                        </span>
                      </div>
                      {(appt.status === "pending" ||
                        appt.status === "confirmed") && (
                        <div className="flex gap-2 pt-1">
                          {appt.status === "pending" && (
                            <>
                              <Button
                                size="sm"
                                className="flex-1 h-8 gap-1 text-xs bg-linear-to-r from-cyan-600 to-teal-600 text-white"
                                onClick={() =>
                                  updateStatus(appt.id, "confirmed")
                                }
                              >
                                <Check size={12} />
                                Confirm
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="flex-1 h-8 gap-1 text-xs text-destructive"
                                onClick={() =>
                                  updateStatus(appt.id, "cancelled")
                                }
                              >
                                <X size={12} />
                                Cancel
                              </Button>
                            </>
                          )}
                          {appt.status === "confirmed" && (
                            <>
                              <Button
                                size="sm"
                                className="flex-1 h-8 gap-1 text-xs bg-linear-to-r from-cyan-600 to-teal-600 text-white"
                                onClick={() =>
                                  updateStatus(appt.id, "completed")
                                }
                              >
                                <CheckCircle size={12} />
                                Complete
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="flex-1 h-8 gap-1 text-xs text-destructive"
                                onClick={() =>
                                  updateStatus(appt.id, "cancelled")
                                }
                              >
                                <X size={12} />
                                Cancel
                              </Button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
