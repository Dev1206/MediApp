"use client";

import { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Calendar,
  Pill,
  FileText,
  ChevronDown,
  MapPin,
  Clock,
  ClipboardList,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import type { MedicineItem } from "@/types/database";

type FilterType = "all" | "appointment" | "prescription" | "lab_report";

interface TimelineItem {
  id: string;
  type: "appointment" | "prescription" | "lab_report";
  date: string;
  title: string;
  subtitle: string;
  status?: string;
  details?: any;
}

const typeConfig: Record<
  string,
  { icon: typeof Calendar; color: string; bg: string; label: string }
> = {
  appointment: {
    icon: Calendar,
    color: "text-cyan-600 dark:text-cyan-400",
    bg: "bg-cyan-50 dark:bg-cyan-950",
    label: "Appointment",
  },
  prescription: {
    icon: Pill,
    color: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-50 dark:bg-violet-950",
    label: "Prescription",
  },
  lab_report: {
    icon: FileText,
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-50 dark:bg-blue-950",
    label: "Lab Report",
  },
};

function HistorySkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <div className="flex gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-28 rounded-full" />
        ))}
      </div>
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function MedicalHistoryPage() {
  const { user, supabase } = useAuth();
  const [items, setItems] = useState<TimelineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const fetchAll = async () => {
      const [{ data: appts }, { data: rxs }, { data: labs }] =
        await Promise.all([
          supabase
            .from("appointments")
            .select(
              "id, date, time_slot, status, notes, doctor:doctors(name, specialization), hospital:hospitals(name)"
            )
            .eq("patient_id", user.id)
            .order("date", { ascending: false }),
          supabase
            .from("prescriptions")
            .select(
              "id, diagnosis, medicines, instructions, issued_at, doctor:doctors(name, specialization)"
            )
            .eq("patient_id", user.id)
            .order("issued_at", { ascending: false }),
          supabase
            .from("lab_reports")
            .select("id, report_name, report_type, notes, file_url, uploaded_at")
            .eq("patient_id", user.id)
            .order("uploaded_at", { ascending: false }),
        ]);

      const timeline: TimelineItem[] = [];

      (appts || []).forEach((a: any) => {
        timeline.push({
          id: `appt-${a.id}`,
          type: "appointment",
          date: a.date,
          title: `Dr. ${a.doctor?.name || "Doctor"}`,
          subtitle: `${a.doctor?.specialization || "Consultation"} at ${a.hospital?.name || "Hospital"}`,
          status: a.status,
          details: { time_slot: a.time_slot, notes: a.notes },
        });
      });

      (rxs || []).forEach((r: any) => {
        timeline.push({
          id: `rx-${r.id}`,
          type: "prescription",
          date: r.issued_at?.split("T")[0] || "",
          title: r.diagnosis || "Prescription",
          subtitle: `By Dr. ${r.doctor?.name || "Doctor"}`,
          details: {
            medicines: r.medicines as MedicineItem[],
            instructions: r.instructions,
          },
        });
      });

      (labs || []).forEach((l: any) => {
        timeline.push({
          id: `lab-${l.id}`,
          type: "lab_report",
          date: l.uploaded_at?.split("T")[0] || "",
          title: l.report_name,
          subtitle: l.report_type,
          details: { notes: l.notes, file_url: l.file_url },
        });
      });

      timeline.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      setItems(timeline);
      setLoading(false);
    };

    fetchAll();
  }, [user, supabase]);

  const filtered = useMemo(
    () => (filter === "all" ? items : items.filter((i) => i.type === filter)),
    [items, filter]
  );

  if (loading) return <HistorySkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medical History"
        description="Your complete health timeline"
      />

      {/* Filter Chips */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "All", items.length],
            ["appointment", "Appointments", items.filter((i) => i.type === "appointment").length],
            ["prescription", "Prescriptions", items.filter((i) => i.type === "prescription").length],
            ["lab_report", "Lab Reports", items.filter((i) => i.type === "lab_report").length],
          ] as [FilterType, string, number][]
        ).map(([key, label, count]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
              filter === key
                ? "bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            )}
          >
            {label}
            <span className="ml-1.5 opacity-70">({count})</span>
          </button>
        ))}
      </div>

      {/* Timeline */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={22} />}
          title="No records found"
          description={
            filter === "all"
              ? "Your medical history will appear here after your first visit."
              : `No ${filter.replace("_", " ")} records found.`
          }
        />
      ) : (
        <div className="relative space-y-0">
          {filtered.map((item, i) => {
            const config = typeConfig[item.type];
            const Icon = config.icon;
            const expanded = expandedId === item.id;

            return (
              <div key={item.id} className="flex gap-3">
                {/* Timeline connector */}
                <div className="flex flex-col items-center">
                  <div
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                      config.bg,
                      config.color
                    )}
                  >
                    <Icon size={16} />
                  </div>
                  {i < filtered.length - 1 && (
                    <div className="w-px flex-1 bg-border" />
                  )}
                </div>

                {/* Content */}
                <div className="pb-5 flex-1 min-w-0">
                  <button
                    onClick={() =>
                      setExpandedId(expanded ? null : item.id)
                    }
                    className="w-full text-left rounded-xl border border-border/50 p-3.5 transition-all hover:shadow-sm hover:bg-muted/20"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {item.subtitle}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.status && (
                          <Badge variant="outline" className="text-[10px]">
                            {item.status}
                          </Badge>
                        )}
                        <span className="text-[10px] text-muted-foreground">
                          {format(new Date(item.date), "MMM d, yyyy")}
                        </span>
                        <motion.div
                          animate={{ rotate: expanded ? 180 : 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <ChevronDown
                            size={14}
                            className="text-muted-foreground"
                          />
                        </motion.div>
                      </div>
                    </div>

                    <AnimatePresence>
                      {expanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-3 pt-3 border-t border-border/50 space-y-2">
                            {item.type === "appointment" && (
                              <>
                                <p className="text-xs text-muted-foreground">
                                  <Clock
                                    size={10}
                                    className="inline mr-1"
                                  />
                                  Time: {item.details?.time_slot}
                                </p>
                                {item.details?.notes && (
                                  <p className="text-xs text-muted-foreground">
                                    Notes: {item.details.notes}
                                  </p>
                                )}
                              </>
                            )}
                            {item.type === "prescription" && (
                              <>
                                {item.details?.medicines?.map(
                                  (med: MedicineItem, idx: number) => (
                                    <div
                                      key={idx}
                                      className="rounded-lg bg-muted/40 px-3 py-2 text-xs"
                                    >
                                      <span className="font-medium">
                                        {med.name}
                                      </span>{" "}
                                      &mdash; {med.dosage}, {med.frequency},{" "}
                                      {med.duration}
                                    </div>
                                  )
                                )}
                                {item.details?.instructions && (
                                  <p className="text-xs text-muted-foreground">
                                    Instructions:{" "}
                                    {item.details.instructions}
                                  </p>
                                )}
                              </>
                            )}
                            {item.type === "lab_report" && (
                              <>
                                {item.details?.notes && (
                                  <p className="text-xs text-muted-foreground">
                                    {item.details.notes}
                                  </p>
                                )}
                                {item.details?.file_url && (
                                  <a
                                    href={item.details.file_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-cyan-600 hover:underline"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    View Report
                                  </a>
                                )}
                              </>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
