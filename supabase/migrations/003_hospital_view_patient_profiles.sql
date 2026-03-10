-- =============================================================
-- FIX: Allow hospital users to view profiles of patients
-- who have appointments at their hospital.
-- Without this, the hospital dashboard/appointments page
-- cannot JOIN with profiles to show patient names.
-- =============================================================

CREATE POLICY "Hospitals can view patient profiles for their appointments" ON profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM appointments a
      JOIN hospitals h ON a.hospital_id = h.id
      WHERE a.patient_id = profiles.user_id
      AND h.user_id = auth.uid()
    )
  );
