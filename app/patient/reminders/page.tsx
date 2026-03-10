"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/hooks/use-auth";
import { MedicineReminder } from "@/types/database";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { format } from "date-fns";
import { Plus, Bell, Trash2, Clock, Pill, CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";

const FREQUENCY_OPTIONS = [
  { value: "Once daily", count: 1 },
  { value: "Twice daily", count: 2 },
  { value: "Three times daily", count: 3 },
] as const;

const DEFAULT_TIMES = ["09:00", "14:00", "20:00"];

const TIME_COLORS = [
  "bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300",
  "bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-300",
  "bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-300",
];

function RemindersSkeleton() {
  return (
    <div className="space-y-6">
      <PageHeader title="Medicine Reminders" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-44 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function RemindersPage() {
  const { user, supabase, loading } = useAuth();
  const [reminders, setReminders] = useState<MedicineReminder[]>([]);
  const [fetching, setFetching] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [medicineName, setMedicineName] = useState("");
  const [dosage, setDosage] = useState("");
  const [frequency, setFrequency] = useState("Once daily");
  const [reminderTimes, setReminderTimes] = useState<string[]>(["09:00"]);
  const [startDate, setStartDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState("");

  const fetchReminders = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("medicine_reminders")
      .select("*")
      .eq("patient_id", user.id)
      .order("created_at", { ascending: false });
    if (data) setReminders(data);
    setFetching(false);
  }, [user, supabase]);

  useEffect(() => {
    fetchReminders();
  }, [fetchReminders]);

  const timeCount =
    FREQUENCY_OPTIONS.find((f) => f.value === frequency)?.count ?? 1;

  const handleFrequencyChange = (val: string | null) => {
    if (!val) return;
    setFrequency(val);
    const count =
      FREQUENCY_OPTIONS.find((f) => f.value === val)?.count ?? 1;
    setReminderTimes(DEFAULT_TIMES.slice(0, count));
  };

  const resetForm = () => {
    setMedicineName("");
    setDosage("");
    setFrequency("Once daily");
    setReminderTimes(["09:00"]);
    setStartDate(format(new Date(), "yyyy-MM-dd"));
    setEndDate("");
  };

  const handleAddReminder = async () => {
    if (!user || !medicineName || !dosage || !startDate || !endDate) {
      toast.error("Please fill all required fields");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("medicine_reminders").insert({
      patient_id: user.id,
      medicine_name: medicineName,
      dosage,
      frequency,
      reminder_times: reminderTimes,
      start_date: startDate,
      end_date: endDate,
      active: true,
    });
    if (error) {
      toast.error("Failed to add reminder");
    } else {
      toast.success("Reminder added");
      setDialogOpen(false);
      resetForm();
      fetchReminders();
    }
    setSaving(false);
  };

  const handleToggleActive = async (id: string, active: boolean) => {
    const { error } = await supabase
      .from("medicine_reminders")
      .update({ active })
      .eq("id", id);
    if (error) {
      toast.error("Failed to update reminder");
    } else {
      setReminders((prev) =>
        prev.map((r) => (r.id === id ? { ...r, active } : r))
      );
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from("medicine_reminders")
      .delete()
      .eq("id", id);
    if (error) {
      toast.error("Failed to delete reminder");
    } else {
      toast.success("Reminder deleted");
      setReminders((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const reminderToDelete = reminders.find((r) => r.id === deleteId);

  if (loading || fetching) return <RemindersSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medicine Reminders"
        description="Manage your medicine reminders"
      >
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger render={<Button className="gap-1.5 bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700" />}>
            <Plus className="size-4" />
            Add Reminder
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Reminder</DialogTitle>
              <DialogDescription>
                Set up a new medicine reminder.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-2">
              <div className="grid gap-2">
                <Label htmlFor="med-name">Medicine Name</Label>
                <Input
                  id="med-name"
                  value={medicineName}
                  onChange={(e) => setMedicineName(e.target.value)}
                  placeholder="e.g. Paracetamol"
                  className="h-10"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="med-dosage">Dosage</Label>
                <Input
                  id="med-dosage"
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                  placeholder="e.g. 500mg"
                  className="h-10"
                />
              </div>
              <div className="grid gap-2">
                <Label>Frequency</Label>
                <Select
                  value={frequency}
                  onValueChange={handleFrequencyChange}
                >
                  <SelectTrigger className="w-full h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FREQUENCY_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.value}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Reminder Times</Label>
                <div className="flex gap-2">
                  {Array.from({ length: timeCount }).map((_, i) => (
                    <Input
                      key={i}
                      type="time"
                      value={reminderTimes[i] ?? ""}
                      onChange={(e) => {
                        const updated = [...reminderTimes];
                        updated[i] = e.target.value;
                        setReminderTimes(updated);
                      }}
                      className="h-10"
                    />
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="start-date">Start Date</Label>
                  <Input
                    id="start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-10"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="end-date">End Date</Label>
                  <Input
                    id="end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-10"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={handleAddReminder}
                disabled={saving}
                className="bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700"
              >
                {saving ? "Adding..." : "Add Reminder"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </PageHeader>

      {reminders.length === 0 ? (
        <EmptyState
          icon={<Bell className="size-6" />}
          title="No reminders"
          description="Add medicine reminders to stay on track with your medications."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reminders.map((reminder) => (
            <Card
              key={reminder.id}
              className={cn(
                "transition-all duration-200 hover:shadow-md",
                !reminder.active && "opacity-60"
              )}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-400">
                      <Pill size={18} />
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <CardTitle className="truncate text-base">
                        {reminder.medicine_name}
                      </CardTitle>
                      <CardDescription>
                        {reminder.dosage} &middot; {reminder.frequency}
                      </CardDescription>
                    </div>
                  </div>
                  <Switch
                    checked={reminder.active}
                    onCheckedChange={(checked) =>
                      handleToggleActive(reminder.id, checked)
                    }
                  />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {reminder.reminder_times.map((t, i) => (
                      <span
                        key={t}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
                          TIME_COLORS[i % TIME_COLORS.length]
                        )}
                      >
                        <Clock size={11} />
                        {t}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarDays size={12} />
                    {format(new Date(reminder.start_date), "MMM d, yyyy")} –{" "}
                    {format(new Date(reminder.end_date), "MMM d, yyyy")}
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-1.5"
                    onClick={() => setDeleteId(reminder.id)}
                  >
                    <Trash2 size={14} />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AlertDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Reminder</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the reminder for{" "}
              {reminderToDelete?.medicine_name}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleteId) handleDelete(deleteId);
                setDeleteId(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
