-- Do not silently revoke previously printed/active QR codes when viewing or exporting
-- a QR code in the portal. Revocation still happens explicitly via revoke_qr_code()
-- or the Rotate button.

CREATE OR REPLACE FUNCTION public.issue_student_qr(p_student_id uuid, p_expires_at timestamptz DEFAULT NULL)
 RETURNS TABLE(credential_id uuid, token text, expires_at timestamptz)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
 SET row_security TO 'off'
AS $function$
declare v_token text; v_org uuid;
begin
  select organization_id into v_org from public.students where id = p_student_id;
  if v_org is null or not (public.is_org_admin(v_org) or public.teacher_has_class((select class_id from public.students where id = p_student_id))) then
    raise exception 'not authorized to issue this student QR';
  end if;
  v_token := 'c2c.s.' || encode(gen_random_bytes(32), 'hex');
  insert into public.student_qr_credentials(student_id, token_hash, is_active, expires_at, created_by)
  values (p_student_id, encode(digest(v_token, 'sha256'), 'hex'), true, p_expires_at, auth.uid())
  returning id, p_expires_at into credential_id, expires_at;
  token := v_token;
  return next;
end $function$;

CREATE OR REPLACE FUNCTION public.issue_mission_qr(p_mission_id uuid DEFAULT NULL, p_assignment_id uuid DEFAULT NULL, p_expires_at timestamptz DEFAULT NULL)
 RETURNS TABLE(code_id uuid, token text, expires_at timestamptz)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
 SET row_security TO 'off'
AS $function$
declare v_token text; v_org uuid; v_class uuid;
begin
  if num_nonnulls(p_mission_id, p_assignment_id) <> 1 then
    raise exception 'exactly one mission or assignment is required';
  end if;
  if p_assignment_id is not null then
    select s.organization_id, ma.class_id into v_org, v_class
    from public.mission_assignments ma
    join public.classes c on c.id = ma.class_id
    join public.schools s on s.id = c.school_id
    where ma.id = p_assignment_id;
    if v_org is null or not (public.is_org_admin(v_org) or public.teacher_has_class(v_class)) then
      raise exception 'not authorized to issue this assignment QR';
    end if;
  else
    select organization_id into v_org from public.missions where id = p_mission_id;
    if v_org is null or not (public.is_org_admin(v_org) or public.has_role('teacher')) then
      raise exception 'not authorized to issue this mission QR';
    end if;
  end if;
  v_token := 'c2c.m.' || encode(gen_random_bytes(32), 'hex');
  insert into public.mission_qr_codes(mission_id, assignment_id, token_hash, is_active, expires_at, created_by)
  values (p_mission_id, p_assignment_id, encode(digest(v_token, 'sha256'), 'hex'), true, p_expires_at, auth.uid())
  returning id, p_expires_at into code_id, expires_at;
  token := v_token;
  return next;
end $function$;

CREATE OR REPLACE FUNCTION public.issue_store_checkin_qr(p_store_id uuid, p_expires_at timestamptz DEFAULT NULL)
 RETURNS TABLE(code_id uuid, token text, expires_at timestamptz)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
 SET row_security TO 'off'
AS $function$
declare v_token text; v_org uuid;
begin
  select organization_id into v_org from public.stores where id = p_store_id;
  if v_org is null or not (public.is_org_admin(v_org) or exists(select 1 from public.store_memberships where store_id = p_store_id and user_id = auth.uid() and is_active)) then
    raise exception 'not authorized to issue this store check-in QR';
  end if;
  v_token := 'c2c.c.' || encode(gen_random_bytes(32), 'hex');
  insert into public.store_checkin_codes(store_id, token_hash, is_active, expires_at, created_by)
  values (p_store_id, encode(digest(v_token, 'sha256'), 'hex'), true, p_expires_at, auth.uid())
  returning id, p_expires_at into code_id, expires_at;
  token := v_token;
  return next;
end $function$;

-- Re-activate store check-in codes that were auto-revoked when viewing the QR page today
UPDATE public.store_checkin_codes
SET is_active = true, revoked_at = NULL
WHERE revoked_at >= '2026-12-18T00:00:00Z';
