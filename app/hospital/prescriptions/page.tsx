"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FileText,
  Plus,
  Trash2,
  Loader2,
  Pill,
  Stethoscope,
  User,
  Clock,
  CheckCircle2,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import type { MedicineItem } from "@/types/database";
import { downloadPrescriptionPDF } from "@/components/shared/prescription-pdf";

interface CompletedAppointment {
  id: string;
  date: string;
  time_slot: string;
  patient_id: string;
  doctor_id: string;
  patient_name: string;
  doctor_name: string;
  has_prescription: boolean;
}

interface PrescriptionRecord {
  id: string;
  diagnosis: string;
  medicines: MedicineItem[];
  instructions: string | null;
  issued_at: string;
  appointment_id: string;
  patient_name: string;
  doctor_name: string;
}

function PrescriptionsSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-8 w-48" />
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function HospitalPrescriptionsPage() {
  const { user, supabase } = useAuth();
  const [appointments, setAppointments] = useState<CompletedAppointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<PrescriptionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] =
    useState<CompletedAppointment | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [diagnosis, setDiagnosis] = useState("");
  const [instructions, setInstructions] = useState("");
  const [medicines, setMedicines] = useState<MedicineItem[]>([
    { name: "", dosage: "", frequency: "", duration: "", instructions: "" },
  ]);
  const [hospital, setHospital] = useState<{
    id: string;
    name: string;
    address?: string;
  } | null>(null);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const { data: hosp } = await supabase
      .from("hospitals")
      .select("id, name, address")
      .eq("user_id", user.id)
      .single();

    if (hosp) setHospital(hosp);

    if (!hosp) {
      setLoading(false);
      return;
    }

    const { data: appts } = await supabase
      .from("appointments")
      .select("id, date, time_slot, patient_id, doctor_id, doctor:doctors(name)")
      .eq("hospital_id", hosp.id)
      .eq("status", "completed")
      .order("date", { ascending: false })
      .limit(50);

    const apptList = appts || [];
    const patientIds = [...new Set(apptList.map((a: any) => a.patient_id))];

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

    const { data: existingRx } = await supabase
      .from("prescriptions")
      .select("appointment_id")
      .eq(
        "doctor_id",
        apptList.map((a: { doctor_id: string }) => a.doctor_id)[0] || ""
      );

    const existingSet = new Set(
      (existingRx || []).map(
        (r: { appointment_id: string }) => r.appointment_id
      )
    );

    const mapped: CompletedAppointment[] = apptList.map((a: any) => ({
      id: a.id,
      date: a.date,
      time_slot: a.time_slot,
      patient_id: a.patient_id,
      doctor_id: a.doctor_id,
      patient_name: patientMap[a.patient_id] || "Patient",
      doctor_name: Array.isArray(a.doctor)
        ? a.doctor[0]?.name
        : a.doctor?.name ?? "Doctor",
      has_prescription: existingSet.has(a.id),
    }));

    setAppointments(mapped);

    const { data: rxData } = await supabase
      .from("prescriptions")
      .select(
        "id, diagnosis, medicines, instructions, issued_at, appointment_id, patient_id, doctor:doctors(name)"
      )
      .in(
        "doctor_id",
        mapped.map((m) => m.doctor_id)
      )
      .order("issued_at", { ascending: false });

    const rxMapped: PrescriptionRecord[] = (rxData || []).map((r: any) => ({
      id: r.id,
      diagnosis: r.diagnosis,
      medicines: r.medicines as MedicineItem[],
      instructions: r.instructions,
      issued_at: r.issued_at,
      appointment_id: r.appointment_id,
      patient_name: patientMap[r.patient_id] || "Patient",
      doctor_name: Array.isArray(r.doctor)
        ? r.doctor[0]?.name
        : r.doctor?.name ?? "Doctor",
    }));

    setPrescriptions(rxMapped);
    setLoading(false);
  }, [user, supabase]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const addMedicine = () => {
    setMedicines([
      ...medicines,
      { name: "", dosage: "", frequency: "", duration: "", instructions: "" },
    ]);
  };

  const removeMedicine = (index: number) => {
    setMedicines(medicines.filter((_, i) => i !== index));
  };

  const updateMedicine = (
    index: number,
    field: keyof MedicineItem,
    value: string
  ) => {
    const updated = [...medicines];
    updated[index] = { ...updated[index], [field]: value };
    setMedicines(updated);
  };

  const openCreateDialog = (appt: CompletedAppointment) => {
    setSelectedAppointment(appt);
    setDiagnosis("");
    setInstructions("");
    setMedicines([
      { name: "", dosage: "", frequency: "", duration: "", instructions: "" },
    ]);
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!selectedAppointment) return;
    if (!diagnosis.trim()) {
      toast.error("Diagnosis is required");
      return;
    }
    const validMeds = medicines.filter((m) => m.name.trim());
    if (validMeds.length === 0) {
      toast.error("Add at least one medicine");
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from("prescriptions").insert({
      appointment_id: selectedAppointment.id,
      doctor_id: selectedAppointment.doctor_id,
      patient_id: selectedAppointment.patient_id,
      diagnosis,
      medicines: validMeds,
      instructions: instructions || null,
    });

    if (error) {
      toast.error("Failed to create prescription");
    } else {
      toast.success("Prescription created");
      setDialogOpen(false);
      fetchData();
    }
    setSubmitting(false);
  };

  if (loading) return <PrescriptionsSkeleton />;

  const needsPrescription = appointments.filter((a) => !a.has_prescription);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Prescriptions"
        description="Create and manage prescriptions for completed appointments"
      />

      {/* Needs Prescription */}
      <div>
        <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-amber-600 text-xs font-bold dark:bg-amber-950 dark:text-amber-400">
            {needsPrescription.length}
          </span>
          Awaiting Prescription
        </h2>
        {needsPrescription.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 size={22} />}
            title="All caught up"
            description="All completed appointments have prescriptions."
            className="py-8"
          />
        ) : (
          <div className="grid gap-3">
            {needsPrescription.map((appt) => (
              <Card
                key={appt.id}
                className="transition-all duration-200 hover:shadow-md"
              >
                <CardContent className="flex items-center justify-between p-4 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                      <User size={18} />
                    </div>
                    <div>
                      <p className="font-medium text-sm">
                        {appt.patient_name}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                        <span>Dr. {appt.doctor_name}</span>
                        <span>&middot;</span>
                        <span className="flex items-center gap-1">
                          <Clock size={10} />
                          {format(new Date(appt.date), "MMM d")} at{" "}
                          {appt.time_slot}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    className="gap-1.5 shrink-0 bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700"
                    onClick={() => openCreateDialog(appt)}
                  >
                    <Plus size={14} />
                    Create
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Recent Prescriptions */}
      <div>
        <h2 className="text-base font-semibold mb-4">
          Recent Prescriptions
        </h2>
        {prescriptions.length === 0 ? (
          <EmptyState
            icon={<FileText size={22} />}
            title="No prescriptions yet"
            description="Create prescriptions for completed appointments."
            className="py-8"
          />
        ) : (
          <div className="grid gap-4">
            {prescriptions.map((rx) => (
              <Card key={rx.id} className="overflow-hidden">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-400">
                        <Stethoscope size={18} />
                      </div>
                      <div>
                        <p className="font-semibold text-sm">
                          {rx.patient_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Dr. {rx.doctor_name} &middot;{" "}
                          {format(new Date(rx.issued_at), "MMM d, yyyy")}
                        </p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="gap-1 text-xs">
                      <Pill size={10} />
                      {rx.medicines.length}
                    </Badge>
                  </div>

                  <div className="rounded-lg bg-muted/40 p-3 mb-3">
                    <p className="text-sm">
                      <span className="font-medium">Diagnosis:</span>{" "}
                      {rx.diagnosis}
                    </p>
                    {rx.instructions && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {rx.instructions}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    {rx.medicines.map((med, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2.5 rounded-lg border border-border/50 px-3 py-2"
                      >
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-cyan-50 text-cyan-600 dark:bg-cyan-950 dark:text-cyan-400">
                          <Pill size={12} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">{med.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {med.dosage} &middot; {med.frequency} &middot;{" "}
                            {med.duration}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex justify-end">
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1.5"
                      onClick={() => {
                        downloadPrescriptionPDF({
                          hospitalName: hospital?.name || "Hospital",
                          hospitalAddress: hospital?.address || "",
                          doctorName: rx.doctor_name,
                          patientName: rx.patient_name,
                          date: format(new Date(rx.issued_at), "dd MMM yyyy"),
                          diagnosis: rx.diagnosis,
                          medicines: rx.medicines,
                          instructions: rx.instructions,
                        });
                      }}
                    >
                      <Download size={14} />
                      Download PDF
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Create Prescription Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Prescription</DialogTitle>
          </DialogHeader>

          {selectedAppointment && (
            <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-50 text-cyan-600 dark:bg-cyan-950 dark:text-cyan-400">
                <User size={16} />
              </div>
              <div>
                <p className="text-sm font-medium">
                  {selectedAppointment.patient_name}
                </p>
                <p className="text-xs text-muted-foreground">
                  Dr. {selectedAppointment.doctor_name} &middot;{" "}
                  {format(new Date(selectedAppointment.date), "MMM d, yyyy")}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-5 mt-2">
            <div className="space-y-2">
              <Label>Diagnosis *</Label>
              <Input
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="e.g. Upper respiratory tract infection"
                className="h-10"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <Label>Medicines *</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1 text-xs"
                  onClick={addMedicine}
                >
                  <Plus size={12} />
                  Add Medicine
                </Button>
              </div>
              <div className="space-y-3">
                {medicines.map((med, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-border/60 p-4 relative space-y-3 bg-muted/10"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground">
                        Medicine {index + 1}
                      </span>
                      {medicines.length > 1 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => removeMedicine(index)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Name</Label>
                        <Input
                          value={med.name}
                          onChange={(e) =>
                            updateMedicine(index, "name", e.target.value)
                          }
                          placeholder="e.g. Amoxicillin"
                          className="h-9"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Dosage</Label>
                        <Input
                          value={med.dosage}
                          onChange={(e) =>
                            updateMedicine(index, "dosage", e.target.value)
                          }
                          placeholder="e.g. 500mg"
                          className="h-9"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Frequency</Label>
                        <Select
                          value={med.frequency}
                          onValueChange={(v) =>
                            updateMedicine(index, "frequency", v ?? "")
                          }
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Once daily">
                              Once daily
                            </SelectItem>
                            <SelectItem value="Twice daily">
                              Twice daily
                            </SelectItem>
                            <SelectItem value="Three times daily">
                              Three times daily
                            </SelectItem>
                            <SelectItem value="Four times daily">
                              Four times daily
                            </SelectItem>
                            <SelectItem value="As needed">As needed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Duration</Label>
                        <Input
                          value={med.duration}
                          onChange={(e) =>
                            updateMedicine(index, "duration", e.target.value)
                          }
                          placeholder="e.g. 7 days"
                          className="h-9"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Special Instructions</Label>
                      <Input
                        value={med.instructions}
                        onChange={(e) =>
                          updateMedicine(
                            index,
                            "instructions",
                            e.target.value
                          )
                        }
                        placeholder="e.g. Take after meals"
                        className="h-9"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>General Instructions (optional)</Label>
              <Textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Additional instructions for the patient..."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={submitting}
              className="gap-1.5 bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700"
            >
              {submitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Prescription"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
