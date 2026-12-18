-- Fix ambiguous `expires_at` column reference in start_student_device_session (Postgres 17)
CREATE OR REPLACE FUNCTION public.start_student_device_session(p_student_qr_token text)
 RETURNS TABLE(session_token text, expires_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
 SET row_security TO 'off'
AS $function$
declare v_credential public.student_qr_credentials%rowtype; v_token text;
begin
  select c.* into v_credential
  from public.student_qr_credentials c
  where c.token_hash = encode(digest(p_student_qr_token, 'sha256'), 'hex')
    and c.is_active
    and c.revoked_at is null
    and (c.expires_at is null or c.expires_at > now());
  if v_credential.id is null then
    raise exception 'Student QR credential is invalid or expired';
  end if;
  v_token := 'c2c.ds.' || encode(gen_random_bytes(32), 'hex');
  insert into public.student_device_sessions(student_id, qr_credential_id, session_token_hash, expires_at)
  values (v_credential.student_id, v_credential.id, encode(digest(v_token, 'sha256'), 'hex'), now() + interval '30 days')
  returning student_device_sessions.expires_at into expires_at;
  session_token := v_token;
  return next;
end $function$;
