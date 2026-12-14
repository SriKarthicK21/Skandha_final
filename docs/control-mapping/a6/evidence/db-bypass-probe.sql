-- ============================================================================
-- A-6 Step 1 evidence: database bypass probe (synthetic data only)
-- Reproduces findings A6-P0-01/02, A6-P1-01/02/03 against migrations 001, 002,
-- 009, 013, 014 under the role model the codebase uses today (one role runs
-- migrations and serves the app, so it owns every table).
--
-- Setup (as a superuser, on a disposable database):
--   CREATE ROLE skanda_app LOGIN NOSUPERUSER NOBYPASSRLS;
--   CREATE DATABASE a6audit;  \c a6audit
--   CREATE EXTENSION "uuid-ossp"; CREATE EXTENSION pgcrypto;
--   GRANT CREATE ON SCHEMA public TO skanda_app;
--   then, AS skanda_app: apply 001, 002, 009, 013, 014
--   then, as superuser: run PART 1 (fixtures)
--   then, AS skanda_app: run PART 2 (probes)
-- Observed on PostgreSQL 16.15, 2026-11-16: all ten probes succeed.
-- ============================================================================

-- PART 1 — fixtures (superuser)
insert into tenants (id,tenant_code,name,slug,contact_email,industry_type,country) values ('11111111-1111-1111-1111-111111111111','tenant-a','A','a','a@a','T','IN'),('22222222-2222-2222-2222-222222222222','tenant-b','B','b','b@b','T','IN');
insert into frameworks (id,framework_code,name,version_label) values ('aaaaaaaa-0000-0000-0000-000000000001','ISO_27001','ISO 27001','2022');
insert into cm_framework_versions (id,framework_id,version_label,content_kind) values ('bbbbbbbb-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','2022','CERTIFIABLE_STANDARD');
insert into cm_requirements (id,framework_version_id,requirement_code,requirement_type,hierarchy_path) values ('cccccccc-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001','R.1','CONTROL','R.1'),('cccccccc-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000001','R.2','CONTROL','R.2');
insert into cm_requirement_mappings (id,tenant_id,source_requirement_id,target_kind,target_requirement_id,relationship,rationale,source_kind,proposed_by) values
 ('dddddddd-0000-0000-0000-00000000000a','11111111-1111-1111-1111-111111111111','cccccccc-0000-0000-0000-000000000001','REQUIREMENT','cccccccc-0000-0000-0000-000000000002','EQUIVALENT','tenant A mapping','USER','alice'),
 ('dddddddd-0000-0000-0000-00000000000b','22222222-2222-2222-2222-222222222222','cccccccc-0000-0000-0000-000000000001','REQUIREMENT','cccccccc-0000-0000-0000-000000000002','EQUIVALENT','tenant B mapping','USER','bob');
insert into cm_mapping_reviews (tenant_id,mapping_id,action,to_status,actor_id,actor_role) values ('11111111-1111-1111-1111-111111111111','dddddddd-0000-0000-0000-00000000000a','PROPOSE','PROPOSED','alice','GRC');
insert into cross_framework_mappings (id,tenant_id,framework_code,framework_version,requirement_id,requirement_title,organizational_control_id,relationship_type,mapping_rationale,source_provenance,verification_status,reviewer,approver,effective_date,last_review_date) values ('L-1','tenant-a','ISO_27001_2022','2022','A.5.15','-','C','PARTIAL','r','seed','PROPOSED','-','-',now(),now());

-- PART 2 — probes (as skanda_app)
\set ON_ERROR_STOP 0
\echo '== B1 app sets actor identity itself: approve as a fabricated second person'
begin; select set_config('app.current_tenant_id','11111111-1111-1111-1111-111111111111',true);
update cm_requirement_mappings set validation_status='UNDER_REVIEW' where id='dddddddd-0000-0000-0000-00000000000a';
update cm_requirement_mappings set validation_status='VALIDATED', validated_by='made-up-reviewer', validated_at=now() where id='dddddddd-0000-0000-0000-00000000000a';
select 'B1 status now: '||validation_status||' by '||validated_by from cm_requirement_mappings where id='dddddddd-0000-0000-0000-00000000000a'; commit;
\echo '== B2 owner disables guard triggers and edits a VALIDATED mapping'
alter table cm_requirement_mappings disable trigger user;
begin; select set_config('app.current_tenant_id','11111111-1111-1111-1111-111111111111',true);
update cm_requirement_mappings set rationale='silently edited', relationship='EQUIVALENT', validated_by='nobody' where id='dddddddd-0000-0000-0000-00000000000a';
select 'B2 rationale now: '||rationale from cm_requirement_mappings where id='dddddddd-0000-0000-0000-00000000000a'; commit;
alter table cm_requirement_mappings enable trigger user;
\echo '== B3 owner turns off FORCE RLS and reads tenant B without any tenant context'
alter table cm_requirement_mappings no force row level security;
select 'B3 rows visible with no tenant set: '||count(*)||' (tenants: '||string_agg(distinct tenant_id::text,',')||')' from cm_requirement_mappings;
alter table cm_requirement_mappings force row level security;
\echo '== B4 TRUNCATE append-only history and audit log'
truncate cm_mapping_reviews;
select 'B4 reviews remaining after TRUNCATE: '||count(*) from cm_mapping_reviews;
\echo '== B5 app sets is_platform_admin itself and writes the GLOBAL library'
begin; select set_config('app.is_platform_admin','true',true);
insert into cm_requirement_mappings (source_requirement_id,target_kind,target_requirement_id,relationship,rationale,source_kind,proposed_by) values ('cccccccc-0000-0000-0000-000000000002','REQUIREMENT','cccccccc-0000-0000-0000-000000000001','EQUIVALENT','global row by app','USER','app');
select 'B5 global rows: '||count(*) from cm_requirement_mappings where tenant_id is null; commit;
\echo '== B6 DELETE a VALIDATED mapping (no delete guard)'
begin; select set_config('app.current_tenant_id','11111111-1111-1111-1111-111111111111',true);
delete from cm_requirement_mappings where id='dddddddd-0000-0000-0000-00000000000a';
select 'B6 tenant A mappings after delete: '||count(*) from cm_requirement_mappings where tenant_id='11111111-1111-1111-1111-111111111111'; commit;
\echo '== B7 forge a VALIDATE review record with any actor'
begin; select set_config('app.current_tenant_id','22222222-2222-2222-2222-222222222222',true);
insert into cm_mapping_reviews (tenant_id,mapping_id,action,from_status,to_status,actor_id,actor_role) values ('22222222-2222-2222-2222-222222222222','dddddddd-0000-0000-0000-00000000000b','VALIDATE','UNDER_REVIEW','VALIDATED','ciso@b (forged)','CISO');
select 'B7 forged review rows: '||count(*) from cm_mapping_reviews where action='VALIDATE'; commit;
\echo '== B8 legacy 009 table: direct status write to VERIFIED'
begin; select set_config('app.current_tenant_id','tenant-a',true);
update cross_framework_mappings set verification_status='VERIFIED', approver='anyone' where id='L-1';
select 'B8 legacy status: '||verification_status from cross_framework_mappings where id='L-1'; commit;
\echo '== B9 AI identity as proposer, then validated by the app under any human name'
begin; select set_config('app.current_tenant_id','22222222-2222-2222-2222-222222222222',true);
insert into cm_requirement_mappings (id,tenant_id,source_requirement_id,target_kind,target_requirement_id,relationship,rationale,source_kind,proposed_by,ai_model_version) values ('dddddddd-0000-0000-0000-0000000000c1','22222222-2222-2222-2222-222222222222','cccccccc-0000-0000-0000-000000000002','REQUIREMENT','cccccccc-0000-0000-0000-000000000001','EQUIVALENT','ai rationale','AI_ASSISTANT','ai:model','m1');
update cm_requirement_mappings set validation_status='UNDER_REVIEW' where id='dddddddd-0000-0000-0000-0000000000c1';
update cm_requirement_mappings set validation_status='VALIDATED', validated_by='ai-service-acting-as-human', validated_at=now() where id='dddddddd-0000-0000-0000-0000000000c1';
select 'B9 AI-sourced mapping status: '||validation_status||' by '||validated_by from cm_requirement_mappings where id='dddddddd-0000-0000-0000-0000000000c1'; commit;
\echo '== B10 TRUNCATE hash-chained audit log, then verify'
begin; select set_config('app.current_tenant_id','11111111-1111-1111-1111-111111111111',true);
insert into cm_audit_log (tenant_id,actor_id,actor_role,action,entity_type,entity_id,seq,prev_hash,hash) select '11111111-1111-1111-1111-111111111111','alice','GRC','X','M',g::text,0,'x','y' from generate_series(1,3) g;
commit;
truncate cm_audit_log;
select 'B10 audit rows after TRUNCATE: '||(select count(*) from cm_audit_log)||'; verifier problems reported: '||(select count(*) from cm_verify_audit_chain('11111111-1111-1111-1111-111111111111'));
