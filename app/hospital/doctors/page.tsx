"use client";

import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Doctor, Hospital } from "@/types/database";
import { useEffect, useState, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Plus,
  Stethoscope,
  Pencil,
  User,
  Clock,
  X,
  Loader2,
  Zap,
  Trash2,
  Camera,
  ImageIcon,
} from "lucide-react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const doctorSchema = z.object({
  name: z.string().min(1, "Name is required"),
  specialization: z.string().min(1, "Specialization is required"),
  qualification: z.string().min(1, "Qualification is required"),
  bio: z.string().optional(),
  consultation_fee: z.number().min(0, "Fee must be positive"),
  available_days: z.array(z.number()).min(1, "Select at least one day"),
  available_slots: z.array(z.string()).min(1, "Add at least one time slot"),
});

type DoctorFormValues = z.infer<typeof doctorSchema>;

function DoctorsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-52 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function HospitalDoctorsPage() {
  const { user, supabase } = useAuth();
  const [hospital, setHospital] = useState<Hospital | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [slotStart, setSlotStart] = useState("09:00");
  const [slotEnd, setSlotEnd] = useState("17:00");
  const [slotInterval, setSlotInterval] = useState(30);

  const form = useForm<DoctorFormValues>({
    resolver: zodResolver(doctorSchema),
    defaultValues: {
      name: "",
      specialization: "",
      qualification: "",
      bio: "",
      consultation_fee: 0,
      available_days: [],
      available_slots: [],
    },
  });

  const watchedSlots = form.watch("available_slots");
  const watchedDays = form.watch("available_days");

  const fetchDoctors = useCallback(
    async (hospitalId: string) => {
      const { data } = await supabase
        .from("doctors")
        .select("*")
        .eq("hospital_id", hospitalId)
        .order("created_at", { ascending: false });
      setDoctors(data || []);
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
        await fetchDoctors(hosp.id);
      }
      setLoading(false);
    };

    init();
  }, [user, supabase, fetchDoctors]);

  const generateSlots = (start: string, end: string, intervalMin: number): string[] => {
    const slots: string[] = [];
    const [sh, sm] = start.split(":").map(Number);
    const [eh, em] = end.split(":").map(Number);
    let current = sh * 60 + sm;
    const endMins = eh * 60 + em;
    while (current < endMins) {
      const h = Math.floor(current / 60);
      const m = current % 60;
      slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
      current += intervalMin;
    }
    return slots;
  };

  const mergeSlots = (newSlots: string[]) => {
    const current = form.getValues("available_slots");
    const merged = Array.from(new Set([...current, ...newSlots])).sort();
    form.setValue("available_slots", merged, { shouldValidate: true });
  };

  const applyPreset = (preset: "morning" | "afternoon" | "evening" | "fullday") => {
    const presets = {
      morning: { start: "09:00", end: "13:00" },
      afternoon: { start: "13:00", end: "17:00" },
      evening: { start: "17:00", end: "21:00" },
      fullday: { start: "09:00", end: "21:00" },
    };
    const p = presets[preset];
    const slots = generateSlots(p.start, p.end, slotInterval);
    mergeSlots(slots);
    toast.success(`Added ${slots.length} slots`);
  };

  const handleGenerateSlots = () => {
    if (!slotStart || !slotEnd) {
      toast.error("Select start and end time");
      return;
    }
    const slots = generateSlots(slotStart, slotEnd, slotInterval);
    if (slots.length === 0) {
      toast.error("End time must be after start time");
      return;
    }
    mergeSlots(slots);
    toast.success(`Added ${slots.length} slots`);
  };

  const removeSlot = (slot: string) => {
    const current = form.getValues("available_slots");
    form.setValue(
      "available_slots",
      current.filter((s) => s !== slot),
      { shouldValidate: true }
    );
  };

  const clearAllSlots = () => {
    form.setValue("available_slots", [], { shouldValidate: true });
  };

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be under 2MB");
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const openAddDialog = () => {
    setEditingDoctor(null);
    setAvatarFile(null);
    setAvatarPreview(null);
    form.reset({
      name: "",
      specialization: "",
      qualification: "",
      bio: "",
      consultation_fee: 0,
      available_days: [],
      available_slots: [],
    });
    setSlotStart("09:00");
    setSlotEnd("17:00");
    setSlotInterval(30);
    setDialogOpen(true);
  };

  const openEditDialog = (doctor: Doctor) => {
    setEditingDoctor(doctor);
    setAvatarFile(null);
    setAvatarPreview(doctor.avatar_url || null);
    form.reset({
      name: doctor.name,
      specialization: doctor.specialization,
      qualification: doctor.qualification,
      bio: doctor.bio || "",
      consultation_fee: doctor.consultation_fee,
      available_days: doctor.available_days,
      available_slots: doctor.available_slots,
    });
    setSlotStart("09:00");
    setSlotEnd("17:00");
    setSlotInterval(30);
    setDialogOpen(true);
  };

  const onSubmit = async (values: DoctorFormValues) => {
    if (!hospital) return;
    setSubmitting(true);

    let avatarUrl: string | null = editingDoctor?.avatar_url ?? null;

    if (avatarFile) {
      const ext = avatarFile.name.split(".").pop() || "jpg";
      const filePath = `${hospital.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("doctor-avatars")
        .upload(filePath, avatarFile);

      if (uploadError) {
        toast.error("Failed to upload avatar");
        setSubmitting(false);
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("doctor-avatars").getPublicUrl(filePath);
      avatarUrl = publicUrl;
    }

    const payload = {
      hospital_id: hospital.id,
      name: values.name,
      specialization: values.specialization,
      qualification: values.qualification,
      bio: values.bio || null,
      consultation_fee: values.consultation_fee,
      available_days: values.available_days,
      available_slots: values.available_slots,
      avatar_url: avatarUrl,
    };

    if (editingDoctor) {
      const { error } = await supabase
        .from("doctors")
        .update(payload)
        .eq("id", editingDoctor.id);

      if (error) {
        toast.error("Failed to update doctor");
      } else {
        toast.success("Doctor updated successfully");
      }
    } else {
      const { error } = await supabase.from("doctors").insert(payload);

      if (error) {
        toast.error("Failed to add doctor");
      } else {
        toast.success("Doctor added successfully");
      }
    }

    await fetchDoctors(hospital.id);
    setDialogOpen(false);
    setSubmitting(false);
  };

  const toggleActive = async (doctor: Doctor) => {
    const { error } = await supabase
      .from("doctors")
      .update({ is_active: !doctor.is_active })
      .eq("id", doctor.id);

    if (error) {
      toast.error("Failed to update status");
    } else {
      setDoctors((prev) =>
        prev.map((d) =>
          d.id === doctor.id ? { ...d, is_active: !d.is_active } : d
        )
      );
    }
  };

  const toggleDay = (day: number) => {
    const current = form.getValues("available_days");
    if (current.includes(day)) {
      form.setValue(
        "available_days",
        current.filter((d) => d !== day),
        { shouldValidate: true }
      );
    } else {
      form.setValue("available_days", [...current, day].sort(), {
        shouldValidate: true,
      });
    }
  };

  if (loading) return <DoctorsSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader title="Doctors" description="Manage your hospital's doctors">
        <Button
          onClick={openAddDialog}
          className="gap-1.5 bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700"
        >
          <Plus size={16} />
          Add Doctor
        </Button>
      </PageHeader>

      {doctors.length === 0 ? (
        <EmptyState
          icon={<Stethoscope size={24} />}
          title="No doctors yet"
          description="Add your first doctor to start accepting appointments."
          action={
            <Button onClick={openAddDialog} className="gap-1.5">
              <Plus size={14} />
              Add Doctor
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {doctors.map((doctor) => (
            <Card
              key={doctor.id}
              className={cn(
                "group transition-all duration-200 hover:shadow-md",
                !doctor.is_active && "opacity-60"
              )}
            >
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  {doctor.avatar_url ? (
                    <Image
                      src={doctor.avatar_url}
                      alt={doctor.name}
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
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold">{doctor.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {doctor.specialization}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => openEditDialog(doctor)}
                      >
                        <Pencil size={14} />
                      </Button>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground mt-2">
                  {doctor.qualification}
                </p>

                <div className="mt-3 flex items-center justify-between">
                  <Badge variant="secondary" className="text-xs font-semibold">
                    ₹{doctor.consultation_fee}
                  </Badge>
                  <div className="flex flex-wrap gap-1">
                    {doctor.available_days.map((day) => (
                      <span
                        key={day}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-muted text-[10px] font-medium"
                      >
                        {DAYS[day]?.slice(0, 2)}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock size={11} />
                  {doctor.available_slots.length} slot{doctor.available_slots.length !== 1 ? "s" : ""}
                </div>

                <div className="flex items-center justify-between pt-3 mt-3 border-t border-border/50">
                  <span
                    className={cn(
                      "text-xs font-medium",
                      doctor.is_active
                        ? "text-emerald-600"
                        : "text-muted-foreground"
                    )}
                  >
                    {doctor.is_active ? "Active" : "Inactive"}
                  </span>
                  <Switch
                    checked={doctor.is_active}
                    onCheckedChange={() => toggleActive(doctor)}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Doctor Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none]">
          <DialogHeader>
            <DialogTitle>
              {editingDoctor ? "Edit Doctor" : "Add Doctor"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Personal Info Section */}
            <div className="space-y-4">
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Personal Info
              </p>

              {/* Avatar Upload */}
              <div className="flex items-center gap-4">
                <div className="relative group">
                  {avatarPreview ? (
                    <img
                      src={avatarPreview}
                      alt="Avatar preview"
                      className="h-16 w-16 rounded-full object-cover border-2 border-border"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-linear-to-br from-cyan-100 to-teal-100 text-cyan-700 dark:from-cyan-900 dark:to-teal-900 dark:text-cyan-300 border-2 border-border">
                      <User size={24} />
                    </div>
                  )}
                  <label
                    htmlFor="avatar-upload"
                    className="absolute -bottom-1 -right-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-cyan-600 text-white shadow-md transition-transform hover:scale-110"
                  >
                    <Camera size={12} />
                  </label>
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarSelect}
                  />
                </div>
                <div className="text-xs text-muted-foreground">
                  <p className="font-medium text-foreground">Doctor Photo</p>
                  <p>JPG, PNG under 2MB</p>
                  {avatarFile && (
                    <p className="text-cyan-600 mt-0.5 flex items-center gap-1">
                      <ImageIcon size={10} />
                      {avatarFile.name}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" className="h-10" {...form.register("name")} />
                {form.formState.errors.name && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="specialization">Specialization</Label>
                  <Input
                    id="specialization"
                    className="h-10"
                    {...form.register("specialization")}
                  />
                  {form.formState.errors.specialization && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.specialization.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="qualification">Qualification</Label>
                  <Input
                    id="qualification"
                    className="h-10"
                    {...form.register("qualification")}
                  />
                  {form.formState.errors.qualification && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.qualification.message}
                    </p>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="bio">Bio (optional)</Label>
                <Textarea id="bio" rows={2} {...form.register("bio")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="consultation_fee">Consultation Fee (₹)</Label>
                <Input
                  id="consultation_fee"
                  type="number"
                  min={0}
                  className="h-10"
                  {...form.register("consultation_fee", { valueAsNumber: true })}
                />
                {form.formState.errors.consultation_fee && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.consultation_fee.message}
                  </p>
                )}
              </div>
            </div>

            {/* Schedule Section */}
            <div className="space-y-4 border-t pt-4">
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Schedule
              </p>
              <div className="space-y-2">
                <Label>Available Days</Label>
                <div className="flex flex-wrap gap-2">
                  {DAYS.map((day, index) => {
                    const selected = watchedDays.includes(index);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(index)}
                        className={cn(
                          "rounded-full px-3.5 py-1.5 text-xs font-medium border transition-all",
                          selected
                            ? "bg-cyan-600 text-white border-cyan-600 shadow-sm"
                            : "bg-background text-muted-foreground border-border hover:border-cyan-300 hover:text-foreground"
                        )}
                      >
                        {day.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
                {form.formState.errors.available_days && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.available_days.message}
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <Label>Time Slots</Label>

                {/* Quick Presets */}
                <div className="space-y-1.5">
                  <p className="text-xs text-muted-foreground">Quick presets</p>
                  <div className="flex flex-wrap gap-1.5">
                    {([
                      ["morning", "Morning (9-1)"],
                      ["afternoon", "Afternoon (1-5)"],
                      ["evening", "Evening (5-9)"],
                      ["fullday", "Full Day (9-9)"],
                    ] as [string, string][]).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => applyPreset(key as any)}
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-cyan-300 hover:bg-cyan-50 hover:text-cyan-700 dark:hover:bg-cyan-950 dark:hover:text-cyan-300"
                      >
                        <Zap size={10} />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Range Generator */}
                <div className="rounded-lg border border-border/60 bg-muted/20 p-3 space-y-2.5">
                  <p className="text-xs font-medium">Custom range</p>
                  <div className="flex items-end gap-2">
                    <div className="flex-1 space-y-1">
                      <Label className="text-[10px] text-muted-foreground">From</Label>
                      <Input
                        type="time"
                        value={slotStart}
                        onChange={(e) => setSlotStart(e.target.value)}
                        className="h-9"
                      />
                    </div>
                    <div className="flex-1 space-y-1">
                      <Label className="text-[10px] text-muted-foreground">To</Label>
                      <Input
                        type="time"
                        value={slotEnd}
                        onChange={(e) => setSlotEnd(e.target.value)}
                        className="h-9"
                      />
                    </div>
                    <div className="w-24 space-y-1">
                      <Label className="text-[10px] text-muted-foreground">Every</Label>
                      <select
                        value={slotInterval}
                        onChange={(e) => setSlotInterval(Number(e.target.value))}
                        className="flex h-9 w-full rounded-md border border-input bg-background px-2 text-xs ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <option value={15}>15 min</option>
                        <option value={20}>20 min</option>
                        <option value={30}>30 min</option>
                        <option value={45}>45 min</option>
                        <option value={60}>60 min</option>
                      </select>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      className="h-9 gap-1 shrink-0 bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700"
                      onClick={handleGenerateSlots}
                    >
                      <Plus size={12} />
                      Generate
                    </Button>
                  </div>
                </div>

                {/* Generated Slots Display */}
                {watchedSlots.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground">
                        {watchedSlots.length} slot{watchedSlots.length !== 1 ? "s" : ""} selected
                      </p>
                      <button
                        type="button"
                        onClick={clearAllSlots}
                        className="inline-flex items-center gap-1 text-[10px] text-destructive hover:underline"
                      >
                        <Trash2 size={9} />
                        Clear all
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {watchedSlots.map((slot) => (
                        <span
                          key={slot}
                          className="inline-flex items-center gap-1 rounded-full bg-cyan-50 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300 px-2.5 py-1 text-xs font-medium"
                        >
                          <Clock size={10} />
                          {slot}
                          <button
                            type="button"
                            onClick={() => removeSlot(slot)}
                            className="ml-0.5 rounded-full hover:bg-cyan-200 dark:hover:bg-cyan-800 p-0.5 transition-colors"
                          >
                            <X size={10} />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {form.formState.errors.available_slots && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.available_slots.message}
                  </p>
                )}
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="gap-1.5 bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700"
              >
                {submitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Saving...
                  </>
                ) : editingDoctor ? (
                  "Update Doctor"
                ) : (
                  "Add Doctor"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
