-- Server-authoritative reward grant.
--
-- A single RPC recomputes XP from stored, server-written data and grants it at
-- most once per attempt. The caller is identified only by auth.uid(); the
-- function accepts no client-supplied user id, score, XP or badge list.
--
-- SQLSTATE -> HTTP mapping used by the API layer:
--   42501 insufficient_privilege   -> 403 (caller does not own the attempt)
--   P0002  no_data_found           -> 404 (attempt / mission / evaluation missing)
--   23514  check_violation         -> 422 (attempt not completed, or mission not
--                                         published and reviewed)
--   22023  invalid_parameter_value -> 422 (computed XP cannot be ledgered)

-- Preserve fractional rubric totals instead of truncating them to integers.
alter table public.evaluations
  alter column total type numeric(5,2) using total::numeric(5,2),
  alter column mastery_threshold type numeric(5,2) using mastery_threshold::numeric(5,2);

create or replace function public.grant_attempt_rewards(p_attempt_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_student_id          uuid;
  v_mission_id          text;
  v_mission_version     integer;
  v_status              public.attempt_status;
  v_prediction          text;
  v_justification       text;
  v_base_xp             integer;
  v_is_published        boolean;
  v_review_status       public.review_status;
  v_criteria            jsonb;
  v_total               numeric(5,2);
  v_passed              boolean;
  v_evidence_score      numeric;
  v_run_count           integer;
  v_has_controlled_pair boolean;
  v_factor              numeric;
  v_reasoning_xp        integer;
  v_persistence         integer;
  v_xp                  integer;
  v_granted_xp          integer;
  v_badges              text[] := '{}'::text[];
  v_badge               text;
  v_already_granted     boolean := false;
begin
  -- Load the attempt once; ownership is checked against the JWT subject.
  select a.student_id, a.mission_id, a.mission_version, a.status,
         a.prediction, a.justification
    into v_student_id, v_mission_id, v_mission_version, v_status,
         v_prediction, v_justification
    from public.mission_attempts a
   where a.id = p_attempt_id;

  if not found then
    raise exception 'attempt not found'
      using errcode = 'P0002';
  end if;

  -- auth.uid() is null for anonymous callers; never let a null comparison pass.
  if v_student_id is null or auth.uid() is null or v_student_id <> auth.uid() then
    raise exception 'caller does not own this attempt'
      using errcode = '42501';
  end if;

  if v_status <> 'completed' then
    raise exception 'attempt is not completed'
      using errcode = '23514';
  end if;

  -- Assessed XP requires a published mission that passed subject review.
  select m.base_xp, m.is_published, m.review_status
    into v_base_xp, v_is_published, v_review_status
    from public.missions m
   where m.id = v_mission_id
     and m.version = v_mission_version;

  if not found then
    raise exception 'mission not found'
      using errcode = 'P0002';
  end if;

  if not v_is_published or v_review_status <> 'reviewed' then
    raise exception 'mission is not published and reviewed'
      using errcode = '23514';
  end if;

  -- Evaluation rows are written only by trusted server code, never by clients.
  select e.total, e.passed, e.criteria
    into v_total, v_passed, v_criteria
    from public.evaluations e
   where e.attempt_id = p_attempt_id;

  if not found then
    raise exception 'evaluation not found'
      using errcode = 'P0002';
  end if;

  select coalesce(max((crit.value ->> 'score')::numeric), 0)
    into v_evidence_score
    from jsonb_array_elements(v_criteria) as crit(value)
   where crit.value ->> 'id' = 'evidence';

  select count(*)
    into v_run_count
    from public.experiment_runs r
   where r.attempt_id = p_attempt_id;

  -- Mirror the domain XP rules: no speed term, retries never reduce XP, and
  -- the persistence bonus is capped so it cannot be farmed.
  v_factor := round(0.25 + 0.75 * (least(greatest(v_total, 0), 100) / 100), 3);
  v_reasoning_xp := round(v_base_xp::numeric * v_factor)::integer;
  v_persistence := least(
    20,
    (case when v_run_count >= 3 then 8 else 0 end)
      + (case when v_evidence_score = 4 then 6 else 0 end)
  )::integer;
  v_xp := v_reasoning_xp + v_persistence;

  if v_xp <= 0 then
    raise exception 'computed XP must be positive'
      using errcode = '22023';
  end if;

  -- Badge rules mirror evaluateBadges() in the domain layer.
  if char_length(btrim(v_prediction)) > 12
     and char_length(btrim(v_justification)) > 12 then
    v_badges := array_append(v_badges, 'hypothesis-builder');
  end if;

  if v_run_count >= 3 then
    v_badges := array_append(v_badges, 'careful-observer');
  end if;

  -- A controlled pair changes exactly one parameter while holding another
  -- constant. Missing keys are treated as zero, matching the domain rule.
  select exists (
    select 1
      from public.experiment_runs r1
      join public.experiment_runs r2
        on r2.attempt_id = r1.attempt_id
       and r2.run_number > r1.run_number
     where r1.attempt_id = p_attempt_id
       and (
         select count(*)
           from jsonb_object_keys(r1.parameters || r2.parameters) as k(param_key)
          where coalesce(r1.parameters -> k.param_key, '0'::jsonb)
                is distinct from coalesce(r2.parameters -> k.param_key, '0'::jsonb)
       ) = 1
       and (
         select count(*)
           from jsonb_object_keys(r1.parameters || r2.parameters) as k(param_key)
          where coalesce(r1.parameters -> k.param_key, '0'::jsonb)
                is not distinct from coalesce(r2.parameters -> k.param_key, '0'::jsonb)
       ) >= 1
  ) into v_has_controlled_pair;

  if v_has_controlled_pair then
    v_badges := array_append(v_badges, 'variable-controller');
  end if;

  if v_evidence_score >= 3 then
    v_badges := array_append(v_badges, 'evidence-detective');
  end if;

  if v_passed then
    v_badges := array_append(v_badges, 'mission-solver');
  end if;

  -- The partial unique index on xp_ledger(attempt_id) is the idempotency key.
  insert into public.xp_ledger (student_id, attempt_id, amount, reason)
  values (v_student_id, p_attempt_id, v_xp, 'mission completion')
  on conflict (attempt_id) where attempt_id is not null do nothing
  returning amount into v_granted_xp;

  if v_granted_xp is null then
    select amount
      into v_granted_xp
      from public.xp_ledger
     where attempt_id = p_attempt_id;
    v_already_granted := true;
  end if;

  foreach v_badge in array v_badges loop
    insert into public.student_badges (student_id, badge_id, attempt_id)
    values (v_student_id, v_badge, p_attempt_id)
    on conflict (student_id, badge_id) do nothing;
  end loop;

  update public.mission_attempts
     set xp_awarded = v_granted_xp
   where id = p_attempt_id;

  return jsonb_build_object(
    'xp', v_granted_xp,
    'badges', to_jsonb(v_badges),
    'alreadyGranted', v_already_granted
  );
end;
$$;

comment on function public.grant_attempt_rewards(uuid) is
  'Idempotent, server-authoritative XP and badge grant for a completed, reviewed attempt owned by auth.uid().';

revoke all on function public.grant_attempt_rewards(uuid) from public, anon, authenticated;
grant execute on function public.grant_attempt_rewards(uuid) to authenticated;
