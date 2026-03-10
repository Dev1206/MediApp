"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Stethoscope,
  Users,
  Calendar,
  CheckCircle,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b",
  confirmed: "#3b82f6",
  completed: "#10b981",
  cancelled: "#ef4444",
};

const CHART_COLORS = ["#0891b2", "#0d9488", "#6366f1", "#8b5cf6", "#f59e0b"];

function renderPieLabel({
  name,
  percent,
}: {
  name?: string;
  percent?: number;
}) {
  return `${name ?? ""} ${((percent ?? 0) * 100).toFixed(0)}%`;
}

function AnalyticsSkeleton() {
  return (
    <div className="space-y-8">
      <div>
        <Skeleton className="h-8 w-40 mb-2" />
        <Skeleton className="h-5 w-64" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-80 rounded-xl lg:col-span-2" />
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-card p-3 shadow-lg">
      <p className="text-xs font-medium text-foreground mb-1">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} className="text-xs" style={{ color: entry.color || entry.fill }}>
          {entry.name ?? "Count"}: {entry.value}
        </p>
      ))}
    </div>
  );
};

export default function HospitalAnalyticsPage() {
  const { user, supabase } = useAuth();
  const [loading, setLoading] = useState(true);
  const [doctorCount, setDoctorCount] = useState(0);
  const [patientCount, setPatientCount] = useState(0);
  const [appointmentCount, setAppointmentCount] = useState(0);
  const [completedRate, setCompletedRate] = useState(0);
  const [dailyAppointments, setDailyAppointments] = useState<
    { date: string; count: number }[]
  >([]);
  const [statusDistribution, setStatusDistribution] = useState<
    { name: string; value: number }[]
  >([]);
  const [topDoctors, setTopDoctors] = useState<
    { name: string; count: number }[]
  >([]);

  useEffect(() => {
    if (!user) return;

    async function fetchAnalytics() {
      const { data: hosp } = await supabase
        .from("hospitals")
        .select("id")
        .eq("user_id", user!.id)
        .single();

      if (!hosp) {
        setLoading(false);
        return;
      }

      const hospitalId = hosp.id;

      const [
        { count: doctors },
        { data: allAppointments },
        { data: doctorList },
      ] = await Promise.all([
        supabase
          .from("doctors")
          .select("*", { count: "exact", head: true })
          .eq("hospital_id", hospitalId),
        supabase
          .from("appointments")
          .select("date, status, doctor_id")
          .eq("hospital_id", hospitalId),
        supabase
          .from("doctors")
          .select("id, name")
          .eq("hospital_id", hospitalId),
      ]);

      const appts = allAppointments || [];
      const docMap = new Map((doctorList || []).map((d) => [d.id, d.name]));

      setDoctorCount(doctors ?? 0);
      setAppointmentCount(appts.length);

      const patientIds = new Set(appts.map((a: any) => a.patient_id).filter(Boolean));
      setPatientCount(patientIds.size || 0);

      const completed = appts.filter((a) => a.status === "completed").length;
      setCompletedRate(appts.length > 0 ? Math.round((completed / appts.length) * 100) : 0);

      // Last 7 days
      const today = new Date();
      const last7Days: { date: string; count: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split("T")[0];
        const count = appts.filter((a) => a.date === dateStr).length;
        last7Days.push({
          date: d.toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
          }),
          count,
        });
      }
      setDailyAppointments(last7Days);

      // Status distribution
      const statusMap: Record<string, number> = {};
      appts.forEach((a) => {
        statusMap[a.status] = (statusMap[a.status] || 0) + 1;
      });
      setStatusDistribution(
        Object.entries(statusMap).map(([name, value]) => ({ name, value }))
      );

      // Top doctors by appointment count
      const docCountMap: Record<string, number> = {};
      appts.forEach((a) => {
        if (a.doctor_id) {
          docCountMap[a.doctor_id] = (docCountMap[a.doctor_id] || 0) + 1;
        }
      });
      const topDocs = Object.entries(docCountMap)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([docId, count]) => ({
          name: docMap.get(docId) || "Unknown",
          count,
        }));
      setTopDoctors(topDocs);

      setLoading(false);
    }

    fetchAnalytics();
  }, [user, supabase]);

  if (loading) return <AnalyticsSkeleton />;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Analytics"
        description="Hospital performance and trends"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Doctors"
          value={doctorCount}
          icon={<Stethoscope size={22} />}
        />
        <StatCard
          title="Patients"
          value={patientCount}
          icon={<Users size={22} />}
        />
        <StatCard
          title="Appointments"
          value={appointmentCount}
          icon={<Calendar size={22} />}
        />
        <StatCard
          title="Completion Rate"
          value={`${completedRate}%`}
          icon={<CheckCircle size={22} />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Appointments */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">
              Appointments (Last 7 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={dailyAppointments}
                margin={{ top: 5, right: 10, left: -10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  className="stroke-border/50"
                />
                <XAxis
                  dataKey="date"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                  tick={{ fill: "hsl(var(--muted-foreground))" }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="count"
                  name="Appointments"
                  fill="url(#hospBarGradient)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                />
                <defs>
                  <linearGradient id="hospBarGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0891b2" stopOpacity={1} />
                    <stop offset="100%" stopColor="#0d9488" stopOpacity={0.8} />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Status Distribution */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">
              Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statusDistribution.length === 0 ? (
              <div className="flex items-center justify-center h-[300px] text-sm text-muted-foreground">
                No appointment data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    cx="50%"
                    cy="45%"
                    innerRadius={65}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="value"
                    nameKey="name"
                    label={renderPieLabel}
                    labelLine={false}
                  >
                    {statusDistribution.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={STATUS_COLORS[entry.name] ?? "#94a3b8"}
                        strokeWidth={0}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    iconSize={8}
                    formatter={(value: string) => (
                      <span className="text-xs text-muted-foreground capitalize">
                        {value}
                      </span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Top Doctors */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">
              Top Doctors by Appointments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {topDoctors.length === 0 ? (
              <div className="flex items-center justify-center h-[280px] text-sm text-muted-foreground">
                No appointment data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={topDoctors}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    className="stroke-border/50"
                  />
                  <XAxis
                    type="number"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    width={140}
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar
                    dataKey="count"
                    name="Appointments"
                    radius={[0, 6, 6, 0]}
                    maxBarSize={36}
                  >
                    {topDoctors.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
