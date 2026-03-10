"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Prescription, MedicineItem } from "@/types/database";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { format, addDays } from "date-fns";
import {
  ChevronDown,
  Pill,
  Bell,
  FileText,
  Clock,
  CheckCircle2,
  Stethoscope,
  Download,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { downloadPrescriptionPDF } from "@/components/shared/prescription-pdf";

function generateReminderTimes(frequency: string): string[] {
  const lower = frequency.toLowerCase();
  if (lower.includes("three")) return ["08:00", "14:00", "20:00"];
  if (lower.includes("twice")) return ["09:00", "21:00"];
  if (lower.includes("four")) return ["08:00", "12:00", "16:00", "20:00"];
  return ["09:00"];
}

function PrescriptionsSkeleton() {
  return (
    <div className="space-y-6">
      <PageHeader title="Prescriptions" />
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function PrescriptionsPage() {
  const { user, supabase, loading } = useAuth();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [fetching, setFetching] = useState(true);
  const [settingReminder, setSettingReminder] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const { data } = await supabase
        .from("prescriptions")
        .select("*, doctor:doctors(name, specialization)")
        .eq("patient_id", user.id)
        .order("issued_at", { ascending: false });
      if (data) setPrescriptions(data);
      setFetching(false);
    };
    fetchData();
  }, [user, supabase]);

  const handleSetReminder = async (
    medicine: MedicineItem,
    prescriptionId: string,
    medKey: string
  ) => {
    if (!user) return;
    setSettingReminder(medKey);
    const today = new Date();
    const { error } = await supabase.from("medicine_reminders").insert({
      patient_id: user.id,
      prescription_id: prescriptionId,
      medicine_name: medicine.name,
      dosage: medicine.dosage,
      frequency: medicine.frequency,
      reminder_times: generateReminderTimes(medicine.frequency),
      start_date: format(today, "yyyy-MM-dd"),
      end_date: format(addDays(today, 30), "yyyy-MM-dd"),
      active: true,
    });
    setTimeout(() => {
      setSettingReminder(null);
      if (error) {
        toast.error("Failed to set reminder");
      } else {
        toast.success(`Reminder set for ${medicine.name}`);
      }
    }, 600);
  };

  if (loading || fetching) return <PrescriptionsSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Prescriptions"
        description="View your prescriptions and set medicine reminders"
      />

      {prescriptions.length === 0 ? (
        <EmptyState
          icon={<FileText className="size-6" />}
          title="No prescriptions"
          description="Your prescriptions from doctor visits will appear here."
        />
      ) : (
        <div className="space-y-4">
          {prescriptions.map((rx) => {
            const expanded = expandedId === rx.id;
            return (
              <Card
                key={rx.id}
                className="overflow-hidden transition-shadow hover:shadow-md"
              >
                <CardHeader
                  className="cursor-pointer select-none transition-colors hover:bg-muted/30"
                  onClick={() => setExpandedId(expanded ? null : rx.id)}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-400">
                        <Stethoscope size={20} />
                      </div>
                      <div className="space-y-0.5">
                        <CardTitle className="text-base">
                          {rx.doctor?.name ?? "Doctor"}
                        </CardTitle>
                        <CardDescription>
                          {rx.doctor?.specialization} &middot;{" "}
                          {format(new Date(rx.issued_at), "MMM d, yyyy")}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="secondary" className="gap-1">
                        <Pill className="size-3" />
                        {rx.medicines.length}
                      </Badge>
                      <motion.div
                        animate={{ rotate: expanded ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <ChevronDown className="size-5 text-muted-foreground" />
                      </motion.div>
                    </div>
                  </div>
                  {rx.diagnosis && (
                    <p className="text-sm text-muted-foreground mt-1 ml-13">
                      Diagnosis: {rx.diagnosis}
                    </p>
                  )}
                </CardHeader>

                <AnimatePresence>
                  {expanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: "easeInOut" }}
                    >
                      <CardContent className="border-t pt-4">
                        <div className="space-y-3">
                          {rx.medicines.map((med, idx) => {
                            const medKey = `${rx.id}-${idx}`;
                            const isSettingThis = settingReminder === medKey;
                            return (
                              <div
                                key={idx}
                                className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border border-border/60 p-3"
                              >
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan-50 text-cyan-600 dark:bg-cyan-950 dark:text-cyan-400">
                                  <Pill size={16} />
                                </div>
                                <div className="flex-1 min-w-0 space-y-0.5">
                                  <p className="font-medium text-sm">
                                    {med.name}
                                  </p>
                                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                                    <span>{med.dosage}</span>
                                    <span>&middot;</span>
                                    <span>{med.frequency}</span>
                                    <span>&middot;</span>
                                    <span>{med.duration}</span>
                                  </div>
                                  {med.instructions && (
                                    <p className="text-xs text-muted-foreground truncate">
                                      {med.instructions}
                                    </p>
                                  )}
                                </div>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className={cn(
                                    "shrink-0 gap-1.5 transition-all",
                                    isSettingThis &&
                                      "bg-emerald-50 border-emerald-200 text-emerald-700"
                                  )}
                                  disabled={isSettingThis}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSetReminder(med, rx.id, medKey);
                                  }}
                                >
                                  {isSettingThis ? (
                                    <>
                                      <CheckCircle2 size={14} />
                                      Done
                                    </>
                                  ) : (
                                    <>
                                      <Bell size={14} />
                                      Set Reminder
                                    </>
                                  )}
                                </Button>
                              </div>
                            );
                          })}
                        </div>
                        {rx.instructions && (
                          <div className="mt-4 rounded-lg bg-muted/50 p-3 text-sm">
                            <span className="font-medium">Instructions: </span>
                            {rx.instructions}
                          </div>
                        )}
                        <div className="mt-4 flex justify-end">
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1.5"
                            onClick={() => {
                              downloadPrescriptionPDF({
                                hospitalName: (rx as any).hospital?.name || "Hospital",
                                hospitalAddress: (rx as any).hospital?.address || "",
                                doctorName: (rx as any).doctor?.name || "Doctor",
                                doctorSpecialization: (rx as any).doctor?.specialization || "",
                                patientName: "Patient",
                                date: rx.issued_at
                                  ? format(new Date(rx.issued_at), "dd MMM yyyy")
                                  : "",
                                diagnosis: rx.diagnosis || "",
                                medicines: rx.medicines as MedicineItem[],
                                instructions: rx.instructions,
                              });
                            }}
                          >
                            <Download size={14} />
                            Download PDF
                          </Button>
                        </div>
                      </CardContent>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
