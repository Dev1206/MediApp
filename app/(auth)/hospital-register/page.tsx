"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Stethoscope,
  Loader2,
  Mail,
  Lock,
  User,
  Phone,
  Building2,
  MapPin,
  FileText,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Shield,
  Clock,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const step1Schema = z
  .object({
    full_name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Please enter a valid email address"),
    phone: z
      .string()
      .min(10, "Phone number must be at least 10 digits")
      .regex(/^\+?[\d\s-]+$/, "Please enter a valid phone number"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

const step2Schema = z.object({
  hospital_name: z
    .string()
    .min(2, "Hospital name must be at least 2 characters"),
  address: z.string().min(5, "Address must be at least 5 characters"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  hospital_phone: z
    .string()
    .min(10, "Phone number must be at least 10 digits")
    .regex(/^\+?[\d\s-]+$/, "Please enter a valid phone number"),
  hospital_email: z.string().email("Please enter a valid email address"),
  description: z
    .string()
    .min(10, "Description must be at least 10 characters"),
});

type Step1Form = z.infer<typeof step1Schema>;
type Step2Form = z.infer<typeof step2Schema>;

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  if (score <= 1) return { score: 1, label: "Weak", color: "bg-red-500" };
  if (score <= 2) return { score: 2, label: "Fair", color: "bg-orange-500" };
  if (score <= 3) return { score: 3, label: "Good", color: "bg-yellow-500" };
  if (score <= 4) return { score: 4, label: "Strong", color: "bg-emerald-500" };
  return { score: 5, label: "Very Strong", color: "bg-green-500" };
}

const stepSlideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 300 : -300,
    opacity: 0,
  }),
};

const steps = [
  { number: 1, title: "Account", icon: User },
  { number: 2, title: "Hospital", icon: Building2 },
];

export default function HospitalRegisterPage() {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [step1Data, setStep1Data] = useState<Step1Form | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const hospitalNameRef = useRef<HTMLInputElement | null>(null);
  const supabase = createClient();

  const step1Form = useForm<Step1Form>({
    resolver: zodResolver(step1Schema),
  });

  const step2Form = useForm<Step2Form>({
    resolver: zodResolver(step2Schema),
  });

  const { ref: nameFormRef, ...nameRegister } = step1Form.register("full_name");
  const passwordValue = step1Form.watch("password", "");
  const strength = useMemo(
    () => (passwordValue ? getPasswordStrength(passwordValue) : null),
    [passwordValue]
  );

  useEffect(() => {
    if (step === 1) {
      setTimeout(() => nameRef.current?.focus(), 100);
    } else {
      setTimeout(() => hospitalNameRef.current?.focus(), 100);
    }
  }, [step]);

  const onStep1Submit = (data: Step1Form) => {
    setStep1Data(data);
    setDirection(1);
    setStep(2);
  };

  const goBack = () => {
    setDirection(-1);
    setStep(1);
  };

  const onStep2Submit = async (hospitalData: Step2Form) => {
    if (!step1Data) return;

    setLoading(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: step1Data.email,
        password: step1Data.password,
        options: {
          data: {
            full_name: step1Data.full_name,
            phone: step1Data.phone,
            role: "hospital",
          },
        },
      });

      if (authError) {
        toast.error(authError.message);
        return;
      }

      const userId = authData.user?.id;
      if (!userId) {
        toast.error("Something went wrong. Please try again.");
        return;
      }

      const { error: hospitalError } = await supabase
        .from("hospitals")
        .insert({
          user_id: userId,
          name: hospitalData.hospital_name,
          address: hospitalData.address,
          city: hospitalData.city,
          state: hospitalData.state,
          phone: hospitalData.hospital_phone,
          email: hospitalData.hospital_email,
          description: hospitalData.description,
          status: "pending",
        });

      if (hospitalError) {
        console.error("Hospital insert error:", hospitalError);
      }

      await supabase.auth.signOut();
      setSuccess(true);
      toast.success("Registration submitted successfully!");
    } catch {
      toast.error("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-gray-50 to-white px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="w-full max-w-md border border-gray-200/60 shadow-xl shadow-gray-200/40">
            <CardContent className="flex flex-col items-center p-8 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="rounded-full bg-green-100 p-4"
              >
                <CheckCircle2 className="h-12 w-12 text-green-600" />
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <h2 className="mt-6 text-2xl font-bold text-gray-900">
                  Registration Submitted!
                </h2>
                <p className="mt-3 leading-relaxed text-gray-600">
                  Your hospital registration is pending approval. Our admin team
                  will review your application and notify you via email once
                  approved.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="mt-6 w-full space-y-3"
              >
                <div className="flex items-center gap-3 rounded-xl bg-amber-50 px-4 py-3 text-left">
                  <Clock className="h-5 w-5 text-amber-600" />
                  <span className="text-sm text-amber-800">
                    Approval typically takes 24-48 hours
                  </span>
                </div>
                <Link href="/login" className="block w-full">
                  <Button className="h-11 w-full bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700">
                    Go to Login
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      {/* Left side - decorative */}
      <div className="hidden lg:flex lg:w-1/2 lg:flex-col lg:items-center lg:justify-center bg-linear-to-br from-cyan-600 via-teal-600 to-emerald-600 relative overflow-hidden">
        <div className="absolute inset-0">
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
              backgroundSize: "40px 40px",
            }}
          />
          <motion.div
            animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
            transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -left-20 top-20 h-[400px] w-[400px] rounded-full bg-white/5 blur-3xl"
          />
          <motion.div
            animate={{ x: [0, -20, 0], y: [0, 30, 0] }}
            transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -bottom-20 right-10 h-[350px] w-[350px] rounded-full bg-white/5 blur-3xl"
          />
        </div>

        <div className="relative z-10 max-w-md px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm">
              <Building2 className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-white">
              Register Your Hospital
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-cyan-100/80">
              Join our growing network of healthcare providers and reach more
              patients.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-10 space-y-4"
          >
            {[
              { icon: Users, text: "Reach thousands of patients" },
              { icon: Shield, text: "Secure data management" },
              { icon: Stethoscope, text: "Manage doctors & schedules" },
              { icon: CheckCircle2, text: "Free to register, admin-approved" },
            ].map((item) => (
              <div
                key={item.text}
                className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-left backdrop-blur-sm"
              >
                <item.icon className="h-5 w-5 text-cyan-200" />
                <span className="text-sm font-medium text-white">
                  {item.text}
                </span>
              </div>
            ))}
          </motion.div>
        </div>
      </div>

      {/* Right side - form */}
      <div className="flex w-full items-center justify-center bg-linear-to-br from-gray-50 to-white px-4 py-8 lg:w-1/2">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="mb-6 text-center lg:text-left">
            <Link href="/" className="inline-flex items-center gap-2">
              <div className="rounded-lg bg-linear-to-br from-cyan-500 to-teal-500 p-1.5">
                <Stethoscope className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">MediApp</span>
            </Link>
          </div>

          {/* Progress bar */}
          <div className="mb-6">
            <div className="flex items-center justify-between">
              {steps.map((s, i) => (
                <div key={s.number} className="flex items-center gap-2">
                  <div className="flex items-center gap-2">
                    <motion.div
                      animate={{
                        scale: step === s.number ? 1.05 : 1,
                      }}
                      className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-300 ${
                        step >= s.number
                          ? "bg-linear-to-br from-cyan-500 to-teal-500 text-white shadow-lg shadow-teal-500/25"
                          : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      {step > s.number ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <s.icon className="h-5 w-5" />
                      )}
                    </motion.div>
                    <span
                      className={`text-sm font-medium ${
                        step >= s.number ? "text-gray-900" : "text-gray-400"
                      }`}
                    >
                      {s.title}
                    </span>
                  </div>
                  {i < steps.length - 1 && (
                    <div className="mx-4 flex-1">
                      <div className="h-1 w-full rounded-full bg-gray-100 overflow-hidden">
                        <motion.div
                          initial={{ width: "0%" }}
                          animate={{ width: step > 1 ? "100%" : "0%" }}
                          transition={{ duration: 0.5, ease: "easeInOut" }}
                          className="h-full rounded-full bg-linear-to-r from-cyan-500 to-teal-500"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Card className="border border-gray-200/60 shadow-xl shadow-gray-200/40 overflow-hidden">
            <CardHeader className="space-y-1 pb-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.2 }}
                >
                  <CardTitle className="text-2xl font-bold text-gray-900">
                    {step === 1 ? "Account Details" : "Hospital Details"}
                  </CardTitle>
                  <CardDescription className="mt-1 text-gray-500">
                    {step === 1
                      ? "Create your admin account to get started"
                      : "Tell us about your hospital or clinic"}
                  </CardDescription>
                </motion.div>
              </AnimatePresence>
            </CardHeader>
            <CardContent>
              <AnimatePresence mode="wait" custom={direction}>
                {step === 1 ? (
                  <motion.div
                    key="step1"
                    custom={direction}
                    variants={stepSlideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                  >
                    <form
                      onSubmit={step1Form.handleSubmit(onStep1Submit)}
                      className="space-y-4"
                    >
                      <div className="space-y-2">
                        <Label htmlFor="full_name" className="text-sm font-medium text-gray-700">
                          Full Name
                        </Label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <Input
                            id="full_name"
                            placeholder="Dr. John Doe"
                            className={`h-11 pl-10 ${
                              step1Form.formState.errors.full_name
                                ? "border-red-300"
                                : ""
                            }`}
                            ref={(e) => {
                              nameFormRef(e);
                              nameRef.current = e;
                            }}
                            {...nameRegister}
                          />
                        </div>
                        <AnimatePresence>
                          {step1Form.formState.errors.full_name && (
                            <motion.p
                              initial={{ opacity: 0, y: -5 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -5 }}
                              className="text-sm text-red-500"
                            >
                              {step1Form.formState.errors.full_name.message}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                          Email
                        </Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <Input
                            id="email"
                            type="email"
                            placeholder="you@hospital.com"
                            className={`h-11 pl-10 ${
                              step1Form.formState.errors.email
                                ? "border-red-300"
                                : ""
                            }`}
                            {...step1Form.register("email")}
                          />
                        </div>
                        <AnimatePresence>
                          {step1Form.formState.errors.email && (
                            <motion.p
                              initial={{ opacity: 0, y: -5 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -5 }}
                              className="text-sm text-red-500"
                            >
                              {step1Form.formState.errors.email.message}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="phone" className="text-sm font-medium text-gray-700">
                          Phone Number
                        </Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <Input
                            id="phone"
                            placeholder="+91 98765 43210"
                            className={`h-11 pl-10 ${
                              step1Form.formState.errors.phone
                                ? "border-red-300"
                                : ""
                            }`}
                            {...step1Form.register("phone")}
                          />
                        </div>
                        <AnimatePresence>
                          {step1Form.formState.errors.phone && (
                            <motion.p
                              initial={{ opacity: 0, y: -5 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -5 }}
                              className="text-sm text-red-500"
                            >
                              {step1Form.formState.errors.phone.message}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                          Password
                        </Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <Input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="••••••••"
                            className={`h-11 pl-10 pr-10 ${
                              step1Form.formState.errors.password
                                ? "border-red-300"
                                : ""
                            }`}
                            {...step1Form.register("password")}
                          />
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-gray-600"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        <AnimatePresence>
                          {strength && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="space-y-1.5"
                            >
                              <div className="flex gap-1">
                                {[1, 2, 3, 4, 5].map((level) => (
                                  <div
                                    key={level}
                                    className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                                      level <= strength.score
                                        ? strength.color
                                        : "bg-gray-200"
                                    }`}
                                  />
                                ))}
                              </div>
                              <p
                                className={`text-xs font-medium ${
                                  strength.score <= 1
                                    ? "text-red-500"
                                    : strength.score <= 2
                                      ? "text-orange-500"
                                      : strength.score <= 3
                                        ? "text-yellow-600"
                                        : "text-emerald-600"
                                }`}
                              >
                                {strength.label}
                              </p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                        <AnimatePresence>
                          {step1Form.formState.errors.password && (
                            <motion.p
                              initial={{ opacity: 0, y: -5 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -5 }}
                              className="text-sm text-red-500"
                            >
                              {step1Form.formState.errors.password.message}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="confirm_password" className="text-sm font-medium text-gray-700">
                          Confirm Password
                        </Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <Input
                            id="confirm_password"
                            type={showConfirmPassword ? "text" : "password"}
                            placeholder="••••••••"
                            className={`h-11 pl-10 pr-10 ${
                              step1Form.formState.errors.confirm_password
                                ? "border-red-300"
                                : ""
                            }`}
                            {...step1Form.register("confirm_password")}
                          />
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() =>
                              setShowConfirmPassword(!showConfirmPassword)
                            }
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-gray-600"
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        <AnimatePresence>
                          {step1Form.formState.errors.confirm_password && (
                            <motion.p
                              initial={{ opacity: 0, y: -5 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -5 }}
                              className="text-sm text-red-500"
                            >
                              {
                                step1Form.formState.errors.confirm_password
                                  .message
                              }
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>

                      <Button
                        type="submit"
                        className="h-11 w-full bg-linear-to-r from-cyan-600 to-teal-600 text-white shadow-lg shadow-teal-600/25 transition-all hover:from-cyan-700 hover:to-teal-700"
                      >
                        Next Step
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </form>
                  </motion.div>
                ) : (
                  <motion.div
                    key="step2"
                    custom={direction}
                    variants={stepSlideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                  >
                    <form
                      onSubmit={step2Form.handleSubmit(onStep2Submit)}
                      className="space-y-4"
                    >
                      <div className="space-y-2">
                        <Label htmlFor="hospital_name" className="text-sm font-medium text-gray-700">
                          Hospital / Clinic Name
                        </Label>
                        <div className="relative">
                          <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <Input
                            id="hospital_name"
                            placeholder="City General Hospital"
                            className={`h-11 pl-10 ${
                              step2Form.formState.errors.hospital_name
                                ? "border-red-300"
                                : ""
                            }`}
                            ref={(e) => {
                              step2Form.register("hospital_name").ref(e);
                              hospitalNameRef.current = e;
                            }}
                            {...(() => {
                              const { ref: _ref, ...rest } =
                                step2Form.register("hospital_name");
                              return rest;
                            })()}
                          />
                        </div>
                        <AnimatePresence>
                          {step2Form.formState.errors.hospital_name && (
                            <motion.p
                              initial={{ opacity: 0, y: -5 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -5 }}
                              className="text-sm text-red-500"
                            >
                              {
                                step2Form.formState.errors.hospital_name.message
                              }
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="address" className="text-sm font-medium text-gray-700">
                          Address
                        </Label>
                        <div className="relative">
                          <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <Input
                            id="address"
                            placeholder="123 Healthcare Ave"
                            className={`h-11 pl-10 ${
                              step2Form.formState.errors.address
                                ? "border-red-300"
                                : ""
                            }`}
                            {...step2Form.register("address")}
                          />
                        </div>
                        <AnimatePresence>
                          {step2Form.formState.errors.address && (
                            <motion.p
                              initial={{ opacity: 0, y: -5 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -5 }}
                              className="text-sm text-red-500"
                            >
                              {step2Form.formState.errors.address.message}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label htmlFor="city" className="text-sm font-medium text-gray-700">
                            City
                          </Label>
                          <Input
                            id="city"
                            placeholder="Mumbai"
                            className={`h-11 ${
                              step2Form.formState.errors.city
                                ? "border-red-300"
                                : ""
                            }`}
                            {...step2Form.register("city")}
                          />
                          <AnimatePresence>
                            {step2Form.formState.errors.city && (
                              <motion.p
                                initial={{ opacity: 0, y: -5 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -5 }}
                                className="text-sm text-red-500"
                              >
                                {step2Form.formState.errors.city.message}
                              </motion.p>
                            )}
                          </AnimatePresence>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="state" className="text-sm font-medium text-gray-700">
                            State
                          </Label>
                          <Input
                            id="state"
                            placeholder="Maharashtra"
                            className={`h-11 ${
                              step2Form.formState.errors.state
                                ? "border-red-300"
                                : ""
                            }`}
                            {...step2Form.register("state")}
                          />
                          <AnimatePresence>
                            {step2Form.formState.errors.state && (
                              <motion.p
                                initial={{ opacity: 0, y: -5 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -5 }}
                                className="text-sm text-red-500"
                              >
                                {step2Form.formState.errors.state.message}
                              </motion.p>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="hospital_phone" className="text-sm font-medium text-gray-700">
                          Hospital Phone
                        </Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <Input
                            id="hospital_phone"
                            placeholder="+91 22 1234 5678"
                            className={`h-11 pl-10 ${
                              step2Form.formState.errors.hospital_phone
                                ? "border-red-300"
                                : ""
                            }`}
                            {...step2Form.register("hospital_phone")}
                          />
                        </div>
                        <AnimatePresence>
                          {step2Form.formState.errors.hospital_phone && (
                            <motion.p
                              initial={{ opacity: 0, y: -5 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -5 }}
                              className="text-sm text-red-500"
                            >
                              {
                                step2Form.formState.errors.hospital_phone
                                  .message
                              }
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="hospital_email" className="text-sm font-medium text-gray-700">
                          Hospital Email
                        </Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                          <Input
                            id="hospital_email"
                            type="email"
                            placeholder="info@hospital.com"
                            className={`h-11 pl-10 ${
                              step2Form.formState.errors.hospital_email
                                ? "border-red-300"
                                : ""
                            }`}
                            {...step2Form.register("hospital_email")}
                          />
                        </div>
                        <AnimatePresence>
                          {step2Form.formState.errors.hospital_email && (
                            <motion.p
                              initial={{ opacity: 0, y: -5 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -5 }}
                              className="text-sm text-red-500"
                            >
                              {
                                step2Form.formState.errors.hospital_email
                                  .message
                              }
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="description" className="text-sm font-medium text-gray-700">
                          Description
                        </Label>
                        <div className="relative">
                          <FileText className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                          <textarea
                            id="description"
                            rows={3}
                            placeholder="Briefly describe your hospital, specialties, and services..."
                            className={`flex w-full rounded-lg border bg-transparent px-3 py-2.5 pl-10 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 ${
                              step2Form.formState.errors.description
                                ? "border-red-300"
                                : "border-input"
                            }`}
                            {...step2Form.register("description")}
                          />
                        </div>
                        <AnimatePresence>
                          {step2Form.formState.errors.description && (
                            <motion.p
                              initial={{ opacity: 0, y: -5 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -5 }}
                              className="text-sm text-red-500"
                            >
                              {step2Form.formState.errors.description.message}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="flex gap-3">
                        <Button
                          type="button"
                          variant="outline"
                          className="h-11 flex-1"
                          onClick={goBack}
                        >
                          <ArrowLeft className="mr-2 h-4 w-4" />
                          Back
                        </Button>
                        <Button
                          type="submit"
                          className="h-11 flex-1 bg-linear-to-r from-cyan-600 to-teal-600 text-white shadow-lg shadow-teal-600/25 transition-all hover:from-cyan-700 hover:to-teal-700"
                          disabled={loading}
                        >
                          {loading ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Submitting...
                            </>
                          ) : (
                            <>
                              Submit
                              <ArrowRight className="ml-2 h-4 w-4" />
                            </>
                          )}
                        </Button>
                      </div>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-6 text-center text-sm">
                <p className="text-gray-500">
                  Already have an account?{" "}
                  <Link
                    href="/login"
                    className="font-medium text-teal-600 hover:text-teal-700"
                  >
                    Sign in
                  </Link>
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
