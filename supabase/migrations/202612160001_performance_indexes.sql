-- Performance indexes tailored for Cart2Class Portal & Flutter API hot queries

CREATE INDEX IF NOT EXISTS idx_role_memberships_user_active
  ON public.role_memberships (user_id, is_active)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_created
  ON public.notifications (recipient_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reading_recordings_review_recorded
  ON public.reading_recordings (review_status, recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_mission_assignments_status
  ON public.mission_assignments (status, available_at DESC);

CREATE INDEX IF NOT EXISTS idx_missions_status_sharing_updated
  ON public.missions (status, sharing_status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_action_created
  ON public.audit_logs (action, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_student_device_sessions_student_created
  ON public.student_device_sessions (student_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_store_checkin_events_store_occurred
  ON public.store_checkin_events (store_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_mission_runs_mission_updated
  ON public.mission_runs (mission_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_mission_assets_mission_id
  ON public.mission_assets (mission_id);

ANALYZE;
