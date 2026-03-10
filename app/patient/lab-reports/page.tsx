"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { LabReport } from "@/types/database";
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
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Plus,
  FileText,
  Download,
  FlaskConical,
  Upload,
  Image as ImageIcon,
  File,
  X,
  Loader2,
  Eye,
  CalendarDays,
} from "lucide-react";
import { cn } from "@/lib/utils";

const REPORT_TYPES = [
  "Blood Test",
  "X-Ray",
  "MRI",
  "CT Scan",
  "Ultrasound",
  "ECG",
  "Other",
];

const TYPE_COLORS: Record<string, string> = {
  "Blood Test": "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
  "X-Ray": "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  MRI: "bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
  "CT Scan":
    "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  Ultrasound:
    "bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300",
  ECG: "bg-pink-50 text-pink-700 dark:bg-pink-950 dark:text-pink-300",
  Other: "bg-muted text-muted-foreground",
};

function getFileIcon(url: string) {
  const lower = url.toLowerCase();
  if (
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".png") ||
    lower.endsWith(".webp")
  ) {
    return <ImageIcon size={20} />;
  }
  return <FileText size={20} />;
}

function LabReportsSkeleton() {
  return (
    <div className="space-y-6">
      <PageHeader title="Lab Reports" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-44 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function LabReportsPage() {
  const { user, supabase, loading } = useAuth();
  const [reports, setReports] = useState<LabReport[]>([]);
  const [fetching, setFetching] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const [reportName, setReportName] = useState("");
  const [reportType, setReportType] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchReports = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("lab_reports")
      .select("*")
      .eq("patient_id", user.id)
      .order("uploaded_at", { ascending: false });
    if (data) setReports(data);
    setFetching(false);
  }, [user, supabase]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const resetForm = () => {
    setReportName("");
    setReportType("");
    setNotes("");
    setFile(null);
  };

  const handleFileSelect = (selectedFile: File | null) => {
    if (!selectedFile) return;
    setFile(selectedFile);
    if (!reportName) {
      setReportName(selectedFile.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) handleFileSelect(droppedFile);
  };

  const handleUpload = async () => {
    if (!user || !reportName || !reportType || !file) {
      toast.error("Please fill all required fields and select a file");
      return;
    }

    setUploading(true);
    const filePath = `${user.id}/${Date.now()}-${file.name}`;
    const { error: uploadError } = await supabase.storage
      .from("lab-reports")
      .upload(filePath, file);

    if (uploadError) {
      toast.error("Failed to upload file");
      setUploading(false);
      return;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("lab-reports").getPublicUrl(filePath);

    const { error } = await supabase.from("lab_reports").insert({
      patient_id: user.id,
      uploaded_by: user.id,
      file_url: publicUrl,
      report_name: reportName,
      report_type: reportType,
      notes: notes || null,
      uploaded_at: new Date().toISOString(),
    });

    if (error) {
      toast.error("Failed to save report");
    } else {
      toast.success("Report uploaded successfully");
      setDialogOpen(false);
      resetForm();
      fetchReports();
    }
    setUploading(false);
  };

  if (loading || fetching) return <LabReportsSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lab Reports"
        description="View and manage your lab reports"
      >
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger render={<Button className="gap-1.5 bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700" />}>
            <Plus className="size-4" />
            Upload Report
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Upload Report</DialogTitle>
              <DialogDescription>
                Upload a new lab report or medical document.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-2">
              {/* Drag-and-drop zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 cursor-pointer transition-colors",
                  dragOver
                    ? "border-cyan-400 bg-cyan-50/50 dark:bg-cyan-950/20"
                    : file
                      ? "border-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/20"
                      : "border-border hover:border-cyan-300 hover:bg-muted/30"
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(e) =>
                    handleFileSelect(e.target.files?.[0] ?? null)
                  }
                />
                {file ? (
                  <div className="flex items-center gap-3 w-full">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cyan-50 text-cyan-600 dark:bg-cyan-950 dark:text-cyan-400">
                      <File size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">
                        {file.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {(file.size / 1024).toFixed(0)} KB
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                      }}
                    >
                      <X size={14} />
                    </Button>
                  </div>
                ) : (
                  <>
                    <Upload
                      size={24}
                      className="text-muted-foreground"
                    />
                    <div className="text-center">
                      <p className="text-sm font-medium">
                        Drop your file here or{" "}
                        <span className="text-cyan-600">browse</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        PDF, JPG, PNG, WebP
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="report-name">Report Name</Label>
                <Input
                  id="report-name"
                  value={reportName}
                  onChange={(e) => setReportName(e.target.value)}
                  placeholder="e.g. Complete Blood Count"
                  className="h-10"
                />
              </div>
              <div className="grid gap-2">
                <Label>Report Type</Label>
                <Select
                  value={reportType}
                  onValueChange={(v) => setReportType(v ?? "")}
                >
                  <SelectTrigger className="w-full h-10">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {REPORT_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="report-notes">Notes (optional)</Label>
                <Textarea
                  id="report-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any additional notes about this report"
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={handleUpload}
                disabled={uploading}
                className="gap-1.5 bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700"
              >
                {uploading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload size={14} />
                    Upload
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </PageHeader>

      {reports.length === 0 ? (
        <EmptyState
          icon={<FlaskConical className="size-6" />}
          title="No lab reports"
          description="Upload your lab reports and medical documents here."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reports.map((report) => (
            <Card
              key={report.id}
              className="group transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                    {getFileIcon(report.file_url)}
                  </div>
                  <div className="space-y-1 min-w-0 flex-1">
                    <CardTitle className="truncate text-base">
                      {report.report_name}
                    </CardTitle>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CalendarDays size={11} />
                      {format(new Date(report.uploaded_at), "MMM d, yyyy")}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <Badge
                    className={cn(
                      "text-xs",
                      TYPE_COLORS[report.report_type] || TYPE_COLORS.Other
                    )}
                  >
                    {report.report_type}
                  </Badge>
                  {report.notes && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {report.notes}
                    </p>
                  )}
                  <div className="flex gap-2 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => window.open(report.file_url, "_blank")}
                    >
                      <Eye size={14} />
                      View
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => window.open(report.file_url, "_blank")}
                    >
                      <Download size={14} />
                      Download
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
