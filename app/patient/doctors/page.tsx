"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { Doctor, Review } from "@/types/database";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Star,
  Search,
  MapPin,
  Stethoscope,
  User,
  ArrowUpDown,
  Calendar,
} from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface DoctorWithRating extends Omit<Doctor, "hospital"> {
  hospital?: { name: string; city: string } | null;
  avg_rating: number;
  total_reviews: number;
}

type SortOption = "name" | "rating" | "fee-low" | "fee-high";

function DoctorsSkeleton() {
  return (
    <div className="space-y-6">
      <PageHeader title="Find Doctors" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-52 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function DoctorsPage() {
  const { supabase, loading } = useAuth();
  const [doctors, setDoctors] = useState<DoctorWithRating[]>([]);
  const [fetching, setFetching] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedSpec, setSelectedSpec] = useState<string | null>(null);
  const [sort, setSort] = useState<SortOption>("name");

  useEffect(() => {
    const fetchDoctors = async () => {
      const [{ data: doctorsData }, { data: reviewsData }] =
        await Promise.all([
          supabase
            .from("doctors")
            .select("*, hospital:hospitals(name, city)")
            .eq("is_active", true),
          supabase.from("reviews").select("doctor_id, rating"),
        ]);

      if (!doctorsData) {
        setFetching(false);
        return;
      }

      const ratingMap: Record<string, { sum: number; count: number }> = {};
      (reviewsData ?? []).forEach(
        (r: Pick<Review, "doctor_id" | "rating">) => {
          if (!ratingMap[r.doctor_id])
            ratingMap[r.doctor_id] = { sum: 0, count: 0 };
          ratingMap[r.doctor_id].sum += r.rating;
          ratingMap[r.doctor_id].count += 1;
        }
      );

      const enriched: DoctorWithRating[] = doctorsData.map(
        (
          doc: Doctor & { hospital?: { name: string; city: string } | null }
        ) => {
          const stats = ratingMap[doc.id];
          return {
            ...doc,
            avg_rating: stats ? stats.sum / stats.count : 0,
            total_reviews: stats?.count ?? 0,
          };
        }
      );

      setDoctors(enriched);
      setFetching(false);
    };

    fetchDoctors();
  }, [supabase]);

  const specializations = useMemo(() => {
    const specs = new Set(doctors.map((d) => d.specialization));
    return Array.from(specs).sort();
  }, [doctors]);

  const filtered = useMemo(() => {
    let result = doctors.filter((d) => {
      const q = search.toLowerCase();
      const matchesSearch =
        d.name.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q);
      const matchesSpec = !selectedSpec || d.specialization === selectedSpec;
      return matchesSearch && matchesSpec;
    });

    result.sort((a, b) => {
      switch (sort) {
        case "rating":
          return b.avg_rating - a.avg_rating;
        case "fee-low":
          return a.consultation_fee - b.consultation_fee;
        case "fee-high":
          return b.consultation_fee - a.consultation_fee;
        default:
          return a.name.localeCompare(b.name);
      }
    });

    return result;
  }, [doctors, search, selectedSpec, sort]);

  if (loading || fetching) return <DoctorsSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Find Doctors"
        description="Browse and find the right doctor for you"
      />

      {/* Search and sort */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or specialization..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 pl-9"
          />
        </div>
        <div className="flex gap-2">
          {(
            [
              ["name", "Name"],
              ["rating", "Rating"],
              ["fee-low", "Fee: Low"],
              ["fee-high", "Fee: High"],
            ] as [SortOption, string][]
          ).map(([value, label]) => (
            <Button
              key={value}
              variant={sort === value ? "default" : "outline"}
              size="sm"
              className={cn(
                "text-xs",
                sort === value &&
                  "bg-linear-to-r from-cyan-600 to-teal-600 text-white"
              )}
              onClick={() => setSort(value)}
            >
              <ArrowUpDown size={12} className="mr-1" />
              {label}
            </Button>
          ))}
        </div>
      </div>

      {/* Specialization filter chips */}
      {specializations.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedSpec(null)}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              !selectedSpec
                ? "bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            )}
          >
            All
          </button>
          {specializations.map((spec) => (
            <button
              key={spec}
              onClick={() =>
                setSelectedSpec(selectedSpec === spec ? null : spec)
              }
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                selectedSpec === spec
                  ? "bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              )}
            >
              {spec}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Stethoscope className="size-6" />}
          title="No doctors found"
          description={
            search || selectedSpec
              ? "Try adjusting your search or filters."
              : "No active doctors available at the moment."
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((doc) => (
            <Card
              key={doc.id}
              className="group transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  {doc.avatar_url ? (
                    <Image
                      src={doc.avatar_url}
                      alt={doc.name}
                      width={48}
                      height={48}
                      className="h-12 w-12 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-cyan-100 to-teal-100 text-cyan-700 dark:from-cyan-900 dark:to-teal-900 dark:text-cyan-300">
                      <User size={22} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{doc.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {doc.specialization}
                    </p>
                    {doc.qualification && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {doc.qualification}
                      </p>
                    )}
                  </div>
                </div>

                {doc.hospital && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin size={12} />
                    {doc.hospital.name}, {doc.hospital.city}
                  </div>
                )}

                <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-3">
                  <div className="flex items-center gap-1.5">
                    {doc.avg_rating > 0 ? (
                      <>
                        <div className="flex gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              size={12}
                              className={cn(
                                s <= Math.round(doc.avg_rating)
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-muted-foreground/30"
                              )}
                            />
                          ))}
                        </div>
                        <span className="text-xs font-medium">
                          {doc.avg_rating.toFixed(1)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          ({doc.total_reviews})
                        </span>
                      </>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        No reviews
                      </span>
                    )}
                  </div>
                  <Badge variant="secondary" className="text-xs font-semibold">
                    ₹{doc.consultation_fee}
                  </Badge>
                </div>

                <Link href={`/patient/doctors/${doc.id}`} className="mt-3 block">
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full gap-1.5"
                  >
                    View Profile
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
