import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY || SERVICE_ROLE_KEY === "your_service_role_key_here") {
  console.error("Missing SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const PASSWORD = "Test1234!";

const USERS = [
  { email: "admin@mediapp.test", role: "admin", full_name: "Admin User", phone: "+91 99000 00001" },
  { email: "hospital1@mediapp.test", role: "hospital", full_name: "City General Admin", phone: "+91 99000 00002" },
  { email: "hospital2@mediapp.test", role: "hospital", full_name: "Sunrise Admin", phone: "+91 99000 00003" },
  { email: "hospital3@mediapp.test", role: "hospital", full_name: "Wellness Admin", phone: "+91 99000 00004" },
  { email: "patient1@mediapp.test", role: "patient", full_name: "Aarav Mehta", phone: "+91 98765 43210" },
  { email: "patient2@mediapp.test", role: "patient", full_name: "Diya Kapoor", phone: "+91 98765 43211" },
];

function daysFromNow(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().split("T")[0];
}

function log(msg: string) {
  console.log(`  ✓ ${msg}`);
}

async function createOrGetUser(email: string, role: string, full_name: string, phone: string): Promise<string> {
  const { data: list } = await supabase.auth.admin.listUsers();
  const existing = list?.users?.find((u) => u.email === email);

  if (existing) {
    log(`User ${email} already exists`);
    return existing.id;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { role, full_name, phone },
  });

  if (error) throw new Error(`Failed to create ${email}: ${error.message}`);
  log(`Created user ${email}`);
  return data.user.id;
}

async function ensureProfile(userId: string, role: string, fullName: string, phone: string) {
  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  if (existing) return;

  await supabase.from("profiles").insert({
    user_id: userId,
    role,
    full_name: fullName,
    phone,
  });
}

async function main() {
  console.log("\n🌱 MediApp Seed Script\n");
  console.log("━".repeat(50));

  // ── 1. Create Users ──
  console.log("\n[1/12] Creating users...");
  const userIds: Record<string, string> = {};
  for (const u of USERS) {
    userIds[u.email] = await createOrGetUser(u.email, u.role, u.full_name, u.phone);
    await ensureProfile(userIds[u.email], u.role, u.full_name, u.phone);
  }

  const adminId = userIds["admin@mediapp.test"];
  const hosp1UserId = userIds["hospital1@mediapp.test"];
  const hosp2UserId = userIds["hospital2@mediapp.test"];
  const hosp3UserId = userIds["hospital3@mediapp.test"];
  const patient1Id = userIds["patient1@mediapp.test"];
  const patient2Id = userIds["patient2@mediapp.test"];

  // ── 2. Create Hospitals ──
  console.log("\n[2/12] Creating hospitals...");

  const hospitals = [
    {
      user_id: hosp1UserId,
      name: "City General Hospital",
      address: "123 MG Road, Sector 5",
      city: "Mumbai",
      state: "Maharashtra",
      phone: "+91 22 2345 6789",
      email: "info@citygeneral.in",
      description: "A multi-specialty hospital providing comprehensive healthcare services since 1995. Equipped with state-of-the-art facilities and experienced medical professionals.",
      status: "approved",
      approved_at: new Date().toISOString(),
    },
    {
      user_id: hosp2UserId,
      name: "Sunrise Medical Center",
      address: "45 Ring Road, Koramangala",
      city: "Bangalore",
      state: "Karnataka",
      phone: "+91 80 4567 8901",
      email: "contact@sunrisemedical.in",
      description: "Modern medical center focused on outpatient care and diagnostics.",
      status: "pending",
    },
    {
      user_id: hosp3UserId,
      name: "Wellness Hospital",
      address: "78 Civil Lines",
      city: "Delhi",
      state: "Delhi",
      phone: "+91 11 3456 7890",
      email: "admin@wellnesshosp.in",
      description: "Community hospital serving the local population.",
      status: "rejected",
      admin_notes: "License document was expired. Please resubmit a valid license and reapply.",
    },
  ];

  for (const h of hospitals) {
    const { data: existing } = await supabase
      .from("hospitals")
      .select("id")
      .eq("user_id", h.user_id)
      .maybeSingle();
    if (existing) {
      log(`Hospital "${h.name}" already exists`);
      continue;
    }
    const { error } = await supabase.from("hospitals").insert(h);
    if (error) console.error(`  ✗ Failed to create ${h.name}: ${error.message}`);
    else log(`Created hospital "${h.name}" (${h.status})`);
  }

  const { data: hosp1 } = await supabase
    .from("hospitals")
    .select("id")
    .eq("user_id", hosp1UserId)
    .single();
  const hospitalId = hosp1!.id;

  // ── 3. Create Doctors ──
  console.log("\n[3/12] Creating doctors...");

  const doctorsData = [
    {
      hospital_id: hospitalId,
      name: "Priya Sharma",
      specialization: "Cardiology",
      qualification: "MBBS, MD (Cardiology)",
      bio: "Dr. Priya Sharma is a senior cardiologist with 15 years of experience in interventional cardiology and cardiac care. She specializes in preventive heart care, echocardiography, and heart failure management.",
      consultation_fee: 800,
      available_days: [0, 2, 4],
      available_slots: ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "14:00", "14:30", "15:00", "15:30"],
    },
    {
      hospital_id: hospitalId,
      name: "Arjun Patel",
      specialization: "Dermatology",
      qualification: "MBBS, DDVL",
      bio: "Dr. Arjun Patel is a board-certified dermatologist specializing in cosmetic dermatology, skin allergies, and laser treatments.",
      consultation_fee: 600,
      available_days: [1, 3, 5],
      available_slots: ["10:00", "10:30", "11:00", "11:30", "12:00", "15:00", "15:30", "16:00", "16:30"],
    },
    {
      hospital_id: hospitalId,
      name: "Meera Reddy",
      specialization: "Pediatrics",
      qualification: "MBBS, DCH, DNB (Pediatrics)",
      bio: "Dr. Meera Reddy is a compassionate pediatrician with expertise in neonatal care and childhood development. She has been caring for children for over 10 years.",
      consultation_fee: 500,
      available_days: [0, 1, 2, 3, 4],
      available_slots: ["09:00", "09:30", "10:00", "10:30", "11:00", "14:00", "14:30", "15:00"],
    },
    {
      hospital_id: hospitalId,
      name: "Rahul Gupta",
      specialization: "Orthopedics",
      qualification: "MBBS, MS (Orthopedics)",
      bio: "Dr. Rahul Gupta specializes in sports injuries, joint replacements, and fracture management. He has performed over 1000 successful surgeries.",
      consultation_fee: 700,
      available_days: [0, 2, 4, 5],
      available_slots: ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00"],
    },
    {
      hospital_id: hospitalId,
      name: "Ananya Singh",
      specialization: "General Medicine",
      qualification: "MBBS",
      bio: "Dr. Ananya Singh is a general physician providing comprehensive primary healthcare services including preventive care, health check-ups, and management of chronic conditions.",
      consultation_fee: 400,
      available_days: [0, 1, 2, 3, 4, 5],
      available_slots: ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "14:00", "14:30", "15:00", "15:30", "16:00"],
    },
  ];

  const { data: existingDoctors } = await supabase
    .from("doctors")
    .select("id, name")
    .eq("hospital_id", hospitalId);

  const doctorIds: string[] = [];

  for (const doc of doctorsData) {
    const existing = existingDoctors?.find((d) => d.name === doc.name);
    if (existing) {
      doctorIds.push(existing.id);
      log(`Doctor "Dr. ${doc.name}" already exists`);
      continue;
    }
    const { data, error } = await supabase.from("doctors").insert(doc).select("id").single();
    if (error) {
      console.error(`  ✗ Failed to create Dr. ${doc.name}: ${error.message}`);
      continue;
    }
    doctorIds.push(data.id);
    log(`Created Dr. ${doc.name} (${doc.specialization})`);
  }

  // ── 4. Create Appointments ──
  console.log("\n[4/12] Creating appointments...");

  const { data: existingAppts } = await supabase
    .from("appointments")
    .select("id")
    .eq("hospital_id", hospitalId);

  if (existingAppts && existingAppts.length > 0) {
    log(`${existingAppts.length} appointments already exist, skipping...`);
  } else {
    const appointmentsData = [
      // Completed (past) - patient 1
      { patient_id: patient1Id, doctor_id: doctorIds[0], hospital_id: hospitalId, date: daysFromNow(-10), time_slot: "09:00", status: "completed", notes: "Regular cardiac checkup. All reports normal." },
      { patient_id: patient1Id, doctor_id: doctorIds[2], hospital_id: hospitalId, date: daysFromNow(-8), time_slot: "10:00", status: "completed", notes: "Routine pediatric consultation for child." },
      { patient_id: patient1Id, doctor_id: doctorIds[4], hospital_id: hospitalId, date: daysFromNow(-5), time_slot: "14:00", status: "completed", notes: "General checkup. Prescribed vitamins." },
      { patient_id: patient1Id, doctor_id: doctorIds[1], hospital_id: hospitalId, date: daysFromNow(-3), time_slot: "10:30", status: "completed", notes: "Skin allergy treatment. Follow-up in 2 weeks." },
      { patient_id: patient1Id, doctor_id: doctorIds[3], hospital_id: hospitalId, date: daysFromNow(-1), time_slot: "09:00", status: "completed", notes: "Knee pain consultation. X-ray recommended." },
      // Completed (past) - patient 2
      { patient_id: patient2Id, doctor_id: doctorIds[0], hospital_id: hospitalId, date: daysFromNow(-7), time_slot: "10:00", status: "completed", notes: "ECG done. Normal sinus rhythm." },
      { patient_id: patient2Id, doctor_id: doctorIds[4], hospital_id: hospitalId, date: daysFromNow(-4), time_slot: "15:00", status: "completed", notes: "Fever and cold treatment." },
      // Cancelled (past)
      { patient_id: patient1Id, doctor_id: doctorIds[0], hospital_id: hospitalId, date: daysFromNow(-6), time_slot: "14:00", status: "cancelled" },
      { patient_id: patient2Id, doctor_id: doctorIds[2], hospital_id: hospitalId, date: daysFromNow(-2), time_slot: "11:00", status: "cancelled" },
      // Pending (future) - patient 1
      { patient_id: patient1Id, doctor_id: doctorIds[0], hospital_id: hospitalId, date: daysFromNow(1), time_slot: "09:30", status: "pending" },
      { patient_id: patient1Id, doctor_id: doctorIds[4], hospital_id: hospitalId, date: daysFromNow(3), time_slot: "10:00", status: "pending" },
      // Pending (future) - patient 2
      { patient_id: patient2Id, doctor_id: doctorIds[1], hospital_id: hospitalId, date: daysFromNow(2), time_slot: "15:30", status: "pending" },
      // Confirmed (future)
      { patient_id: patient1Id, doctor_id: doctorIds[2], hospital_id: hospitalId, date: daysFromNow(2), time_slot: "14:00", status: "confirmed" },
      { patient_id: patient2Id, doctor_id: doctorIds[3], hospital_id: hospitalId, date: daysFromNow(5), time_slot: "08:30", status: "confirmed" },
    ];

    const { error } = await supabase.from("appointments").insert(appointmentsData);
    if (error) console.error(`  ✗ Failed to create appointments: ${error.message}`);
    else log(`Created ${appointmentsData.length} appointments`);
  }

  // Fetch all appointments for subsequent inserts
  const { data: allAppts } = await supabase
    .from("appointments")
    .select("id, patient_id, doctor_id, status, date")
    .eq("hospital_id", hospitalId)
    .order("date", { ascending: true });

  const completedAppts = allAppts?.filter((a) => a.status === "completed") || [];

  // ── 5. Create Prescriptions ──
  console.log("\n[5/12] Creating prescriptions...");

  const { data: existingRx } = await supabase
    .from("prescriptions")
    .select("id, appointment_id")
    .in("appointment_id", completedAppts.map((a) => a.id));

  if (existingRx && existingRx.length > 0) {
    log(`${existingRx.length} prescriptions already exist, skipping...`);
  } else {
    const rxTargets = completedAppts.slice(0, 3);
    const prescriptionsData = [
      {
        appointment_id: rxTargets[0]?.id,
        doctor_id: rxTargets[0]?.doctor_id,
        patient_id: rxTargets[0]?.patient_id,
        diagnosis: "Mild hypertension with elevated cholesterol",
        medicines: [
          { name: "Amlodipine", dosage: "5mg", frequency: "Once daily", duration: "30 days", instructions: "Take in the morning" },
          { name: "Atorvastatin", dosage: "10mg", frequency: "Once daily", duration: "30 days", instructions: "Take at bedtime" },
          { name: "Ecosprin", dosage: "75mg", frequency: "Once daily", duration: "30 days", instructions: "After lunch" },
        ],
        instructions: "Low salt diet. Regular exercise for 30 minutes daily. Follow-up after 1 month with lipid profile.",
      },
      {
        appointment_id: rxTargets[1]?.id,
        doctor_id: rxTargets[1]?.doctor_id,
        patient_id: rxTargets[1]?.patient_id,
        diagnosis: "Seasonal viral fever with mild throat infection",
        medicines: [
          { name: "Paracetamol", dosage: "650mg", frequency: "Three times daily", duration: "5 days", instructions: "After food, when fever is above 100°F" },
          { name: "Azithromycin", dosage: "500mg", frequency: "Once daily", duration: "3 days", instructions: "Before food" },
        ],
        instructions: "Plenty of fluids and rest. Avoid cold drinks. Come back if fever persists beyond 5 days.",
      },
      {
        appointment_id: rxTargets[2]?.id,
        doctor_id: rxTargets[2]?.doctor_id,
        patient_id: rxTargets[2]?.patient_id,
        diagnosis: "Vitamin D deficiency with general fatigue",
        medicines: [
          { name: "Cholecalciferol (D3)", dosage: "60,000 IU", frequency: "Once weekly", duration: "8 weeks", instructions: "Take with a fatty meal" },
          { name: "Calcium + D3", dosage: "500mg", frequency: "Twice daily", duration: "60 days", instructions: "After meals" },
          { name: "Multivitamin", dosage: "1 tablet", frequency: "Once daily", duration: "30 days", instructions: "After breakfast" },
        ],
        instructions: "Get 15-20 minutes of morning sunlight daily. Increase dairy intake. Recheck Vitamin D levels after 2 months.",
      },
    ];

    const validRx = prescriptionsData.filter((r) => r.appointment_id);
    if (validRx.length > 0) {
      const { error } = await supabase.from("prescriptions").insert(validRx);
      if (error) console.error(`  ✗ Failed to create prescriptions: ${error.message}`);
      else log(`Created ${validRx.length} prescriptions`);
    }
  }

  // ── 6. Create Medicine Reminders ──
  console.log("\n[6/12] Creating medicine reminders...");

  const { data: existingReminders } = await supabase
    .from("medicine_reminders")
    .select("id")
    .eq("patient_id", patient1Id);

  if (existingReminders && existingReminders.length > 0) {
    log(`${existingReminders.length} reminders already exist, skipping...`);
  } else {
    const remindersData = [
      {
        patient_id: patient1Id,
        medicine_name: "Amlodipine",
        dosage: "5mg",
        frequency: "Once daily",
        reminder_times: ["08:00"],
        start_date: daysFromNow(-10),
        end_date: daysFromNow(20),
        active: true,
      },
      {
        patient_id: patient1Id,
        medicine_name: "Atorvastatin",
        dosage: "10mg",
        frequency: "Once daily",
        reminder_times: ["21:00"],
        start_date: daysFromNow(-10),
        end_date: daysFromNow(20),
        active: true,
      },
      {
        patient_id: patient1Id,
        medicine_name: "Cholecalciferol (D3)",
        dosage: "60,000 IU",
        frequency: "Once weekly",
        reminder_times: ["09:00"],
        start_date: daysFromNow(-5),
        end_date: daysFromNow(51),
        active: true,
      },
    ];

    const { error } = await supabase.from("medicine_reminders").insert(remindersData);
    if (error) console.error(`  ✗ Failed to create reminders: ${error.message}`);
    else log(`Created ${remindersData.length} medicine reminders`);
  }

  // ── 7. Create Lab Reports ──
  console.log("\n[7/12] Creating lab reports...");

  const { data: existingReports } = await supabase
    .from("lab_reports")
    .select("id")
    .eq("patient_id", patient1Id);

  if (existingReports && existingReports.length > 0) {
    log(`${existingReports.length} lab reports already exist, skipping...`);
  } else {
    const labReportsData = [
      {
        patient_id: patient1Id,
        doctor_id: doctorIds[0],
        hospital_id: hospitalId,
        file_url: "https://placehold.co/600x800/eee/999?text=Blood+Test+Report",
        report_name: "Complete Blood Count (CBC)",
        report_type: "Blood Test",
        notes: "All values within normal range. Hemoglobin: 14.2 g/dL, WBC: 7,500/mcL",
        uploaded_by: patient1Id,
      },
      {
        patient_id: patient1Id,
        doctor_id: doctorIds[3],
        hospital_id: hospitalId,
        file_url: "https://placehold.co/600x800/eee/999?text=X-Ray+Report",
        report_name: "Knee X-Ray (Right)",
        report_type: "X-Ray",
        notes: "Mild degenerative changes in the right knee joint. No fracture detected.",
        uploaded_by: patient1Id,
      },
      {
        patient_id: patient1Id,
        doctor_id: doctorIds[0],
        hospital_id: hospitalId,
        file_url: "https://placehold.co/600x800/eee/999?text=Lipid+Profile",
        report_name: "Lipid Profile",
        report_type: "Blood Test",
        notes: "Total Cholesterol: 220 mg/dL (borderline high), LDL: 145 mg/dL, HDL: 42 mg/dL",
        uploaded_by: patient1Id,
      },
    ];

    const { error } = await supabase.from("lab_reports").insert(labReportsData);
    if (error) console.error(`  ✗ Failed to create lab reports: ${error.message}`);
    else log(`Created ${labReportsData.length} lab reports`);
  }

  // ── 8. Create Reviews ──
  console.log("\n[8/12] Creating reviews...");

  const { data: existingReviews } = await supabase
    .from("reviews")
    .select("id, appointment_id");

  const reviewedApptIds = new Set(existingReviews?.map((r) => r.appointment_id) || []);

  const reviewTargets = completedAppts.filter((a) => !reviewedApptIds.has(a.id)).slice(0, 4);

  if (reviewTargets.length === 0) {
    log("Reviews already exist, skipping...");
  } else {
    const reviewsData = [
      {
        doctor_id: reviewTargets[0]?.doctor_id,
        patient_id: reviewTargets[0]?.patient_id,
        appointment_id: reviewTargets[0]?.id,
        rating: 5,
        comment: "Excellent doctor! Very thorough with the examination and explained everything clearly. Highly recommended.",
      },
      reviewTargets[1] && {
        doctor_id: reviewTargets[1]?.doctor_id,
        patient_id: reviewTargets[1]?.patient_id,
        appointment_id: reviewTargets[1]?.id,
        rating: 4,
        comment: "Good experience overall. The doctor was knowledgeable and friendly. Waiting time was a bit long.",
      },
      reviewTargets[2] && {
        doctor_id: reviewTargets[2]?.doctor_id,
        patient_id: reviewTargets[2]?.patient_id,
        appointment_id: reviewTargets[2]?.id,
        rating: 5,
        comment: "Very caring and professional. Took time to answer all my questions. Will definitely visit again.",
      },
      reviewTargets[3] && {
        doctor_id: reviewTargets[3]?.doctor_id,
        patient_id: reviewTargets[3]?.patient_id,
        appointment_id: reviewTargets[3]?.id,
        rating: 3,
        comment: "Decent consultation but felt a bit rushed. Medication prescribed worked well though.",
      },
    ].filter(Boolean);

    if (reviewsData.length > 0) {
      const { error } = await supabase.from("reviews").insert(reviewsData);
      if (error) console.error(`  ✗ Failed to create reviews: ${error.message}`);
      else log(`Created ${reviewsData.length} reviews`);
    }
  }

  // ── 9. Create Hospital Chats (Patient ↔ Hospital) ──
  console.log("\n[9/12] Creating hospital chats...");

  const { data: existingHospitalChats } = await supabase
    .from("hospital_chats")
    .select("id, patient_id, hospital_id");

  const hospitalChatIds: string[] = [];
  const hospitalChatPairs = [
    { patient_id: patient1Id, hospital_id: hospitalId },
    { patient_id: patient2Id, hospital_id: hospitalId },
  ];

  for (const pair of hospitalChatPairs) {
    const existing = existingHospitalChats?.find(
      (c) => c.patient_id === pair.patient_id && c.hospital_id === pair.hospital_id
    );
    if (existing) {
      hospitalChatIds.push(existing.id);
      log(`Hospital chat already exists`);
      continue;
    }
    const { data, error } = await supabase
      .from("hospital_chats")
      .insert(pair)
      .select("id")
      .single();
    if (error) {
      console.error(`  ✗ Failed to create hospital chat: ${error.message}`);
      continue;
    }
    hospitalChatIds.push(data.id);
    log(`Created hospital chat thread`);
  }

  // ── 10. Create Hospital Chat Messages ──
  console.log("\n[10/12] Creating hospital chat messages...");

  if (hospitalChatIds[0]) {
    const { data: existingMsgs } = await supabase
      .from("hospital_chat_messages")
      .select("id")
      .eq("chat_id", hospitalChatIds[0]);

    if (existingMsgs && existingMsgs.length > 0) {
      log(`Messages already exist, skipping...`);
    } else {
      const now = Date.now();
      const msgs = [
        { chat_id: hospitalChatIds[0], sender_id: patient1Id, content: "Hello, I had a question about my blood pressure medication.", created_at: new Date(now - 86400000 * 2).toISOString() },
        { chat_id: hospitalChatIds[0], sender_id: hosp1UserId, content: "Hello Aarav! Of course, what would you like to know?", created_at: new Date(now - 86400000 * 2 + 600000).toISOString() },
        { chat_id: hospitalChatIds[0], sender_id: patient1Id, content: "I've been feeling a bit dizzy after taking Amlodipine in the morning. Is that normal?", created_at: new Date(now - 86400000 + 3600000).toISOString() },
        { chat_id: hospitalChatIds[0], sender_id: hosp1UserId, content: "Dizziness can be a common side effect when starting Amlodipine. Try taking it at bedtime instead. If it persists for more than a week, please schedule a follow-up.", created_at: new Date(now - 86400000 + 7200000).toISOString() },
        { chat_id: hospitalChatIds[0], sender_id: patient1Id, content: "Thank you! I'll switch to bedtime. Should I continue the same dosage?", created_at: new Date(now - 3600000).toISOString() },
        { chat_id: hospitalChatIds[0], sender_id: hosp1UserId, content: "Yes, continue with 5mg. Also make sure to monitor your BP at home and note down the readings. Bring them to your next visit.", created_at: new Date(now - 1800000).toISOString() },
      ];

      const { error } = await supabase.from("hospital_chat_messages").insert(msgs);
      if (error) console.error(`  ✗ Failed to create messages: ${error.message}`);
      else log(`Created ${msgs.length} messages in chat 1`);
    }
  }

  if (hospitalChatIds[1]) {
    const { data: existingMsgs } = await supabase
      .from("hospital_chat_messages")
      .select("id")
      .eq("chat_id", hospitalChatIds[1]);

    if (existingMsgs && existingMsgs.length > 0) {
      log(`Messages in chat 2 already exist, skipping...`);
    } else {
      const now = Date.now();
      const msgs2 = [
        { chat_id: hospitalChatIds[1], sender_id: patient2Id, content: "Hi, I've been having recurring headaches since the last visit. The medicine helped initially but it's back.", created_at: new Date(now - 86400000).toISOString() },
        { chat_id: hospitalChatIds[1], sender_id: hosp1UserId, content: "Hi Diya, I'm sorry to hear that. Are the headaches associated with any specific time of day or activity?", created_at: new Date(now - 86400000 + 1800000).toISOString() },
        { chat_id: hospitalChatIds[1], sender_id: patient2Id, content: "Mostly in the evenings after work. Also having some eye strain.", created_at: new Date(now - 43200000).toISOString() },
        { chat_id: hospitalChatIds[1], sender_id: hosp1UserId, content: "That could be tension headaches related to screen time. I'd recommend getting an eye checkup. In the meantime, take Paracetamol 500mg as needed and try the 20-20-20 rule for screen breaks.", created_at: new Date(now - 36000000).toISOString() },
      ];

      const { error } = await supabase.from("hospital_chat_messages").insert(msgs2);
      if (error) console.error(`  ✗ Failed to create messages: ${error.message}`);
      else log(`Created ${msgs2.length} messages in chat 2`);
    }
  }

  // ── 11. Create Notifications ──
  console.log("\n[11/12] Creating notifications...");

  const { data: existingNotifs } = await supabase
    .from("notifications")
    .select("id")
    .eq("user_id", patient1Id);

  if (existingNotifs && existingNotifs.length > 0) {
    log(`Notifications already exist, skipping...`);
  } else {
    const notificationsData = [
      {
        user_id: patient1Id,
        title: "Appointment Confirmed",
        body: "Your appointment with Dr. Meera Reddy on " + daysFromNow(2) + " at 14:00 has been confirmed.",
        type: "appointment",
        link: "/patient/appointments",
      },
      {
        user_id: patient1Id,
        title: "New Prescription Available",
        body: "Dr. Priya Sharma has issued a new prescription for your recent visit.",
        type: "prescription",
        link: "/patient/prescriptions",
      },
      {
        user_id: patient1Id,
        title: "Reminder: Take Your Medicine",
        body: "It's time to take Amlodipine 5mg.",
        type: "reminder",
        read: true,
      },
      {
        user_id: hosp1UserId,
        title: "New Appointment Booked",
        body: "Aarav Mehta has booked an appointment with Dr. Priya Sharma.",
        type: "appointment",
        link: "/hospital/appointments",
      },
      {
        user_id: adminId,
        title: "New Hospital Registration",
        body: "Sunrise Medical Center has applied for registration. Review pending.",
        type: "hospital",
        link: "/admin/hospitals",
      },
    ];

    const { error } = await supabase.from("notifications").insert(notificationsData);
    if (error) console.error(`  ✗ Failed to create notifications: ${error.message}`);
    else log(`Created ${notificationsData.length} notifications`);
  }

  // ── 12. Summary ──
  console.log("\n[12/12] Done!");
  console.log("\n" + "━".repeat(50));
  console.log("\n📋 Test Accounts (password: Test1234!)\n");
  console.log("  Admin:     admin@mediapp.test");
  console.log("  Hospital:  hospital1@mediapp.test  (approved)");
  console.log("  Hospital:  hospital2@mediapp.test  (pending)");
  console.log("  Hospital:  hospital3@mediapp.test  (rejected)");
  console.log("  Patient:   patient1@mediapp.test   (rich data)");
  console.log("  Patient:   patient2@mediapp.test   (secondary)");
  console.log("\n" + "━".repeat(50) + "\n");
}

main().catch((err) => {
  console.error("\n❌ Seed failed:", err.message);
  process.exit(1);
});
