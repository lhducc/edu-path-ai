CREATE TABLE class_subjects(class_id text NOT NULL,school_id text NOT NULL,subject text NOT NULL,
 PRIMARY KEY(class_id,subject),FOREIGN KEY(class_id,school_id) REFERENCES classes(id,school_id),FOREIGN KEY(school_id,subject) REFERENCES subjects(school_id,code));
INSERT INTO class_subjects SELECT DISTINCT class_id,school_id,subject FROM assignments WHERE role IN ('STUDENT','TEACHER') UNION SELECT class_id,school_id,subject FROM assessments;
CREATE TABLE school_roles(user_id text NOT NULL,school_id text NOT NULL,role text NOT NULL CHECK(role IN ('ADMIN','PARENT')),
 PRIMARY KEY(user_id,role),FOREIGN KEY(user_id,school_id) REFERENCES users(id,school_id));
INSERT INTO school_roles SELECT DISTINCT user_id,school_id,role FROM assignments WHERE role IN ('ADMIN','PARENT');
CREATE TABLE subject_heads(user_id text NOT NULL,school_id text NOT NULL,subject text NOT NULL,
 PRIMARY KEY(user_id,subject),FOREIGN KEY(user_id,school_id) REFERENCES users(id,school_id),FOREIGN KEY(school_id,subject) REFERENCES subjects(school_id,code));
INSERT INTO subject_heads SELECT DISTINCT user_id,school_id,subject FROM assignments WHERE role='SUBJECT_HEAD';
DELETE FROM assignments WHERE role IN ('ADMIN','PARENT','SUBJECT_HEAD');
CREATE VIEW effective_assignments AS
 SELECT a.user_id,a.role,a.subject,a.class_id,a.school_id FROM assignments a
 WHERE (a.role='TEACHER' AND EXISTS(SELECT 1 FROM class_subjects cs WHERE cs.class_id=a.class_id AND cs.subject=a.subject))
 OR a.role IN ('ADMIN','PARENT','SUBJECT_HEAD')
 OR (a.role='STUDENT' AND NOT EXISTS(SELECT 1 FROM enrollments e WHERE e.student_id=a.user_id))
 UNION SELECT e.student_id,'STUDENT',cs.subject,e.class_id,e.school_id FROM enrollments e JOIN class_subjects cs ON cs.class_id=e.class_id WHERE e.ended_at IS NULL
 UNION SELECT e.student_id,'STUDENT','',e.class_id,e.school_id FROM enrollments e WHERE e.ended_at IS NULL AND NOT EXISTS(SELECT 1 FROM class_subjects cs WHERE cs.class_id=e.class_id)
 UNION SELECT user_id,role,''::text,NULL::text,school_id FROM school_roles
 UNION SELECT user_id,'SUBJECT_HEAD',subject,NULL::text,school_id FROM subject_heads;
INSERT INTO audit_logs(school_id,actor_id,action,entity_id,details,request_id)
 SELECT id,'system:scope-migration','SCOPE_MODEL_MIGRATED',id,'{"migration":"010_class_curriculum"}'::jsonb,'migration-010' FROM schools;
-- Correct only the original bootstrap label; IDs and academic source titles stay stable.
UPDATE subjects SET name='Tin học' WHERE school_id='school-demo' AND code='TIN6' AND name='Tin học 6';
