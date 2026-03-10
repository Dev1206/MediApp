"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Calendar,
  Plus,
  Star,
  Clock,
  User,
  MapPin,
  XCircle,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Appointment } from "@/types/database";

const statusConfig: Record<
  string,
  {
    variant: "default" | "secondary" | "destructive" | "outline";
    dot: string;
  }
> = {
  pending: { variant: "outline", dot: "bg-amber-400" },
  confirmed: { variant: "default", dot: "bg-emerald-400" },
  completed: { variant: "secondary", dot: "bg-blue-400" },
  cancelled: { variant: "destructive", dot: "bg-red-400" },
};

type AppointmentWithDetails = Appointment & {
  doctor: { name: string; specialization: string };
  hospital: { name: string };
};

function AppointmentsSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-24 rounded-xl" />
      ))}
    </div>
  );
}

export default function AppointmentsPage() {
  const { user, supabase } = useAuth();
  const [appointments, setAppointments] = useState<AppointmentWithDetails[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewAppointmentId, setReviewAppointmentId] = useState<string>("");
  const [reviewDoctorId, setReviewDoctorId] = useState<string>("");
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleAppt, setRescheduleAppt] =
    useState<AppointmentWithDetails | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<Date | undefined>();
  const [rescheduleSlot, setRescheduleSlot] = useState<string>("");
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [rescheduling, setRescheduling] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const fetchAppointments = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("appointments")
      .select(
        "*, doctor:doctors(name, specialization), hospital:hospitals(name)"
      )
      .eq("patient_id", user.id)
      .order("date", { ascending: false })
      .order("time_slot", { ascending: false });
    setAppointments((data as any) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    fetchAppointments();
  }, [user, supabase]);

  const today = new Date().toISOString().split("T")[0];

  const upcoming = appointments.filter(
    (a) =>
      a.date >= today && (a.status === "pending" || a.status === "confirmed")
  );
  const past = appointments.filter(
    (a) => a.date < today || a.status === "completed"
  );
  const cancelled = appointments.filter((a) => a.status === "cancelled");

  const handleCancel = async (id: string) => {
    const { error } = await supabase
      .from("appointments")
      .update({ status: "cancelled" })
      .eq("id", id);
    if (error) {
      toast.error("Failed to cancel appointment");
      return;
    }
    toast.success("Appointment cancelled");
    fetchAppointments();
  };

  const openReschedule = (appt: AppointmentWithDetails) => {
    setRescheduleAppt(appt);
    setRescheduleDate(undefined);
    setRescheduleSlot("");
    setAvailableSlots([]);
    setRescheduleOpen(true);
  };

  const fetchSlotsForDate = async (date: Date) => {
    if (!rescheduleAppt) return;
    setLoadingSlots(true);
    setRescheduleSlot("");

    const { data: doctor } = await supabase
      .from("doctors")
      .select("available_slots, available_days")
      .eq("id", rescheduleAppt.doctor_id)
      .single();

    if (!doctor) {
      setAvailableSlots([]);
      setLoadingSlots(false);
      return;
    }

    const dayOfWeek = date.getDay() === 0 ? 6 : date.getDay() - 1;
    if (!doctor.available_days.includes(dayOfWeek)) {
      setAvailableSlots([]);
      setLoadingSlots(false);
      return;
    }

    const dateStr = format(date, "yyyy-MM-dd");
    const { data: booked } = await supabase
      .from("appointments")
      .select("time_slot")
      .eq("doctor_id", rescheduleAppt.doctor_id)
      .eq("date", dateStr)
      .in("status", ["pending", "confirmed"]);

    const bookedSlots = new Set((booked || []).map((b) => b.time_slot));
    const free = (doctor.available_slots || []).filter(
      (s: string) => !bookedSlots.has(s)
    );
    setAvailableSlots(free);
    setLoadingSlots(false);
  };

  const handleReschedule = async () => {
    if (!rescheduleAppt || !rescheduleDate || !rescheduleSlot) return;
    setRescheduling(true);

    const dateStr = format(rescheduleDate, "yyyy-MM-dd");
    const { error } = await supabase
      .from("appointments")
      .update({ date: dateStr, time_slot: rescheduleSlot, status: "pending" })
      .eq("id", rescheduleAppt.id);

    setRescheduling(false);
    if (error) {
      toast.error("Failed to reschedule appointment");
      return;
    }
    toast.success("Appointment rescheduled successfully");
    setRescheduleOpen(false);
    fetchAppointments();
  };

  const openReviewDialog = (appointmentId: string, doctorId: string) => {
    setReviewAppointmentId(appointmentId);
    setReviewDoctorId(doctorId);
    setRating(0);
    setHoverRating(0);
    setComment("");
    setReviewOpen(true);
  };

  const handleSubmitReview = async () => {
    if (rating === 0) {
      toast.error("Please select a rating");
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from("reviews").insert({
      doctor_id: reviewDoctorId,
      patient_id: user!.id,
      appointment_id: reviewAppointmentId,
      rating,
      comment: comment.trim() || null,
    });
    setSubmitting(false);
    if (error) {
      toast.error("Failed to submit review");
      return;
    }
    toast.success("Review submitted!");
    setReviewOpen(false);
  };

  const renderAppointmentCard = (
    appt: AppointmentWithDetails,
    tab: "upcoming" | "past" | "cancelled"
  ) => {
    const config = statusConfig[appt.status];
    return (
      <Card
        key={appt.id}
        className="group transition-all duration-200 hover:shadow-md"
      >
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cyan-50 text-cyan-600 dark:bg-cyan-950 dark:text-cyan-400">
                <User size={20} />
              </div>
              <div className="space-y-1">
                <p className="font-semibold">Dr. {appt.doctor?.name}</p>
                <p className="text-sm text-muted-foreground">
                  {appt.doctor?.specialization}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MapPin size={12} />
                    {appt.hospital?.name}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock size={12} />
                    {format(new Date(appt.date), "MMM d, yyyy")} at{" "}
                    {appt.time_slot}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:flex-col sm:items-end">
              <Badge variant={config.variant} className="gap-1.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${config.dot}`}
                />
                {appt.status}
              </Badge>
              {tab === "upcoming" &&
                (appt.status === "pending" || appt.status === "confirmed") && (
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1"
                      onClick={() => openReschedule(appt)}
                    >
                      <RefreshCw size={14} />
                      Reschedule
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="gap-1"
                      onClick={() => handleCancel(appt.id)}
                    >
                      <XCircle size={14} />
                      Cancel
                    </Button>
                  </div>
                )}
              {tab === "past" && appt.status === "completed" && (
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1"
                  onClick={() => openReviewDialog(appt.id, appt.doctor_id)}
                >
                  <Star size={14} />
                  Review
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderList = (
    list: AppointmentWithDetails[],
    tab: "upcoming" | "past" | "cancelled"
  ) => {
    if (loading) return <AppointmentsSkeleton />;
    if (list.length === 0) {
      return (
        <EmptyState
          icon={<Calendar size={22} />}
          title="No appointments"
          description={`You don't have any ${tab} appointments.`}
          action={
            tab === "upcoming" ? (
              <Link href="/patient/appointments/book">
                <Button size="sm">
                  <Plus size={14} className="mr-1" />
                  Book Now
                </Button>
              </Link>
            ) : undefined
          }
        />
      );
    }
    return (
      <div className="space-y-3">
        {list.map((appt) => renderAppointmentCard(appt, tab))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Appointments" description="Manage your appointments">
        <Link href="/patient/appointments/book">
          <Button className="gap-1.5 bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700">
            <Plus size={16} />
            Book Appointment
          </Button>
        </Link>
      </PageHeader>

      <Tabs defaultValue="upcoming">
        <TabsList>
          <TabsTrigger value="upcoming">
            Upcoming
            {upcoming.length > 0 && (
              <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-cyan-100 px-1.5 text-xs font-medium text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300">
                {upcoming.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
        </TabsList>
        <TabsContent value="upcoming" className="mt-4">
          {renderList(upcoming, "upcoming")}
        </TabsContent>
        <TabsContent value="past" className="mt-4">
          {renderList(past, "past")}
        </TabsContent>
        <TabsContent value="cancelled" className="mt-4">
          {renderList(cancelled, "cancelled")}
        </TabsContent>
      </Tabs>

      {/* Review dialog with interactive stars */}
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Write a Review</DialogTitle>
          </DialogHeader>
          <div className="space-y-5">
            <div>
              <p className="text-sm font-medium mb-3">Rating</p>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= (hoverRating || rating);
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className={cn(
                        "rounded-lg p-1.5 transition-all duration-150",
                        active
                          ? "scale-110 text-amber-400"
                          : "text-muted-foreground/40 hover:text-amber-300"
                      )}
                    >
                      <Star
                        size={32}
                        className={cn(active && "fill-amber-400")}
                      />
                    </button>
                  );
                })}
              </div>
              {rating > 0 && (
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {
                    ["", "Poor", "Fair", "Good", "Very Good", "Excellent"][
                      rating
                    ]
                  }
                </p>
              )}
            </div>
            <div>
              <p className="text-sm font-medium mb-2">Comment (optional)</p>
              <Textarea
                placeholder="Share your experience..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleSubmitReview}
              disabled={submitting || rating === 0}
              className="bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700"
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reschedule dialog */}
      <Dialog open={rescheduleOpen} onOpenChange={setRescheduleOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reschedule Appointment</DialogTitle>
          </DialogHeader>

          {rescheduleAppt && (
            <div className="rounded-lg bg-muted/40 p-3 space-y-1">
              <p className="text-sm font-medium">
                Dr. {rescheduleAppt.doctor?.name}
              </p>
              <p className="text-xs text-muted-foreground">
                Currently: {format(new Date(rescheduleAppt.date), "MMM d, yyyy")}{" "}
                at {rescheduleAppt.time_slot}
              </p>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium mb-2">Select New Date</p>
              <div className="flex justify-center">
                <CalendarComponent
                  mode="single"
                  selected={rescheduleDate}
                  onSelect={(date) => {
                    setRescheduleDate(date);
                    if (date) fetchSlotsForDate(date);
                  }}
                  disabled={(date) => date < new Date()}
                  className="rounded-lg border"
                />
              </div>
            </div>

            {rescheduleDate && (
              <div>
                <p className="text-sm font-medium mb-2">Available Slots</p>
                {loadingSlots ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground py-4 justify-center">
                    <Loader2 size={14} className="animate-spin" />
                    Loading slots...
                  </div>
                ) : availableSlots.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No slots available on this date.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {availableSlots.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setRescheduleSlot(slot)}
                        className={cn(
                          "rounded-full px-3 py-1.5 text-xs font-medium transition-colors border",
                          rescheduleSlot === slot
                            ? "bg-cyan-100 border-cyan-300 text-cyan-700 dark:bg-cyan-900 dark:border-cyan-700 dark:text-cyan-300"
                            : "border-border hover:bg-muted"
                        )}
                      >
                        <Clock size={10} className="inline mr-1" />
                        {slot}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setRescheduleOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleReschedule}
              disabled={rescheduling || !rescheduleDate || !rescheduleSlot}
              className="gap-1.5 bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700"
            >
              {rescheduling ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Rescheduling...
                </>
              ) : (
                <>
                  <RefreshCw size={14} />
                  Confirm Reschedule
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
