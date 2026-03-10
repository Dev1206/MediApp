"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  Pill,
  Bell,
  FileText,
  MessageCircle,
  Star,
  Heart,
  Shield,
  Building2,
  UserCog,
  ArrowRight,
  Stethoscope,
  Menu,
  X,
  Users,
  Activity,
  Clock,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  FadeUp,
  FadeIn,
  ScaleIn,
  StaggerContainer,
  StaggerItem,
  AnimatedCounter,
  motion,
} from "@/components/ui/motion";
import { AnimatePresence } from "framer-motion";

const features = [
  {
    icon: CalendarCheck,
    title: "Smart Appointments",
    description:
      "Book and manage appointments with doctors seamlessly. Get real-time availability and instant confirmation.",
    color: "text-cyan-600",
    bg: "bg-cyan-50",
    bgHover: "group-hover:bg-cyan-100",
  },
  {
    icon: Pill,
    title: "Digital Prescriptions",
    description:
      "Access your prescriptions anytime, anywhere. Never lose a prescription again with our digital vault.",
    color: "text-teal-600",
    bg: "bg-teal-50",
    bgHover: "group-hover:bg-teal-100",
  },
  {
    icon: Bell,
    title: "Medicine Reminders",
    description:
      "Never miss a dose with smart reminders. Set personalized schedules for all your medications.",
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    bgHover: "group-hover:bg-emerald-100",
  },
  {
    icon: FileText,
    title: "Lab Reports",
    description:
      "View, upload and download your lab reports instantly. Keep all your medical records organized.",
    color: "text-blue-600",
    bg: "bg-blue-50",
    bgHover: "group-hover:bg-blue-100",
  },
  {
    icon: MessageCircle,
    title: "Secure Chat",
    description:
      "Communicate directly with your healthcare providers through encrypted, real-time messaging.",
    color: "text-violet-600",
    bg: "bg-violet-50",
    bgHover: "group-hover:bg-violet-100",
  },
  {
    icon: Star,
    title: "Ratings & Reviews",
    description:
      "Rate your experience and read genuine reviews to help choose the best healthcare providers.",
    color: "text-amber-600",
    bg: "bg-amber-50",
    bgHover: "group-hover:bg-amber-100",
  },
];

const roles = [
  {
    icon: Heart,
    title: "Patient",
    description:
      "Book appointments, manage prescriptions, and stay on top of your health journey with a single tap.",
    href: "/register",
    cta: "Get Started",
    gradient: "from-cyan-500 to-teal-500",
    iconBg: "bg-cyan-100",
    iconColor: "text-cyan-600",
  },
  {
    icon: Building2,
    title: "Hospital / Clinic",
    description:
      "Manage your practice, handle appointments, prescriptions and grow your patient base effortlessly.",
    href: "/hospital-register",
    cta: "Register Practice",
    gradient: "from-teal-500 to-emerald-500",
    iconBg: "bg-teal-100",
    iconColor: "text-teal-600",
  },
  {
    icon: UserCog,
    title: "Admin",
    description:
      "Oversee the platform, approve registrations, view analytics and manage all operations.",
    href: "/login",
    cta: "Admin Login",
    gradient: "from-emerald-500 to-green-500",
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-600",
  },
];

const stats = [
  { value: 500, suffix: "+", label: "Verified Doctors", icon: Stethoscope },
  { value: 10000, suffix: "+", label: "Happy Patients", icon: Users },
  { value: 50, suffix: "+", label: "Partner Hospitals", icon: Building2 },
  { value: 98, suffix: "%", label: "Satisfaction Rate", icon: Activity },
];

const testimonials = [
  {
    name: "Priya Sharma",
    role: "Patient",
    text: "MediApp made booking my appointments so simple. I can manage my entire family's health from one place!",
    avatar: "PS",
  },
  {
    name: "Dr. Rajesh Patel",
    role: "Cardiologist",
    text: "The platform has streamlined my practice. I can focus more on patients instead of paperwork.",
    avatar: "RP",
  },
  {
    name: "Anita Desai",
    role: "Patient",
    text: "Medicine reminders are a lifesaver! I never miss my doses now. Highly recommend to everyone.",
    avatar: "AD",
  },
  {
    name: "City Care Hospital",
    role: "Hospital Admin",
    text: "Managing doctors, appointments and prescriptions has never been easier. A complete solution for us.",
    avatar: "CC",
  },
];

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav
        className={`fixed top-0 z-50 w-full transition-all duration-300 ${
          scrolled
            ? "border-b border-gray-200/50 bg-white/80 shadow-sm backdrop-blur-xl"
            : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2">
            <div
              className={`rounded-lg p-1.5 transition-colors ${
                scrolled
                  ? "bg-linear-to-br from-cyan-500 to-teal-500"
                  : "bg-white/20"
              }`}
            >
              <Stethoscope className="h-5 w-5 text-white" />
            </div>
            <span
              className={`text-xl font-bold transition-colors ${
                scrolled ? "text-gray-900" : "text-white"
              }`}
            >
              MediApp
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden items-center gap-3 sm:flex">
            <Link href="/login">
              <Button
                variant="ghost"
                className={`transition-colors ${
                  scrolled
                    ? "text-gray-700 hover:text-gray-900"
                    : "text-white/90 hover:bg-white/20 hover:text-white"
                }`}
              >
                Login
              </Button>
            </Link>
            <Link href="/register">
              <Button
                className={`shadow-lg transition-all ${
                  scrolled
                    ? "bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700"
                    : "bg-white text-teal-700 hover:bg-white/90"
                }`}
              >
                Sign Up Free
              </Button>
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`sm:hidden rounded-lg p-2 transition-colors ${
              scrolled
                ? "text-gray-700 hover:bg-gray-100"
                : "text-white hover:bg-white/20"
            }`}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-gray-200/50 bg-white/95 backdrop-blur-xl sm:hidden"
            >
              <div className="space-y-2 px-4 py-4">
                <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="ghost" className="w-full justify-start text-gray-700">
                    Login
                  </Button>
                </Link>
                <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full bg-linear-to-r from-cyan-600 to-teal-600 text-white">
                    Sign Up Free
                  </Button>
                </Link>
                <Link href="/hospital-register" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" className="w-full justify-start text-gray-700">
                    Register Hospital
                  </Button>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden bg-linear-to-br from-cyan-600 via-teal-600 to-emerald-600 pb-32 pt-32 sm:pb-40 sm:pt-44">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <motion.div
            animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
            transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -left-20 -top-20 h-[500px] w-[500px] rounded-full bg-white/5 blur-3xl"
          />
          <motion.div
            animate={{ x: [0, -20, 0], y: [0, 30, 0] }}
            transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -bottom-20 -right-20 h-[500px] w-[500px] rounded-full bg-white/5 blur-3xl"
          />
          <motion.div
            animate={{ x: [0, 15, 0], y: [0, 15, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            className="absolute left-1/2 top-1/3 h-[300px] w-[300px] rounded-full bg-cyan-400/10 blur-3xl"
          />
          {/* Grid pattern overlay */}
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
              backgroundSize: "40px 40px",
            }}
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <FadeUp>
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-white/90 backdrop-blur-sm">
              <Shield className="h-4 w-4" />
              <span>Trusted by 10,000+ patients & 50+ hospitals</span>
              <ChevronRight className="h-3 w-3" />
            </div>
          </FadeUp>

          <FadeUp delay={0.15}>
            <h1 className="mt-8 text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl">
              Your Health,
              <br />
              <span className="bg-linear-to-r from-white via-cyan-100 to-teal-200 bg-clip-text text-transparent">
                Our Priority
              </span>
            </h1>
          </FadeUp>

          <FadeUp delay={0.3}>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-cyan-100/90 sm:text-xl">
              Book appointments, manage prescriptions, get medicine reminders,
              and access lab reports — all in one place. Your complete healthcare
              companion.
            </p>
          </FadeUp>

          <FadeUp delay={0.45}>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/register">
                <Button
                  size="lg"
                  className="group h-12 bg-white px-8 text-base font-semibold text-teal-700 shadow-xl transition-all hover:bg-white/90 hover:shadow-2xl hover:shadow-white/20"
                >
                  Get Started Free
                  <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link href="/hospital-register">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 border-white/30 bg-white/10 px-8 text-base font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20 hover:text-white"
                >
                  Register Your Hospital
                </Button>
              </Link>
            </div>
          </FadeUp>
        </div>
      </section>

      {/* Role Cards (overlapping hero) */}
      <section className="relative -mt-20 pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <StaggerContainer className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" staggerDelay={0.15}>
            {roles.map((role) => (
              <StaggerItem key={role.title}>
                <Card className="group relative overflow-hidden border-0 bg-white shadow-xl transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl">
                  <div
                    className={`absolute inset-x-0 top-0 h-1 bg-linear-to-r ${role.gradient}`}
                  />
                  <CardContent className="p-6">
                    <div
                      className={`inline-flex rounded-xl ${role.iconBg} p-3 transition-transform duration-300 group-hover:scale-110`}
                    >
                      <role.icon className={`h-6 w-6 ${role.iconColor}`} />
                    </div>
                    <h3 className="mt-4 text-xl font-bold text-gray-900">
                      {role.title}
                    </h3>
                    <p className="mt-2 leading-relaxed text-gray-600">
                      {role.description}
                    </p>
                    <Link href={role.href} className="mt-4 inline-block">
                      <Button
                        variant="ghost"
                        className="group/btn p-0 text-teal-600 hover:bg-transparent hover:text-teal-700"
                      >
                        {role.cta}
                        <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover/btn:translate-x-1" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-gray-100 bg-gray-50/50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
            {stats.map((stat, i) => (
              <FadeUp key={stat.label} delay={i * 0.1}>
                <div className="text-center">
                  <div className="mx-auto mb-3 inline-flex rounded-xl bg-linear-to-br from-cyan-50 to-teal-50 p-3">
                    <stat.icon className="h-6 w-6 text-teal-600" />
                  </div>
                  <div className="text-3xl font-bold text-gray-900 sm:text-4xl">
                    <AnimatedCounter value={stat.value} />
                    <span>{stat.suffix}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-gray-500">
                    {stat.label}
                  </p>
                </div>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeUp>
            <div className="text-center">
              <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full bg-teal-50 px-4 py-1.5 text-sm font-medium text-teal-700">
                <Activity className="h-4 w-4" />
                Features
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                Everything You Need for{" "}
                <span className="bg-linear-to-r from-cyan-600 to-teal-600 bg-clip-text text-transparent">
                  Better Health
                </span>
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-gray-600">
                A comprehensive suite of tools designed to make healthcare
                accessible, efficient, and hassle-free.
              </p>
            </div>
          </FadeUp>

          <StaggerContainer className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" staggerDelay={0.1}>
            {features.map((feature) => (
              <StaggerItem key={feature.title}>
                <div className="group h-full rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-gray-200 hover:shadow-lg">
                  <div
                    className={`inline-flex rounded-xl ${feature.bg} ${feature.bgHover} p-3 transition-colors duration-300`}
                  >
                    <feature.icon className={`h-6 w-6 ${feature.color}`} />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-gray-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 leading-relaxed text-gray-600">
                    {feature.description}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-gray-50 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeUp>
            <div className="text-center">
              <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-1.5 text-sm font-medium text-amber-700">
                <Star className="h-4 w-4" />
                Testimonials
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                Loved by Patients &{" "}
                <span className="bg-linear-to-r from-cyan-600 to-teal-600 bg-clip-text text-transparent">
                  Healthcare Providers
                </span>
              </h2>
            </div>
          </FadeUp>

          <StaggerContainer className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4" staggerDelay={0.1}>
            {testimonials.map((t) => (
              <StaggerItem key={t.name}>
                <div className="flex h-full flex-col rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
                  <div className="mb-4 flex gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className="h-4 w-4 fill-amber-400 text-amber-400"
                      />
                    ))}
                  </div>
                  <p className="flex-1 text-sm leading-relaxed text-gray-600">
                    &ldquo;{t.text}&rdquo;
                  </p>
                  <div className="mt-4 flex items-center gap-3 border-t border-gray-100 pt-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-cyan-500 to-teal-500 text-sm font-semibold text-white">
                      {t.avatar}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {t.name}
                      </p>
                      <p className="text-xs text-gray-500">{t.role}</p>
                    </div>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeUp>
            <div className="text-center">
              <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full bg-cyan-50 px-4 py-1.5 text-sm font-medium text-cyan-700">
                <Clock className="h-4 w-4" />
                How It Works
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                Get Started in{" "}
                <span className="bg-linear-to-r from-cyan-600 to-teal-600 bg-clip-text text-transparent">
                  3 Simple Steps
                </span>
              </h2>
            </div>
          </FadeUp>

          <div className="mt-16 grid gap-8 sm:grid-cols-3">
            {[
              {
                step: "01",
                title: "Create Account",
                description:
                  "Sign up in seconds as a patient or register your hospital. It's completely free.",
                icon: Users,
              },
              {
                step: "02",
                title: "Find & Book",
                description:
                  "Browse doctors by specialization, check availability, and book appointments instantly.",
                icon: CalendarCheck,
              },
              {
                step: "03",
                title: "Manage Health",
                description:
                  "Track prescriptions, set reminders, chat with doctors, and access your lab reports.",
                icon: Heart,
              },
            ].map((item, i) => (
              <FadeUp key={item.step} delay={i * 0.15}>
                <div className="relative text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-cyan-500 to-teal-500 shadow-lg shadow-teal-500/25">
                    <item.icon className="h-7 w-7 text-white" />
                  </div>
                  <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-teal-600">
                    Step {item.step}
                  </span>
                  <h3 className="text-lg font-bold text-gray-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">
                    {item.description}
                  </p>
                </div>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden bg-linear-to-br from-cyan-600 via-teal-600 to-emerald-600 py-20">
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
              backgroundSize: "32px 32px",
            }}
          />
        </div>
        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <FadeUp>
            <h2 className="text-3xl font-bold text-white sm:text-4xl">
              Ready to Take Control of Your Health?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-cyan-100/90">
              Join thousands of patients and healthcare providers who trust
              MediApp for their healthcare needs.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/register">
                <Button
                  size="lg"
                  className="group h-12 bg-white px-8 text-base font-semibold text-teal-700 shadow-xl transition-all hover:bg-white/90 hover:shadow-2xl"
                >
                  Sign Up as Patient
                  <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link href="/hospital-register">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 border-white/30 bg-white/10 px-8 text-base text-white transition-all hover:bg-white/20 hover:text-white"
                >
                  Register Your Hospital
                </Button>
              </Link>
            </div>
          </FadeUp>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-linear-to-br from-cyan-500 to-teal-500 p-1.5">
                <Stethoscope className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-bold text-gray-900">MediApp</span>
            </div>
            <p className="text-sm text-gray-500">
              &copy; {new Date().getFullYear()} MediApp. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <Link
                href="/login"
                className="text-sm text-gray-500 transition-colors hover:text-teal-600"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="text-sm text-gray-500 transition-colors hover:text-teal-600"
              >
                Register
              </Link>
              <Link
                href="/hospital-register"
                className="text-sm text-gray-500 transition-colors hover:text-teal-600"
              >
                For Hospitals
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
