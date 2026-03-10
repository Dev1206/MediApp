"use client";

import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { useEffect, useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Phone, Calendar, Search, User, Mail } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface PatientInfo {
  id: string;
  full_name: string;
  phone: string | null;
  total_appointments: number;
  last_visit: string;
}

function PatientsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
      </div>
      <Skeleton className="h-10 w-full max-w-md" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-40 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function HospitalPatientsPage() {
  const { user, supabase } = useAuth();
  const [patients, setPatients] = useState<PatientInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!user) return;

    const fetchPatients = async () => {
      const { data: hosp } = await supabase
        .from("hospitals")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!hosp) {
        setLoading(false);
        return;
      }

      const { data: appointments } = await supabase
        .from("appointments")
        .select("patient_id, date")
        .eq("hospital_id", hosp.id)
        .order("date", { ascending: false });

      if (!appointments || appointments.length === 0) {
        setLoading(false);
        return;
      }

      const patientIds = [...new Set(appointments.map((a: any) => a.patient_id))];

      let profileMap: Record<string, { full_name: string; phone: string | null }> = {};
      if (patientIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, full_name, phone")
          .in("user_id", patientIds);
        if (profiles) {
          profileMap = Object.fromEntries(
            profiles.map((p: any) => [p.user_id, { full_name: p.full_name, phone: p.phone }])
          );
        }
      }

      const patientMap = new Map<string, PatientInfo>();

      for (const appt of appointments as any[]) {
        const pid = appt.patient_id;
        const existing = patientMap.get(pid);

        if (existing) {
          existing.total_appointments += 1;
        } else {
          const profile = profileMap[pid];
          patientMap.set(pid, {
            id: pid,
            full_name: profile?.full_name || "Patient",
            phone: profile?.phone || null,
            total_appointments: 1,
            last_visit: appt.date,
          });
        }
      }

      setPatients(Array.from(patientMap.values()));
      setLoading(false);
    };

    fetchPatients();
  }, [user, supabase]);

  const filtered = useMemo(() => {
    if (!search.trim()) return patients;
    const q = search.toLowerCase();
    return patients.filter(
      (p) =>
        p.full_name.toLowerCase().includes(q) ||
        (p.phone && p.phone.includes(q))
    );
  }, [patients, search]);

  if (loading) return <PatientsSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patients"
        description={`${patients.length} unique patient${patients.length !== 1 ? "s" : ""}`}
      />

      {patients.length > 0 && (
        <div className="relative max-w-md">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            placeholder="Search by name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 pl-9"
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users size={22} />}
          title={search ? "No patients found" : "No patients yet"}
          description={
            search
              ? "Try a different search term."
              : "Patients will appear here once they book appointments at your hospital."
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((patient) => (
            <Card
              key={patient.id}
              className="group transition-all duration-200 hover:shadow-md"
            >
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-cyan-100 to-teal-100 text-cyan-700 dark:from-cyan-900 dark:to-teal-900 dark:text-cyan-300">
                    <User size={20} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold truncate">
                      {patient.full_name}
                    </h3>
                    {patient.phone && (
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-0.5">
                        <Phone size={12} />
                        {patient.phone}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-muted-foreground pt-3 mt-3 border-t border-border/50">
                  <div className="flex items-center gap-1.5">
                    <Calendar size={12} />
                    <span className="font-medium text-foreground">
                      {patient.total_appointments}
                    </span>
                    {" "}visit{patient.total_appointments !== 1 ? "s" : ""}
                  </div>
                  <span>
                    Last:{" "}
                    {format(new Date(patient.last_visit), "MMM d, yyyy")}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
