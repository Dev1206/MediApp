# MediApp Testing Guide

All test accounts use password: **`Test1234!`**

| Email | Role | State |
|---|---|---|
| `admin@mediapp.test` | Admin | Full platform data |
| `hospital1@mediapp.test` | Hospital | Approved, 5 doctors |
| `hospital2@mediapp.test` | Hospital | Pending approval |
| `hospital3@mediapp.test` | Hospital | Rejected |
| `patient1@mediapp.test` | Patient | Rich history |
| `patient2@mediapp.test` | Patient | Secondary data |

---

## 1. Admin Workflows

Login as **admin@mediapp.test**

### 1.1 Dashboard
- [✓] Verify stat cards show correct counts (hospitals, patients, appointments, pending)
- [✓] Verify "Quick Actions" cards link to correct pages
- [✓] Verify "Pending Hospital Approvals" section shows Sunrise Medical Center
- [✓] Verify "Recent Appointments" section shows latest appointments with patient names

### 1.2 Hospital Approval
- [ ] Navigate to **Hospitals** page
- [ ] **Pending tab**: Verify Sunrise Medical Center appears with full details
- [ ] Click **Approve** on Sunrise Medical Center -- confirm dialog appears with hospital preview
- [ ] Add optional notes and approve -- verify it moves to Approved tab
- [ ] Check that hospital3 (Wellness Hospital) is in the **Rejected** tab with admin notes visible
- [ ] Verify search filters hospitals by name, city, or email

### 1.3 Analytics
- [ ] Verify stat cards show totals
- [ ] Verify "Appointments (Last 7 Days)" bar chart shows data
- [ ] Verify "Appointment Status Distribution" pie chart shows pending/confirmed/completed/cancelled
- [ ] Verify "Top Specializations" bar chart shows Cardiology, General Medicine, etc.

### 1.4 Settings
- [ ] Navigate to **Settings**
- [ ] Edit full name and phone -- save and verify toast
- [ ] Test password change (change and change back)

---

## 2. Hospital Workflows (Approved)

Login as **hospital1@mediapp.test**

### 2.1 Dashboard
- [ ] Verify welcome message with hospital name
- [ ] Verify stat cards (doctors, patients, appointments, today's count)
- [ ] Verify "Quick Actions" link to correct pages
- [ ] Verify "Today's Schedule" shows any appointments for today
- [ ] Verify "Recent Appointments" list is populated

### 2.2 Doctors Management
- [ ] Verify 5 doctor cards are displayed with names, specializations, fees, day chips, slot counts
- [ ] Click **Edit** (hover over a card) -- verify form pre-fills with doctor data and existing avatar
- [ ] **Add Doctor**: click "Add Doctor" button
  - [ ] Upload a doctor photo (JPG/PNG under 2MB) -- verify preview appears
  - [ ] Fill in name, specialization, qualification, bio, fee
  - [ ] Select available days by clicking day chips
  - [ ] Use **Quick Presets** (Morning, Afternoon, etc.) to add time slots
  - [ ] Use **Custom Range** generator (set start/end time + interval, click Generate)
  - [ ] Remove individual slots by clicking X on slot pills
  - [ ] Click "Clear all" to reset slots
  - [ ] Submit and verify doctor appears in the list
- [ ] Toggle a doctor's **Active/Inactive** switch -- verify opacity change

### 2.3 Appointments
- [ ] Verify tabs show counts: Pending (3), Confirmed (2), Completed (5+), Cancelled (2)
- [ ] **Pending tab**: Click **Confirm** on a pending appointment -- verify it moves to Confirmed
- [ ] **Confirmed tab**: Click **Complete** on a confirmed appointment -- verify it moves to Completed
- [ ] Test **Cancel** on a pending or confirmed appointment
- [ ] Use the **search bar** to filter by patient or doctor name
- [ ] Verify responsive layout: table on desktop, cards on mobile

### 2.4 Prescriptions
- [ ] Verify "Awaiting Prescription" section shows completed appointments without Rx (count badge)
- [ ] Click **Create Prescription** on an awaiting appointment
  - [ ] Verify patient/doctor/date header is shown
  - [ ] Enter diagnosis
  - [ ] Add 2-3 medicines with name, dosage, frequency (dropdown), duration, instructions
  - [ ] Click "Add Medicine" to add more rows
  - [ ] Remove a medicine row with the trash button
  - [ ] Submit -- verify it appears in "Recent Prescriptions"
- [ ] On a recent prescription card, click **Download PDF**
  - [ ] Verify PDF downloads with hospital header, doctor info, medicines table, signature line

### 2.5 Patients
- [ ] Verify 2 patient cards (Aarav Mehta, Diya Kapoor) with visit counts
- [ ] Use search to filter by name or phone
- [ ] Verify phone numbers and last visit dates are shown

### 2.6 Chat
- [ ] Verify 2 chat threads in the sidebar (one per patient)
- [ ] Click a thread -- verify message history loads with date grouping
- [ ] Send a new message -- verify it appears instantly
- [ ] Verify scroll-to-bottom button appears when scrolled up
- [ ] Verify message timestamps (sent vs received bubble styling)

### 2.7 Analytics
- [ ] Verify stat cards (doctors, patients, appointments, completion rate %)
- [ ] Verify "Appointments (Last 7 Days)" bar chart
- [ ] Verify "Status Distribution" donut chart with legend
- [ ] Verify "Top Doctors by Appointments" horizontal bar chart

### 2.8 Settings
- [ ] Edit profile name and phone, save
- [ ] Test password change

---

## 3. Hospital Workflows (Pending)

Login as **hospital2@mediapp.test**

### 3.1 Pending State
- [ ] Verify "Pending Approval" screen is shown (not the dashboard)
- [ ] Verify animated clock icon and "What happens next?" guide
- [ ] Click "Check Status" -- page reloads
- [ ] Verify you cannot access any hospital pages (doctors, appointments, etc.)

---

## 4. Hospital Workflows (Rejected)

Login as **hospital3@mediapp.test**

### 4.1 Rejected State
- [ ] Verify "Registration Rejected" screen is shown
- [ ] Verify admin notes are displayed ("License document was expired...")
- [ ] Verify "Contact Support" and "Check Again" buttons are present

---

## 5. Patient Workflows (Primary)

Login as **patient1@mediapp.test**

### 5.1 Dashboard
- [ ] Verify welcome greeting with patient name and time-of-day message
- [ ] Verify stat cards (upcoming appointments, prescriptions, reminders)
- [ ] Verify "Quick Actions" section
- [ ] Verify upcoming appointments list
- [ ] Verify active reminders list

### 5.2 Book Appointment
- [ ] Navigate to **Appointments > Book Appointment**
- [ ] **Step 1**: Select City General Hospital from the list
- [ ] **Step 2**: Select a doctor -- verify specialization, fee, rating are shown
- [ ] **Step 3**: Select a date on the calendar
  - [ ] Verify only available days (matching doctor's schedule) allow slot selection
  - [ ] Verify already-booked slots are not shown
  - [ ] Select a time slot
- [ ] **Step 4**: Review and confirm -- verify appointment details summary
- [ ] Submit -- verify success toast and redirect

### 5.3 Appointments List
- [ ] **Upcoming tab**: Verify pending and confirmed appointments are shown
- [ ] **Reschedule**: Click "Reschedule" on a pending/confirmed appointment
  - [ ] Verify current appointment details shown in dialog
  - [ ] Select a new date on the calendar
  - [ ] Verify available slots load for the selected date
  - [ ] Select a new slot and confirm
  - [ ] Verify appointment date/time updates and status resets to pending
- [ ] **Cancel**: Click "Cancel" on an upcoming appointment -- verify it moves to Cancelled tab
- [ ] **Past tab**: Verify completed appointments are listed
- [ ] **Review**: Click "Review" on a completed appointment
  - [ ] Click star rating (1-5) -- verify hover/active states
  - [ ] Add a comment
  - [ ] Submit -- verify success
- [ ] **Cancelled tab**: Verify cancelled appointments are shown

### 5.4 Browse Doctors
- [ ] Verify all 5 doctors from City General Hospital are listed
- [ ] Use **search** to filter by name or specialization
- [ ] Use **sort** dropdown (Name, Rating, Fee Low-High, Fee High-Low)
- [ ] Verify each card shows avatar (or placeholder), name, specialization, hospital, rating, fee
- [ ] Click **View Profile** on a doctor card

### 5.5 Doctor Detail Page
- [ ] Verify doctor photo (or placeholder), name, specialization, qualification
- [ ] Verify hospital name and city
- [ ] Verify star rating and review count
- [ ] Verify bio text
- [ ] Verify "Availability" section with day circles and time slot pills
- [ ] Verify "Reviews" section with patient names, ratings, comments, dates
- [ ] Click **Book Appointment** -- verify navigation to booking flow

### 5.6 Prescriptions
- [ ] Verify prescription cards are listed with diagnosis, doctor name, date
- [ ] Click to **expand** a prescription -- verify medicines list with dosage/frequency/duration
- [ ] Verify "Instructions" section is shown if present
- [ ] Click **Download PDF**
  - [ ] Verify PDF file downloads
  - [ ] Open PDF -- verify hospital header, Rx symbol, patient/doctor info, medicines table, instructions, signature line
- [ ] Click **Set Reminder** on a medicine -- verify it navigates to reminders

### 5.7 Medicine Reminders
- [ ] Verify 3 active reminders (Amlodipine, Atorvastatin, Cholecalciferol)
- [ ] Verify reminder times, dosage, frequency, date range
- [ ] **Add Reminder**: fill in medicine name, dosage, frequency, times, start/end date
- [ ] **Toggle** a reminder active/inactive
- [ ] **Delete** a reminder

### 5.8 Lab Reports
- [ ] Verify 3 lab reports (CBC, Knee X-Ray, Lipid Profile)
- [ ] Verify report type, notes, upload date
- [ ] **Upload**: drag-and-drop or click to upload a new report
  - [ ] Enter report name, type, optional notes
  - [ ] Submit and verify it appears in the list
- [ ] Click on a report to view/download

### 5.9 Medical History
- [ ] Verify unified timeline with appointments, prescriptions, and lab reports
- [ ] Verify items are sorted by date (newest first)
- [ ] Verify **color-coded icons**: cyan for appointments, violet for prescriptions, blue for lab reports
- [ ] Click **filter chips**: All, Appointments, Prescriptions, Lab Reports
  - [ ] Verify list filters correctly and counts update
- [ ] Click on a timeline item to **expand** details
  - [ ] Appointment: verify time slot, notes
  - [ ] Prescription: verify medicines list, instructions
  - [ ] Lab report: verify notes, "View Report" link

### 5.10 Chat (Patient ↔ Hospital)
- [ ] Verify chat thread with **City General Hospital** appears in sidebar
- [ ] Click to open -- verify message history with realistic conversation
- [ ] Verify header shows "Message the hospital — a staff member will respond"
- [ ] Verify date grouping (Today, Yesterday, or specific dates)
- [ ] Verify sent messages have gradient bubbles (right-aligned)
- [ ] Verify received messages have bordered card bubbles (left-aligned)
- [ ] Send a new message -- verify it appears instantly
- [ ] Scroll up -- verify scroll-to-bottom button appears
- [ ] Click **New** -- verify "Message Hospital" dialog shows hospitals from appointments (not doctors)

### 5.11 Settings
- [ ] Verify avatar shows initials
- [ ] Verify email is displayed and disabled
- [ ] Edit full name and phone number -- save
- [ ] Test password change with validation (min 6 chars, confirmation match)

---

## 6. Patient Workflows (Secondary)

Login as **patient2@mediapp.test**

### 6.1 Quick Verification
- [ ] Verify dashboard shows appointments and data
- [ ] Verify appointments list shows pending, confirmed, completed, and cancelled
- [ ] Verify chat thread with City General Hospital has messages
- [ ] Verify can browse doctors and book new appointments

---

## 7. Cross-Role Workflows

### 7.1 Full Appointment Lifecycle
1. [ ] **Patient**: Book a new appointment
2. [ ] **Hospital**: See it in Pending tab, click Confirm
3. [ ] **Patient**: See status change to Confirmed in appointments list
4. [ ] **Hospital**: Mark as Completed
5. [ ] **Patient**: Leave a Review on the completed appointment
6. [ ] **Hospital**: Create a Prescription for the completed appointment
7. [ ] **Patient**: View prescription, download PDF
8. [ ] **Patient**: Set a medicine reminder from the prescription

### 7.2 Reschedule Flow
1. [ ] **Patient**: Click Reschedule on a pending appointment
2. [ ] **Patient**: Select new date and slot, confirm
3. [ ] **Hospital**: See the appointment in Pending tab (status reset)
4. [ ] **Hospital**: Confirm the rescheduled appointment

### 7.3 Chat Flow (Patient ↔ Hospital)
1. [ ] **Patient**: Open chat, select hospital (from appointments), send a message
2. [ ] **Hospital**: Open chat page, see the new message
3. [ ] **Hospital**: Reply to the patient
4. [ ] **Patient**: See the reply in real-time

### 7.4 Hospital Approval Flow
1. [ ] **Admin**: Go to Hospitals > Pending tab
2. [ ] **Admin**: Click Approve on Sunrise Medical Center
3. [ ] **Hospital2**: Login -- verify dashboard loads instead of pending screen
4. [ ] **Hospital2**: Can now add doctors and manage appointments

---

## 8. Responsive Design Checks

Test the following pages at mobile width (~375px):

- [ ] Landing page -- mobile menu, stacked layout
- [ ] Login/Register pages -- single column layout
- [ ] Patient dashboard -- stacked cards
- [ ] Appointments list -- card view instead of table
- [ ] Doctor cards -- single column grid
- [ ] Chat -- thread list vs conversation toggle (not side-by-side)
- [ ] Hospital dashboard -- stacked quick actions
- [ ] Hospital appointments -- mobile cards instead of table
- [ ] Admin hospitals -- mobile cards instead of table
- [ ] Sidebar -- hamburger menu with slide-in drawer

---

## 9. Edge Cases

- [ ] Empty states: Login as patient2 and check pages with minimal data
- [ ] Search with no results: Type a non-matching query in doctors/patients search
- [ ] Book appointment on a day with no available slots
- [ ] Try submitting forms with empty required fields -- verify validation errors
- [ ] Try changing password with mismatched confirmation
- [ ] Try uploading a non-image file as doctor avatar (should show error)
- [ ] Try uploading an image over 2MB as doctor avatar (should show error)
