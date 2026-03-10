"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Building2,
  Users,
  Calendar,
  Stethoscope,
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

function renderPieLabel({
  name,
  percent,
}: {
  name?: string;
  percent?: number;
}) {
  return `${name ?? ""} ${((percent ?? 0) * 100).toFixed(0)}%`;
}

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b",
  confirmed: "#3b82f6",
  completed: "#10b981",
  cancelled: "#ef4444",
};

const CHART_COLORS = ["#0891b2", "#0d9488", "#6366f1", "#8b5cf6", "#f59e0b"];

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
        <p
          key={i}
          className="text-xs"
          style={{ color: entry.color || entry.fill }}
        >
          {entry.name ?? "Count"}: {entry.value}
        </p>
      ))}
    </div>
  );
};

export default function AdminAnalyticsPage() {
  const { supabase } = useAuth();
  const [loading, setLoading] = useState(true);
  const [hospitalCount, setHospitalCount] = useState(0);
  const [patientCount, setPatientCount] = useState(0);
  const [appointmentCount, setAppointmentCount] = useState(0);
  const [doctorCount, setDoctorCount] = useState(0);
  const [dailyAppointments, setDailyAppointments] = useState<
    { date: string; count: number }[]
  >([]);
  const [statusDistribution, setStatusDistribution] = useState<
    { name: string; value: number }[]
  >([]);
  const [topSpecializations, setTopSpecializations] = useState<
    { specialization: string; count: number }[]
  >([]);

  useEffect(() => {
    async function fetchAnalytics() {
      const [
        { count: hospitals },
        { count: patients },
        { count: appointments },
        { count: doctors },
        { data: allAppointments },
        { data: allDoctorAppointments },
      ] = await Promise.all([
        supabase
          .from("hospitals")
          .select("*", { count: "exact", head: true })
          .eq("status", "approved"),
        supabase
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .eq("role", "patient"),
        supabase
          .from("appointments")
          .select("*", { count: "exact", head: true }),
        supabase
          .from("doctors")
          .select("*", { count: "exact", head: true }),
        supabase.from("appointments").select("date, status"),
        supabase
          .from("appointments")
          .select("doctor_id, doctor:doctors(specialization)"),
      ]);

      setHospitalCount(hospitals ?? 0);
      setPatientCount(patients ?? 0);
      setAppointmentCount(appointments ?? 0);
      setDoctorCount(doctors ?? 0);

      const today = new Date();
      const last7Days: { date: string; count: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split("T")[0];
        const count = (allAppointments ?? []).filter(
          (a) => a.date === dateStr
        ).length;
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

      const statusMap: Record<string, number> = {};
      (allAppointments ?? []).forEach((a) => {
        statusMap[a.status] = (statusMap[a.status] || 0) + 1;
      });
      setStatusDistribution(
        Object.entries(statusMap).map(([name, value]) => ({ name, value }))
      );

      const specMap: Record<string, number> = {};
      (allDoctorAppointments ?? []).forEach(
        (a: Record<string, unknown>) => {
          const doc = a.doctor as { specialization: string } | null;
          const spec = doc?.specialization;
          if (spec) {
            specMap[spec] = (specMap[spec] || 0) + 1;
          }
        }
      );
      const sorted = Object.entries(specMap)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([specialization, count]) => ({ specialization, count }));
      setTopSpecializations(sorted);

      setLoading(false);
    }

    fetchAnalytics();
  }, [supabase]);

  if (loading) return <AnalyticsSkeleton />;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Analytics"
        description="Platform-wide statistics and trends"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Hospitals"
          value={hospitalCount}
          icon={<Building2 size={22} />}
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
          title="Doctors"
          value={doctorCount}
          icon={<Stethoscope size={22} />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Appointments Bar Chart */}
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
                  fill="url(#barGradient)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                />
                <defs>
                  <linearGradient
                    id="barGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#0891b2" stopOpacity={1} />
                    <stop
                      offset="100%"
                      stopColor="#0d9488"
                      stopOpacity={0.8}
                    />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Status Distribution Pie Chart */}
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

        {/* Top Specializations */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">
              Top Specializations by Appointments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {topSpecializations.length === 0 ? (
              <div className="flex items-center justify-center h-[280px] text-sm text-muted-foreground">
                No specialization data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={topSpecializations}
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
                    dataKey="specialization"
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
                    {topSpecializations.map((_, i) => (
                      <Cell
                        key={i}
                        fill={CHART_COLORS[i % CHART_COLORS.length]}
                      />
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
