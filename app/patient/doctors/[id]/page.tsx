"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Star,
  MapPin,
  Calendar,
  Clock,
  User,
  Stethoscope,
  GraduationCap,
  MessageSquare,
} from "lucide-react";
import { format } from "date-fns";
import Image from "next/image";
import { cn } from "@/lib/utils";
import type { Doctor, Review } from "@/types/database";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

interface DoctorDetail extends Omit<Doctor, "hospital"> {
  hospital?: { name: string; city: string; address: string } | null;
}

interface ReviewWithPatient extends Omit<Review, "patient"> {
  patient?: { full_name: string } | null;
}

function DetailSkeleton() {
  return (
    <div className="space-y-6 max-w-3xl">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-48 rounded-xl" />
      <Skeleton className="h-32 rounded-xl" />
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}

export default function DoctorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { supabase } = useAuth();
  const [doctor, setDoctor] = useState<DoctorDetail | null>(null);
  const [reviews, setReviews] = useState<ReviewWithPatient[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const fetchDoctor = async () => {
      const { data: doc } = await supabase
        .from("doctors")
        .select("*, hospital:hospitals(name, city, address)")
        .eq("id", id)
        .single();

      if (doc) setDoctor(doc as DoctorDetail);

      const { data: revs } = await supabase
        .from("reviews")
        .select("*, patient:profiles!reviews_patient_id_fkey(full_name)")
        .eq("doctor_id", id)
        .order("created_at", { ascending: false });

      setReviews((revs as ReviewWithPatient[]) || []);
      setLoading(false);
    };

    fetchDoctor();
  }, [id, supabase]);

  if (loading) return <DetailSkeleton />;

  if (!doctor) {
    return (
      <EmptyState
        icon={<Stethoscope size={24} />}
        title="Doctor not found"
        description="This doctor profile doesn't exist or has been removed."
        action={
          <Link href="/patient/doctors">
            <Button variant="outline">Back to Doctors</Button>
          </Link>
        }
      />
    );
  }

  const avgRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Doctor Profile"
        breadcrumbs={[
          { label: "Doctors", href: "/patient/doctors" },
          { label: doctor.name },
        ]}
      />

      {/* Profile Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-5">
            {doctor.avatar_url ? (
              <Image
                src={doctor.avatar_url}
                alt={doctor.name}
                width={80}
                height={80}
                className="h-20 w-20 shrink-0 rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-cyan-100 to-teal-100 text-cyan-700 dark:from-cyan-900 dark:to-teal-900 dark:text-cyan-300">
                <User size={36} />
              </div>
            )}
            <div className="flex-1 space-y-2">
              <div>
                <h2 className="text-xl font-bold">{doctor.name}</h2>
                <p className="text-muted-foreground">
                  {doctor.specialization}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-sm">
                {avgRating > 0 && (
                  <div className="flex items-center gap-1.5">
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={14}
                          className={cn(
                            s <= Math.round(avgRating)
                              ? "fill-amber-400 text-amber-400"
                              : "text-muted-foreground/30"
                          )}
                        />
                      ))}
                    </div>
                    <span className="font-medium">{avgRating.toFixed(1)}</span>
                    <span className="text-muted-foreground">
                      ({reviews.length} review{reviews.length !== 1 ? "s" : ""})
                    </span>
                  </div>
                )}
                <Badge variant="secondary" className="text-xs font-semibold">
                  ₹{doctor.consultation_fee}
                </Badge>
              </div>

              {doctor.qualification && (
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <GraduationCap size={14} />
                  {doctor.qualification}
                </div>
              )}

              {doctor.hospital && (
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin size={14} />
                  {doctor.hospital.name}, {doctor.hospital.city}
                </div>
              )}
            </div>
          </div>

          {doctor.bio && (
            <div className="mt-4 rounded-lg bg-muted/40 p-4">
              <p className="text-sm leading-relaxed">{doctor.bio}</p>
            </div>
          )}

          <Link href="/patient/appointments/book" className="mt-5 block">
            <Button className="w-full sm:w-auto gap-1.5 bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700">
              <Calendar size={16} />
              Book Appointment
            </Button>
          </Link>
        </CardContent>
      </Card>

      {/* Schedule Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">
            Availability
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-xs text-muted-foreground mb-2">Available Days</p>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day, i) => {
                const available = doctor.available_days.includes(i);
                return (
                  <span
                    key={day}
                    className={cn(
                      "inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-medium",
                      available
                        ? "bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300"
                        : "bg-muted/50 text-muted-foreground/40"
                    )}
                  >
                    {day}
                  </span>
                );
              })}
            </div>
          </div>

          {doctor.available_slots.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground mb-2">
                Time Slots ({doctor.available_slots.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {doctor.available_slots.map((slot) => (
                  <span
                    key={slot}
                    className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-medium"
                  >
                    <Clock size={10} />
                    {slot}
                  </span>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reviews */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">
            Reviews ({reviews.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {reviews.length === 0 ? (
            <EmptyState
              icon={<MessageSquare size={22} />}
              title="No reviews yet"
              description="Be the first to review after your appointment."
              className="py-8"
            />
          ) : (
            <div className="space-y-4">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="rounded-lg border border-border/50 p-4"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                        <User size={14} />
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          {review.patient?.full_name || "Patient"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(review.created_at), "MMM d, yyyy")}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={12}
                          className={cn(
                            s <= review.rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-muted-foreground/30"
                          )}
                        />
                      ))}
                    </div>
                  </div>
                  {review.comment && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {review.comment}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
