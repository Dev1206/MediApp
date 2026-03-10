"use client";

import { useCallback, useEffect, useState, useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Building2,
  CheckCircle,
  XCircle,
  Search,
  MapPin,
  Phone,
  Mail,
  Calendar,
  FileText,
  Globe,
  Loader2,
} from "lucide-react";
import { Hospital, HospitalStatus } from "@/types/database";
import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const statusConfig: Record<
  HospitalStatus,
  { variant: "default" | "secondary" | "destructive"; dot: string }
> = {
  approved: { variant: "default", dot: "bg-emerald-400" },
  pending: { variant: "secondary", dot: "bg-amber-400" },
  rejected: { variant: "destructive", dot: "bg-red-400" },
};

function HospitalsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
      </div>
      <Skeleton className="h-10 w-full max-w-md" />
      <Skeleton className="h-10 w-96" />
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-52 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function AdminHospitalsPage() {
  const { supabase } = useAuth();
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionHospital, setActionHospital] = useState<Hospital | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(
    null
  );
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");

  const fetchHospitals = useCallback(async () => {
    const { data } = await supabase
      .from("hospitals")
      .select("*")
      .order("created_at", { ascending: false });
    setHospitals(data ?? []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetchHospitals();
  }, [fetchHospitals]);

  const openAction = (hospital: Hospital, type: "approve" | "reject") => {
    setActionHospital(hospital);
    setActionType(type);
    setNotes("");
  };

  const closeDialog = () => {
    setActionHospital(null);
    setActionType(null);
    setNotes("");
  };

  const handleSubmit = async () => {
    if (!actionHospital || !actionType) return;
    if (actionType === "reject" && !notes.trim()) {
      toast.error("Please provide a reason for rejection.");
      return;
    }

    setSubmitting(true);
    const updates: Record<string, unknown> = {
      status: actionType === "approve" ? "approved" : "rejected",
      admin_notes: notes.trim() || null,
    };
    if (actionType === "approve") {
      updates.approved_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from("hospitals")
      .update(updates)
      .eq("id", actionHospital.id);

    setSubmitting(false);

    if (error) {
      toast.error("Failed to update hospital status.");
      return;
    }

    toast.success(
      actionType === "approve"
        ? "Hospital approved successfully."
        : "Hospital rejected."
    );
    closeDialog();
    fetchHospitals();
  };

  const filterByStatus = (status: HospitalStatus) =>
    hospitals.filter((h) => h.status === status);

  const filteredBySearch = (list: Hospital[]) => {
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.city.toLowerCase().includes(q) ||
        h.email.toLowerCase().includes(q)
    );
  };

  const pendingHospitals = useMemo(
    () => filteredBySearch(filterByStatus("pending")),
    [hospitals, search]
  );
  const approvedHospitals = useMemo(
    () => filteredBySearch(filterByStatus("approved")),
    [hospitals, search]
  );
  const rejectedHospitals = useMemo(
    () => filteredBySearch(filterByStatus("rejected")),
    [hospitals, search]
  );

  const renderPendingCards = () => {
    if (loading) {
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-xl" />
          ))}
        </div>
      );
    }

    if (pendingHospitals.length === 0) {
      return (
        <EmptyState
          icon={<CheckCircle size={22} />}
          title={search ? "No matching hospitals" : "All caught up"}
          description={
            search
              ? "Try a different search term."
              : "No hospitals waiting for review."
          }
        />
      );
    }

    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {pendingHospitals.map((hospital) => (
          <Card
            key={hospital.id}
            className="group transition-all duration-200 hover:shadow-md"
          >
            <CardContent className="p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                  <Building2 size={22} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">{hospital.name}</h3>
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-0.5">
                    <MapPin size={12} />
                    {hospital.city}
                  </div>
                </div>
                <Badge variant="outline" className="gap-1.5 text-xs shrink-0">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  Pending
                </Badge>
              </div>

              <div className="space-y-1.5 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Mail size={13} />
                  <span className="truncate">{hospital.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone size={13} />
                  <span>{hospital.phone}</span>
                </div>
                {hospital.address && (
                  <div className="flex items-start gap-2">
                    <MapPin size={13} className="shrink-0 mt-0.5" />
                    <span className="line-clamp-1">{hospital.address}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Calendar size={13} />
                  <span>
                    Registered{" "}
                    {format(new Date(hospital.created_at), "MMM d, yyyy")}
                  </span>
                </div>
              </div>

              {hospital.description && (
                <p className="text-xs text-muted-foreground line-clamp-2 bg-muted/40 rounded-lg p-2">
                  {hospital.description}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <Button
                  size="sm"
                  className="flex-1 gap-1.5 bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700"
                  onClick={() => openAction(hospital, "approve")}
                >
                  <CheckCircle size={14} />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  className="flex-1 gap-1.5"
                  onClick={() => openAction(hospital, "reject")}
                >
                  <XCircle size={14} />
                  Reject
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  const renderTable = (list: Hospital[]) => {
    if (loading) {
      return (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      );
    }

    if (list.length === 0) {
      return (
        <EmptyState
          icon={<Building2 size={22} />}
          title={search ? "No matching hospitals" : "No hospitals found"}
          description={
            search
              ? "Try a different search term."
              : "There are no hospitals in this category."
          }
        />
      );
    }

    return (
      <>
        {/* Desktop table */}
        <div className="hidden md:block rounded-xl border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead>Hospital</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Registered</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((hospital) => {
                const config = statusConfig[hospital.status];
                return (
                  <TableRow key={hospital.id} className="hover:bg-muted/30">
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                          <Building2 size={14} />
                        </div>
                        <span className="font-medium text-sm">
                          {hospital.name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{hospital.city}</TableCell>
                    <TableCell>
                      <div className="text-sm">{hospital.email}</div>
                      <div className="text-xs text-muted-foreground">
                        {hospital.phone}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="gap-1.5 text-xs">
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            config.dot
                          )}
                        />
                        {hospital.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {format(new Date(hospital.created_at), "MMM d, yyyy")}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden space-y-3">
          {list.map((hospital) => {
            const config = statusConfig[hospital.status];
            return (
              <div
                key={hospital.id}
                className="rounded-xl border border-border/60 p-4 space-y-2"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                      <Building2 size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{hospital.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {hospital.city}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="gap-1.5 text-xs">
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        config.dot
                      )}
                    />
                    {hospital.status}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>{hospital.email}</p>
                  <p>{hospital.phone}</p>
                </div>
              </div>
            );
          })}
        </div>
      </>
    );
  };

  if (loading) return <HospitalsSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Hospitals"
        description="Review and manage hospital registrations"
      />

      <div className="relative max-w-md">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          placeholder="Search by name, city, or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-10 pl-9"
        />
      </div>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">
            Pending
            {filterByStatus("pending").length > 0 && (
              <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-100 px-1.5 text-xs font-medium text-amber-700 dark:bg-amber-900 dark:text-amber-300">
                {filterByStatus("pending").length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="approved">
            Approved
            <span className="ml-1.5 text-xs text-muted-foreground">
              ({filterByStatus("approved").length})
            </span>
          </TabsTrigger>
          <TabsTrigger value="rejected">
            Rejected
            <span className="ml-1.5 text-xs text-muted-foreground">
              ({filterByStatus("rejected").length})
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-4">
          {renderPendingCards()}
        </TabsContent>
        <TabsContent value="approved" className="mt-4">
          {renderTable(approvedHospitals)}
        </TabsContent>
        <TabsContent value="rejected" className="mt-4">
          {renderTable(rejectedHospitals)}
        </TabsContent>
      </Tabs>

      {/* Approve/Reject Dialog */}
      <Dialog
        open={!!actionHospital}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {actionType === "approve" ? "Approve" : "Reject"} Hospital
            </DialogTitle>
            <DialogDescription>
              {actionType === "approve"
                ? "Confirm approval and optionally add notes."
                : "Please provide a reason for rejection."}
            </DialogDescription>
          </DialogHeader>

          {actionHospital && (
            <div className="rounded-xl bg-muted/40 p-4 space-y-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-950 dark:text-cyan-400">
                  <Building2 size={18} />
                </div>
                <div>
                  <p className="font-semibold text-sm">
                    {actionHospital.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {actionHospital.city}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <Mail size={11} />
                  <span className="truncate">{actionHospital.email}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone size={11} />
                  {actionHospital.phone}
                </div>
                {actionHospital.address && (
                  <div className="flex items-center gap-1.5 col-span-2">
                    <MapPin size={11} className="shrink-0" />
                    <span className="truncate">{actionHospital.address}</span>
                  </div>
                )}
              </div>
              {actionHospital.description && (
                <p className="text-xs text-muted-foreground pt-1 border-t border-border/50">
                  {actionHospital.description}
                </p>
              )}
              {actionHospital.license_doc_url && (
                <a
                  href={actionHospital.license_doc_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-cyan-600 hover:underline"
                >
                  <FileText size={11} />
                  View License Document
                </a>
              )}
            </div>
          )}

          <Textarea
            placeholder={
              actionType === "approve"
                ? "Optional admin notes..."
                : "Reason for rejection (required)..."
            }
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
          />
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={closeDialog}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              variant={actionType === "reject" ? "destructive" : "default"}
              onClick={handleSubmit}
              disabled={submitting}
              className={cn(
                "gap-1.5",
                actionType === "approve" &&
                  "bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700"
              )}
            >
              {submitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Saving...
                </>
              ) : actionType === "approve" ? (
                <>
                  <CheckCircle size={14} />
                  Approve
                </>
              ) : (
                <>
                  <XCircle size={14} />
                  Reject
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
