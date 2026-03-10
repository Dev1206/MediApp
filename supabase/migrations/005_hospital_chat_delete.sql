-- Allow chat participants to delete their own hospital chat messages
-- Patients or hospital admins can delete messages where they are the sender.

CREATE POLICY "Chat participants can delete hospital messages" ON hospital_chat_messages
  FOR DELETE USING (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM hospital_chats hc
      JOIN hospitals h ON hc.hospital_id = h.id
      WHERE hc.id = hospital_chat_messages.chat_id
        AND (
          hc.patient_id = auth.uid()
          OR h.user_id = auth.uid()
        )
    )
  );

