export type UserRole = "admin" | "hospital" | "patient";

export type HospitalStatus = "pending" | "approved" | "rejected";

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled";

export interface Profile {
  id: string;
  user_id: string;
  role: UserRole;
  full_name: string;
  avatar_url: string | null;
  phone: string | null;
  fcm_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface Hospital {
  id: string;
  user_id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  description: string | null;
  license_doc_url: string | null;
  logo_url: string | null;
  status: HospitalStatus;
  approved_at: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Doctor {
  id: string;
  hospital_id: string;
  name: string;
  specialization: string;
  qualification: string;
  bio: string | null;
  avatar_url: string | null;
  consultation_fee: number;
  available_days: number[];
  available_slots: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
  hospital?: Hospital;
  avg_rating?: number;
  total_reviews?: number;
}

export interface Appointment {
  id: string;
  patient_id: string;
  doctor_id: string;
  hospital_id: string;
  date: string;
  time_slot: string;
  status: AppointmentStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
  doctor?: Doctor;
  hospital?: Hospital;
  patient?: Profile;
}

export interface MedicineItem {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export interface Prescription {
  id: string;
  appointment_id: string;
  doctor_id: string;
  patient_id: string;
  diagnosis: string;
  medicines: MedicineItem[];
  instructions: string | null;
  issued_at: string;
  created_at: string;
  doctor?: Doctor;
  appointment?: Appointment;
}

export interface MedicineReminder {
  id: string;
  patient_id: string;
  prescription_id: string | null;
  medicine_name: string;
  dosage: string;
  frequency: string;
  reminder_times: string[];
  start_date: string;
  end_date: string;
  active: boolean;
  created_at: string;
}

export interface LabReport {
  id: string;
  patient_id: string;
  doctor_id: string | null;
  hospital_id: string | null;
  appointment_id: string | null;
  file_url: string;
  report_name: string;
  report_type: string;
  notes: string | null;
  uploaded_by: string;
  uploaded_at: string;
  created_at: string;
}

export interface Review {
  id: string;
  doctor_id: string;
  patient_id: string;
  appointment_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  patient?: Profile;
}

export interface Chat {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id: string | null;
  created_at: string;
  patient?: Profile;
  doctor?: Doctor;
  last_message?: Message;
}

export interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  read: boolean;
}

export interface HospitalChat {
  id: string;
  patient_id: string;
  hospital_id: string;
  created_at: string;
  hospital?: { name: string; address?: string };
  patient?: Profile;
  last_message?: HospitalChatMessage;
}

export interface HospitalChatMessage {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string;
  read: boolean;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: string;
  read: boolean;
  link: string | null;
  created_at: string;
}
