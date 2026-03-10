"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  Star,
  ChevronLeft,
  Check,
  Stethoscope,
  MapPin,
  CalendarDays,
  Clock,
  User,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import type { Doctor } from "@/types/database";

type DoctorWithHospital = Doctor & { hospital: { name: string } };

const STEPS = [
  { label: "Doctor", icon: Stethoscope },
  { label: "Date", icon: CalendarDays },
  { label: "Time", icon: Clock },
  { label: "Confirm", icon: CheckCircle2 },
] as const;

const stepVariants = {
  enter: { opacity: 0, x: 40 },
  center: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -40 },
};

function BookingSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-10 w-full max-w-md" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-40 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function BookAppointmentPage() {
  const { user, supabase } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loadingDoctors, setLoadingDoctors] = useState(true);

  const [doctors, setDoctors] = useState<DoctorWithHospital[]>([]);
  const [search, setSearch] = useState("");
  const [selectedDoctor, setSelectedDoctor] =
    useState<DoctorWithHospital | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [takenSlots, setTakenSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchDoctors = async () => {
      const { data } = await supabase
        .from("doctors")
        .select("*, hospital:hospitals(name)")
        .eq("is_active", true)
        .order("name");
      setDoctors((data as any) ?? []);
      setLoadingDoctors(false);
    };
    fetchDoctors();
  }, [supabase]);

  useEffect(() => {
    if (!selectedDoctor || !selectedDate) return;
    setLoadingSlots(true);
    const fetchTaken = async () => {
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      const { data } = await supabase
        .from("appointments")
        .select("time_slot")
        .eq("doctor_id", selectedDoctor.id)
        .eq("date", dateStr)
        .in("status", ["pending", "confirmed"]);
      setTakenSlots((data ?? []).map((d: any) => d.time_slot));
      setLoadingSlots(false);
    };
    fetchTaken();
  }, [selectedDoctor, selectedDate, supabase]);

  const filteredDoctors = doctors.filter(
    (d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.specialization.toLowerCase().includes(search.toLowerCase()) ||
      d.hospital?.name.toLowerCase().includes(search.toLowerCase())
  );

  const isDateDisabled = (date: Date) => {
    if (!selectedDoctor) return true;
    const day = date.getDay();
    if (!selectedDoctor.available_days.includes(day)) return true;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  const handleSelectDoctor = (doctor: DoctorWithHospital) => {
    setSelectedDoctor(doctor);
    setSelectedDate(undefined);
    setSelectedSlot("");
    setStep(1);
  };

  const handleSelectDate = (date: Date | undefined) => {
    setSelectedDate(date);
    setSelectedSlot("");
    if (date) setStep(2);
  };

  const handleSelectSlot = (slot: string) => {
    setSelectedSlot(slot);
    setStep(3);
  };

  const handleSubmit = async () => {
    if (!user || !selectedDoctor || !selectedDate || !selectedSlot) return;
    setSubmitting(true);
    const { error } = await supabase.from("appointments").insert({
      patient_id: user.id,
      doctor_id: selectedDoctor.id,
      hospital_id: selectedDoctor.hospital_id,
      date: format(selectedDate, "yyyy-MM-dd"),
      time_slot: selectedSlot,
      status: "pending",
      notes: notes.trim() || null,
    });
    setSubmitting(false);
    if (error) {
      toast.error("Failed to book appointment");
      return;
    }
    toast.success("Appointment booked successfully!");
    router.push("/patient/appointments");
  };

  if (loadingDoctors) return <BookingSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Book Appointment"
        description="Find a doctor and schedule your visit"
        breadcrumbs={[
          { label: "Appointments", href: "/patient/appointments" },
          { label: "Book" },
        ]}
      />

      {/* Step indicator */}
      <div className="flex items-center gap-1 sm:gap-2">
        {STEPS.map((s, i) => (
          <div key={s.label} className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => {
                if (i < step) setStep(i);
              }}
              disabled={i > step}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm font-medium transition-all",
                i < step
                  ? "bg-cyan-600 text-white cursor-pointer hover:bg-cyan-700"
                  : i === step
                    ? "bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200 dark:bg-cyan-950 dark:text-cyan-300 dark:ring-cyan-800"
                    : "bg-muted text-muted-foreground cursor-not-allowed"
              )}
            >
              {i < step ? (
                <Check size={14} />
              ) : (
                <s.icon size={14} />
              )}
              <span className="hidden sm:inline">{s.label}</span>
            </button>
            {i < STEPS.length - 1 && (
              <div
                className={cn(
                  "h-px w-4 sm:w-8 transition-colors",
                  i < step ? "bg-cyan-400" : "bg-border"
                )}
              />
            )}
          </div>
        ))}
      </div>

      {/* Step content */}
      <AnimatePresence mode="wait">
        {step === 0 && (
          <motion.div
            key="step-0"
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="space-y-4"
          >
            <div className="relative max-w-md">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                placeholder="Search by name, specialization, or hospital..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-10 pl-9"
              />
            </div>
            {filteredDoctors.length === 0 ? (
              <EmptyState
                icon={<Stethoscope size={22} />}
                title="No doctors found"
                description="Try a different search term."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredDoctors.map((doc) => (
                  <Card
                    key={doc.id}
                    className={cn(
                      "group cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md",
                      selectedDoctor?.id === doc.id &&
                        "ring-2 ring-cyan-500 shadow-md"
                    )}
                    onClick={() => handleSelectDoctor(doc)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-cyan-100 to-teal-100 text-cyan-700 dark:from-cyan-900 dark:to-teal-900 dark:text-cyan-300">
                          <User size={20} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold truncate">
                            Dr. {doc.name}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {doc.specialization}
                          </p>
                        </div>
                      </div>

                      {doc.hospital?.name && (
                        <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <MapPin size={12} />
                          {doc.hospital.name}
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-3">
                        <Badge variant="secondary" className="text-xs">
                          ₹{doc.consultation_fee}
                        </Badge>
                        {doc.avg_rating != null && doc.avg_rating > 0 && (
                          <div className="flex items-center gap-1 text-sm">
                            <Star
                              size={14}
                              className="fill-amber-400 text-amber-400"
                            />
                            <span className="font-medium">
                              {doc.avg_rating.toFixed(1)}
                            </span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {step === 1 && selectedDoctor && (
          <motion.div
            key="step-1"
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="space-y-4"
          >
            <Card className="w-fit">
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-50 text-cyan-600 dark:bg-cyan-950 dark:text-cyan-400">
                  <User size={16} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Booking with</p>
                  <p className="font-medium text-sm">
                    Dr. {selectedDoctor.name} &middot;{" "}
                    {selectedDoctor.specialization}
                  </p>
                </div>
              </CardContent>
            </Card>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={handleSelectDate}
              disabled={isDateDisabled}
            />
          </motion.div>
        )}

        {step === 2 && selectedDoctor && selectedDate && (
          <motion.div
            key="step-2"
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="space-y-4"
          >
            <Card className="w-fit">
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-50 text-cyan-600 dark:bg-cyan-950 dark:text-cyan-400">
                  <CalendarDays size={16} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Dr. {selectedDoctor.name}
                  </p>
                  <p className="font-medium text-sm">
                    {format(selectedDate, "EEEE, MMM d, yyyy")}
                  </p>
                </div>
              </CardContent>
            </Card>

            <p className="text-sm font-medium">
              Choose a time slot
            </p>

            {loadingSlots ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-9 rounded-lg" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                {selectedDoctor.available_slots.map((slot) => {
                  const taken = takenSlots.includes(slot);
                  const selected = selectedSlot === slot;
                  return (
                    <button
                      key={slot}
                      disabled={taken}
                      onClick={() => handleSelectSlot(slot)}
                      className={cn(
                        "flex h-10 items-center justify-center rounded-lg border text-sm font-medium transition-all",
                        taken
                          ? "border-border/30 bg-muted/50 text-muted-foreground/50 line-through cursor-not-allowed"
                          : selected
                            ? "border-cyan-500 bg-cyan-600 text-white shadow-sm"
                            : "border-border bg-background text-foreground hover:border-cyan-300 hover:bg-cyan-50 dark:hover:bg-cyan-950"
                      )}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            )}
            {!loadingSlots && selectedDoctor.available_slots.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No slots configured for this doctor.
              </p>
            )}
          </motion.div>
        )}

        {step === 3 && selectedDoctor && selectedDate && selectedSlot && (
          <motion.div
            key="step-3"
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="space-y-4 max-w-lg"
          >
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-lg mb-4">Booking Summary</h3>
                <div className="space-y-3">
                  {[
                    { label: "Doctor", value: `Dr. ${selectedDoctor.name}` },
                    {
                      label: "Specialization",
                      value: selectedDoctor.specialization,
                    },
                    { label: "Hospital", value: selectedDoctor.hospital?.name },
                    {
                      label: "Date",
                      value: format(selectedDate, "EEEE, MMM d, yyyy"),
                    },
                    { label: "Time", value: selectedSlot },
                    {
                      label: "Fee",
                      value: `₹${selectedDoctor.consultation_fee}`,
                      bold: true,
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between py-1.5 border-b border-border/40 last:border-0"
                    >
                      <span className="text-sm text-muted-foreground">
                        {row.label}
                      </span>
                      <span
                        className={cn(
                          "text-sm",
                          row.bold ? "font-semibold" : "font-medium"
                        )}
                      >
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div>
              <p className="text-sm font-medium mb-2">
                Notes for the doctor (optional)
              </p>
              <Textarea
                placeholder="Describe your symptoms or reason for visit..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>

            <Button
              className="w-full h-11 bg-linear-to-r from-cyan-600 to-teal-600 text-white shadow-lg shadow-teal-600/20 hover:from-cyan-700 hover:to-teal-700"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="mr-2 animate-spin" />
                  Booking...
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} className="mr-2" />
                  Confirm Booking
                </>
              )}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Back button */}
      {step > 0 && (
        <div className="pt-2">
          <Button variant="outline" onClick={() => setStep(step - 1)}>
            <ChevronLeft size={16} className="mr-1" />
            Back
          </Button>
        </div>
      )}
    </div>
  );
}
