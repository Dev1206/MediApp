-- =============================================================
-- Hospital-based chat: Patient ↔ Hospital (instead of Patient ↔ Doctor)
-- One chat per (patient, hospital). Hospital staff responds.
-- =============================================================

-- New hospital_chats table
CREATE TABLE hospital_chats (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  patient_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  hospital_id UUID REFERENCES hospitals(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(patient_id, hospital_id)
);

CREATE INDEX idx_hospital_chats_patient_id ON hospital_chats(patient_id);
CREATE INDEX idx_hospital_chats_hospital_id ON hospital_chats(hospital_id);

-- New hospital_chat_messages table
CREATE TABLE hospital_chat_messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  chat_id UUID REFERENCES hospital_chats(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_hospital_chat_messages_chat_id ON hospital_chat_messages(chat_id);

-- RLS for hospital_chats
ALTER TABLE hospital_chats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients can view own hospital chats" ON hospital_chats
  FOR SELECT USING (auth.uid() = patient_id);

CREATE POLICY "Hospitals can view their chats" ON hospital_chats
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM hospitals WHERE id = hospital_chats.hospital_id AND user_id = auth.uid())
  );

CREATE POLICY "Patients can create hospital chats" ON hospital_chats
  FOR INSERT WITH CHECK (auth.uid() = patient_id);

-- RLS for hospital_chat_messages
ALTER TABLE hospital_chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Chat participants can view hospital messages" ON hospital_chat_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM hospital_chats hc WHERE hc.id = hospital_chat_messages.chat_id
      AND (
        hc.patient_id = auth.uid()
        OR EXISTS (SELECT 1 FROM hospitals h WHERE h.id = hc.hospital_id AND h.user_id = auth.uid())
      )
    )
  );

CREATE POLICY "Chat participants can send hospital messages" ON hospital_chat_messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Chat participants can update hospital messages" ON hospital_chat_messages
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM hospital_chats hc WHERE hc.id = hospital_chat_messages.chat_id
      AND (
        hc.patient_id = auth.uid()
        OR EXISTS (SELECT 1 FROM hospitals h WHERE h.id = hc.hospital_id AND h.user_id = auth.uid())
      )
    )
  );

-- Enable realtime for new messages table
ALTER PUBLICATION supabase_realtime ADD TABLE hospital_chat_messages;

-- Allow hospitals to view patient profiles for their chat participants
DROP POLICY IF EXISTS "Hospitals can view patient profiles for their chats" ON profiles;
CREATE POLICY "Hospitals can view patient profiles for their chats" ON profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM hospital_chats hc
      JOIN hospitals h ON hc.hospital_id = h.id
      WHERE hc.patient_id = profiles.user_id
      AND h.user_id = auth.uid()
    )
  );

-- Migrate existing chats: create hospital_chats from doctor chats, copy messages
INSERT INTO hospital_chats (patient_id, hospital_id)
SELECT DISTINCT c.patient_id, d.hospital_id
FROM chats c
JOIN doctors d ON d.id = c.doctor_id
ON CONFLICT (patient_id, hospital_id) DO NOTHING;

INSERT INTO hospital_chat_messages (chat_id, sender_id, content, read, created_at)
SELECT
  hc.id,
  m.sender_id,
  m.content,
  m.read,
  m.created_at
FROM messages m
JOIN chats c ON c.id = m.chat_id
JOIN doctors d ON d.id = c.doctor_id
JOIN hospital_chats hc ON hc.patient_id = c.patient_id AND hc.hospital_id = d.hospital_id;
