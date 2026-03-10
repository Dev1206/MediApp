"use client";

import { useAuth } from "@/hooks/use-auth";
import { SidebarNav } from "@/components/shared/sidebar-nav";
import { Hospital } from "@/types/database";
import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock, XCircle, Mail, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";

function LayoutSkeleton() {
  return (
    <div className="flex h-screen">
      <div className="hidden md:flex w-64 flex-col border-r bg-card p-4 gap-4">
        <Skeleton className="h-8 w-32" />
        <div className="space-y-2 mt-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      </div>
      <div className="flex-1 p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-5 w-72" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HospitalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile, loading, signOut, supabase } = useAuth();
  const [hospital, setHospital] = useState<Hospital | null>(null);
  const [hospitalLoading, setHospitalLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchHospital = async () => {
      const { data } = await supabase
        .from("hospitals")
        .select("*")
        .eq("user_id", user.id)
        .single();
      setHospital(data);
      setHospitalLoading(false);
    };

    fetchHospital();
  }, [user, supabase]);

  if (loading || hospitalLoading) {
    return <LayoutSkeleton />;
  }

  if (!hospital || hospital.status === "pending") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="max-w-md w-full shadow-lg">
            <CardContent className="flex flex-col items-center text-center p-8">
              <motion.div
                animate={{
                  rotate: [0, 10, -10, 10, 0],
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="flex h-20 w-20 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 dark:bg-amber-950 dark:text-amber-400 mb-6"
              >
                <Clock className="h-10 w-10" />
              </motion.div>
              <h2 className="text-2xl font-bold">Pending Approval</h2>
              <p className="text-muted-foreground mt-3 leading-relaxed">
                Your hospital registration is currently under review. You will
                be notified once an administrator approves your account.
              </p>
              <div className="mt-6 flex flex-col gap-3 w-full">
                <div className="rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
                  <p className="font-medium text-foreground mb-1">What happens next?</p>
                  <ul className="space-y-1 text-left">
                    <li>1. Admin reviews your registration</li>
                    <li>2. You receive approval notification</li>
                    <li>3. Start managing your hospital</li>
                  </ul>
                </div>
                <Button
                  variant="outline"
                  onClick={() => window.location.reload()}
                  className="gap-2"
                >
                  <RefreshCw size={14} />
                  Check Status
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  if (hospital.status === "rejected") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="max-w-md w-full shadow-lg">
            <CardContent className="flex flex-col items-center text-center p-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
                className="flex h-20 w-20 items-center justify-center rounded-2xl bg-red-50 text-red-500 dark:bg-red-950 dark:text-red-400 mb-6"
              >
                <XCircle className="h-10 w-10" />
              </motion.div>
              <h2 className="text-2xl font-bold">Registration Rejected</h2>
              <p className="text-muted-foreground mt-3 leading-relaxed">
                Unfortunately, your hospital registration has been rejected.
              </p>
              {hospital.admin_notes && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50/50 p-4 text-sm text-left w-full dark:border-red-900 dark:bg-red-950/20">
                  <p className="font-medium text-red-700 dark:text-red-400 mb-1">
                    Admin Notes:
                  </p>
                  <p className="text-red-600/80 dark:text-red-300/80">
                    {hospital.admin_notes}
                  </p>
                </div>
              )}
              <div className="mt-6 flex gap-3 w-full">
                <Button
                  variant="outline"
                  className="flex-1 gap-2"
                  onClick={() =>
                    (window.location.href = "mailto:support@mediapp.com")
                  }
                >
                  <Mail size={14} />
                  Contact Support
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 gap-2"
                  onClick={() => window.location.reload()}
                >
                  <RefreshCw size={14} />
                  Check Again
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SidebarNav
        role="hospital"
        userName={profile?.full_name || "Hospital"}
        onSignOut={signOut}
      />
      <main className="ml-0 md:ml-64 min-h-screen">
        <div className="p-4 pt-16 md:p-8 md:pt-8">{children}</div>
      </main>
    </div>
  );
}
