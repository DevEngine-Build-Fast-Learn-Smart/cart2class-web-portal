-- Fix Postgres 17 ambiguous column in resolve_mission_qr and allow both hashed & direct store check-in tokens
CREATE OR REPLACE FUNCTION public.resolve_mission_qr(p_mission_qr_token text, p_student_session_token text)
 RETURNS TABLE(mission_id uuid, assignment_id uuid, mission_version_id uuid, version_number integer, title text, description text, learning_objectives text[], stages jsonb, expires_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
 SET row_security TO 'off'
AS $function$
declare v_code public.mission_qr_codes%rowtype; v_student_id uuid; v_class_id uuid; v_version uuid;
begin
  select ds.student_id into v_student_id
  from public.student_device_sessions ds
  where ds.session_token_hash = encode(digest(p_student_session_token, 'sha256'), 'hex')
    and ds.revoked_at is null
    and ds.expires_at > now();
  if v_student_id is null then
    raise exception 'Student session is invalid or expired';
  end if;

  select mc.* into v_code
  from public.mission_qr_codes mc
  where (mc.token_hash = encode(digest(p_mission_qr_token, 'sha256'), 'hex') or mc.token_hash = p_mission_qr_token)
    and mc.is_active
    and mc.revoked_at is null
    and (mc.expires_at is null or mc.expires_at > now());
  if v_code.id is null then
    raise exception 'Mission QR code is invalid, revoked, or expired';
  end if;

  select s.class_id into v_class_id
  from public.students s
  where s.id = v_student_id and s.is_active;
  if v_class_id is null then
    raise exception 'Student is not eligible for missions';
  end if;

  if v_code.assignment_id is not null then
    select ma.mission_version_id into v_version
    from public.mission_assignments ma
    where ma.id = v_code.assignment_id
      and ma.class_id = v_class_id
      and ma.status = 'available'
      and (ma.available_at is null or ma.available_at <= now())
      and (ma.due_at is null or ma.due_at >= now());
    if v_version is null then
      raise exception 'This assignment is not available to this student';
    end if;
  else
    select mv.id into v_version
    from public.mission_versions mv
    join public.missions m on m.id = mv.mission_id
    where mv.mission_id = v_code.mission_id
      and mv.version_number = m.current_version
      and m.status = 'published'
      and m.sharing_status in ('approved', 'featured');
    if v_version is null then
      raise exception 'This mission is not published for student access';
    end if;
  end if;

  return query
  select m.id, v_code.assignment_id, mv.id, mv.version_number, mv.title, mv.description, mv.learning_objectives,
    coalesce((select jsonb_agg(jsonb_build_object('id', st.id, 'key', st.stage_key, 'order', st.stage_order, 'title', st.title, 'prompt', st.prompt_text) order by st.stage_order) from public.mission_stages st where st.mission_version_id = mv.id), '[]'::jsonb),
    v_code.expires_at
  from public.mission_versions mv
  join public.missions m on m.id = mv.mission_id
  where mv.id = v_version
    and m.status = 'published'
    and m.sharing_status in ('approved', 'featured');
end $function$;

CREATE OR REPLACE FUNCTION public.record_store_checkin(p_checkin_token text, p_student_session_token text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
 SET row_security TO 'off'
AS $function$
declare v_code public.store_checkin_codes%rowtype; v_class_id uuid; v_event_id uuid;
begin
  select c.* into v_code
  from public.store_checkin_codes c
  where (c.token_hash = encode(digest(p_checkin_token, 'sha256'), 'hex') or c.token_hash = p_checkin_token)
    and c.is_active
    and c.revoked_at is null
    and (c.expires_at is null or c.expires_at > now())
  limit 1;
  if v_code.id is null then
    raise exception 'Store check-in code is invalid or expired';
  end if;

  select s.class_id into v_class_id
  from public.student_device_sessions ds
  join public.students s on s.id = ds.student_id
  where ds.session_token_hash = encode(digest(p_student_session_token, 'sha256'), 'hex')
    and ds.revoked_at is null
    and ds.expires_at > now()
    and s.is_active;
  if v_class_id is null then
    raise exception 'Student session is invalid or is not assigned to a class';
  end if;

  insert into public.store_checkin_events(store_id, checkin_code_id, class_id)
  values (v_code.store_id, v_code.id, v_class_id)
  returning id into v_event_id;
  return v_event_id;
end $function$;
