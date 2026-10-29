# 08 — Domain Model and Data Design

**Đang triển khai điểm thập phân26/10 (sau checkpoint7):** Question.weight nhận tối đa4chữ số thập phân; questions/participants/mastery_evidence/practice_attempts chuyển cột điểm sang numeric(12,4), giữ nguyên giá trị/kết quả cũ. QuizDeck.scoringMode WEIGHTED mặc định tương thích dữ liệu/API cũ; POINTS_10 cho đề mới do UI soạn, chỉ duyệt khi tổng điểm chính xác10. Chỉnh phân bổ điểm của đề cũ là thao tác rõ ràng trên draft, không đổi snapshots đã giao/thi. Không coi đổi schema là đã xong các dạng câu hoặc chấm tự luận.

Local update26/10 (docs74): migration025 adds `test_sessions.auto_collect_after` constrained to0/3/5(default0), and participant `screen_away`/`screen_departures` for atomic departure counting. Existing rows retain disabled policy. No new tables or reset deletion dependencies. Submission remains idempotent and uses saved answers; collection does not conclude misconduct.

Local update26/10 (docs74): migration022 permits2–26 choices, adds `questions.correct_answers`, `answers.selected_choices`, `quiz_attempts.selections` and `practice_attempts.selections`. Legacy single-choice `correct`/`choice` remain unchanged. Multi-choice keys are distinct valid indices (at least2); scoring requires the exact set, without partial credit. Canonical stored selections translate to each participant's immutable delivered choice order. Answer clearing resets both forms with the same revision tombstone. No production migration from this checkpoint.

Migration023 adds `test_sessions.review_released_at` separately from score publication, attempt modes STUDY/SELF_TEST and student-owned `practice_runs` (ACTIVE→SUBMITTED or ACTIVE→ABANDONED). Only submitted runs link to an academic attempt. Migration024 stores opened explanations per run for the follow-up chat gate, plus a school-scoped fallback explanation cache. Cache keys bind question/content/key version, source/unit, subject/grade, language/policy and model; shared text contains no learner selection or conversation. Atomic GENERATING claims with expiry/token fencing prevent concurrent duplicate generation; failed outputs are not READY. Question JSON may record explanationOrigin MANUAL/AI_ASSISTED, independent of question origin. These migrations have only been applied to local acceptance QA.

Migration 018 adds `knowledge_lesson_editors`, many-to-many `knowledge_section_pages`, derived physical PDF page counts and source-selection revision counters. Reusing page 15 in two sections stores two references to one private PDF; it does not duplicate/crop the file. Source-version publication remains the approval boundary. See [49](49_SECTION_CARDS_AND_LESSON_ASSIGNMENTS.md).

Migration 017 adds scoped `knowledge_permissions`, `curriculum_chapters`, `lesson_sections`, `knowledge_documents`, document-scoped pending/published version constraints, revision counters, editor/submission/review attribution and chunk section/printed-page provenance. Published revisions remain active until replacement publication; other documents stay active. See [48_SUBJECT_KNOWLEDGE_WORKSPACE.md](48_SUBJECT_KNOWLEDGE_WORKSPACE.md).

Migration 014 adds `session_admissions` (one request per session/student; PENDING/APPROVED/REJECTED with decision actor/times). Pending applicants are not participants; approved applicants use the existing session clock. See [45_LATE_ADMISSION_AND_STUDENT_EXAM_UX.md](45_LATE_ADMISSION_AND_STUDENT_EXAM_UX.md). No location data is collected.

Security migration 012 adds persistent AI request slots and preserved campaign quota; 013 adds academic-year PREPARING/ACTIVE/CLOSED plus server/DB write guards. Historical reads remain allowed; global identity/knowledge is independent. See 41_SECURITY_REMEDIATION.md.

21/10/2026 implementation in progress: migration 011 adds `quiz_decks` (authoring/revision), `quiz_deliveries` (class-specific practice snapshot), `quiz_attempts` (student-owned submission with retry key), `classroom_tests` (one-class common-test record linked to existing Assessment/TestSession), and `classroom_roster` (eligible roster snapshot). Cleared answers retain a null-choice revision tombstone; participants gain a last-seen timestamp. CREATED/CANCELLED states extend the existing session constraints. Migration 011 is now applied to the local database and its integration tests pass; see documents 37 and 38. Broader multi-variant modeling remains deferred.

Confirmed 20/10/2026 FE-first extension: [29_TEST_WORKSPACE_FE_FIRST.md](29_TEST_WORKSPACE_FE_FIRST.md) adds a test administration record grouping class Test Sessions, reviewed variant snapshots and fixed participant assignment. `TestPlan` in the FE simulator is provisional; no new database schema or migration has been applied. Existing Assessment/TestSession records retain their meanings.

This document is technology-agnostic. Adapt names to the existing codebase while preserving domain meaning.

## 1. School structure

### School
Fields:
- id
- name
- code
- status
- timestamps

### AcademicYear
- id
- school_id
- name
- start_date
- end_date
- is_active

### Grade
- id
- school_id
- code/name
- display_order

### Class
- id
- school_id
- academic_year_id
- grade_id
- name
- homeroom_teacher_id optional
- status

### Subject
- id
- school_id
- code
- name
- status

## 2. Identity and authorization

### User
- id
- school_id
- email/username
- display_name
- status
- authentication fields/provider refs
- timestamps

### RoleAssignment
- id
- user_id
- role
- school_id
- optional subject_id
- optional class_id
- valid_from/to

Roles may include:
- ADMIN
- SUBJECT_HEAD
- TEACHER
- STUDENT
- PARENT

### TeachingAssignment
- id
- teacher_id
- academic_year_id
- subject_id
- class_id

### Enrollment
- id
- student_id
- academic_year_id
- class_id
- status

### ParentStudentLink
- id
- parent_id
- student_id
- relationship_label optional
- status
- visibility policy if needed

## 3. Curriculum model

### CurriculumNode
Represents hierarchy:
- id
- school_id
- grade_id
- subject_id
- parent_id nullable
- type: SUBJECT / CHAPTER / LESSON / SECTION
- code
- title
- description optional
- order_index
- status

### KnowledgeUnit
Represents assessable/mastery concept.

Fields:
- id
- curriculum_node_id
- code
- title
- description
- prerequisite ids/edges if implemented
- order_index

A lesson may contain multiple KnowledgeUnits.

## 4. Knowledge source model

### KnowledgeSource
Logical document identity.
- id
- school_id
- grade_id
- subject_id
- document_type
- title
- status/active reference
- created_by
- timestamps

### KnowledgeVersion
Physical/versioned source.
- id
- knowledge_source_id
- version_label
- original_file_name
- storage_key
- checksum
- mime_type
- page_count
- lifecycle_status
- uploaded_by
- reviewed_by
- published_by
- processing_pipeline_version
- timestamps

### KnowledgeChunk
Relational metadata for retrievable chunks.
- id
- knowledge_version_id
- curriculum_node_id nullable
- chapter_id/lesson_id if not normalized through node
- page_start
- page_end
- chunk_index
- normalized_text or reference to it
- vector_store_ref optional
- token_count
- timestamps

Embeddings may live:
- in pgvector on this record;
- or in an external vector database referenced by id.

## 5. Assessment model

### Assessment
- id
- school_id
- created_by_teacher_id
- subject_id
- grade_id
- title
- instructions
- duration_seconds nullable
- lifecycle_status
- version
- timestamps

### AssessmentTarget
Optional if assessment targets one or multiple classes.
- assessment_id
- class_id

### AssessmentScope
- assessment_id
- curriculum_node_id and/or knowledge_unit_id

### Question
- id
- assessment_id
- type
- stem
- difficulty
- score_weight
- explanation
- origin: AI / MANUAL / IMPORTED
- order_index
- status
- timestamps

### QuestionChoice
- id
- question_id
- key/order
- text
- is_correct

For true/false, either choices or normalized answer representation may be used.

### QuestionKnowledgeMap
- question_id
- knowledge_unit_id
- relation_type: PRIMARY / SUPPORTING
- confidence optional
- mapping_origin: AI / TEACHER / IMPORT

### QuestionSourceReference
- question_id
- knowledge_version_id
- knowledge_chunk_id
- page
- created_by_origin

## 6. Test execution

### TestSession
- id
- assessment_id
- class_id
- created_by
- join_code
- state
- opened_at
- started_at
- planned_end_at
- closed_at
- settings JSON/normalized fields
- timestamps

### TestParticipant
- id
- session_id
- student_id
- join_status
- joined_at
- started_at
- submitted_at
- score
- grading_status

Unique:
`(session_id, student_id)`

### StudentAnswer
- id
- session_id
- student_id
- question_id
- answer_payload
- is_correct nullable until grading
- earned_score nullable
- saved_at
- final_version flag/version

Unique logical answer:
`(session_id, student_id, question_id)`

### SuspiciousEvent
- id
- session_id
- student_id
- type
- occurred_at_client
- received_at_server
- duration_ms nullable
- metadata
- sequence_no

Indexes:
- `(session_id, student_id, occurred_at)`
- `(session_id, type)`

## 7. Analysis/mastery

### AssessmentResult
Optional aggregate if not stored on participant.
- session_id
- student_id
- total_score
- max_score
- percentage
- graded_at
- released_at

### MasteryEvidence
Recommended if explainability matters.
- id
- student_id
- knowledge_unit_id
- source_type: TEST / PRACTICE / REASSESSMENT / TEACHER
- source_entity_id
- raw_value
- normalized_value
- weight
- occurred_at

### MasteryRecord
Current aggregate.
- student_id
- knowledge_unit_id
- mastery_score
- confidence
- evidence_count
- last_evidence_at
- calculation_version
- updated_at

Unique:
`(student_id, knowledge_unit_id)`

## 8. Teacher comments

### TeacherComment
- id
- teacher_id
- student_id
- subject_id nullable
- related_entity_type nullable
- related_entity_id nullable
- body
- visibility
- created_at
- updated_at

Visibility:
- TEACHER_ONLY
- STUDENT_VISIBLE
- PARENT_VISIBLE
- STUDENT_AND_PARENT_VISIBLE

## 9. Personalized Improvement Path

### LearningPath
- id
- student_id
- subject_id
- created_by_type: AI / TEACHER
- proposed_by_ai_artifact_id nullable
- status
- summary
- teacher_reviewer_id nullable
- assigned_at
- completed_at
- timestamps

States:
- AI_PROPOSED
- TEACHER_REVIEW
- ASSIGNED
- IN_PROGRESS
- REASSESSMENT
- COMPLETED
- REJECTED

### LearningPathItem
- id
- learning_path_id
- order_index
- type
- curriculum_node_id nullable
- knowledge_unit_id nullable
- practice_config nullable
- status
- reason
- due_at nullable
- completed_at nullable

Types:
- REVIEW_LESSON
- READ_SECTION
- PRACTICE
- TEACHER_TASK
- REASSESSMENT

## 10. Lesson/self-learning progress

### StudentCurriculumProgress
- student_id
- curriculum_node_id
- status
- started_at
- completed_at
- last_opened_at

This is progress, not mastery proof.

## 11. AI artifacts

### AIArtifact
- id
- school_id
- task_type
- initiated_by_user_id
- subject_id nullable
- student_id nullable
- related_entity_type/id
- provider
- model
- policy_version
- prompt_version
- input_summary/redacted payload reference
- output_structured/text
- validation_status
- human_review_status
- created_at

### AIArtifactSource
- ai_artifact_id
- knowledge_version_id
- knowledge_chunk_id
- page

### AIArtifactEntityReference
- ai_artifact_id
- entity_type
- entity_id

## 12. Audit

### AuditLog
- id
- school_id
- actor_user_id
- action
- entity_type
- entity_id
- old_state optional
- new_state optional
- request_id
- ip/user_agent if policy permits
- created_at

High-value actions:
- role/assignment change;
- knowledge publish/archive;
- assessment publish;
- session start/close;
- result release;
- learning-path approval;
- teacher comment visibility change.

## 13. Multi-tenant readiness

Even though MVP is one simulated school:
- school-owned entities should carry `school_id` directly or inherit it through a strict relationship;
- authorization should always resolve school scope;
- vector metadata should include school scope;
- never rely on globally unique subject names like "Tin học 6" for isolation.

## 14. Important distinction

### Curriculum progress
"Student opened/completed Lesson 4."

### Mastery
"Evidence suggests the student understands Knowledge Unit X at 72%."

Do not treat completion as mastery.

## 15. Referential integrity

Prefer:
- foreign keys where relational database supports them;
- unique constraints for participant/enrollment relationships;
- soft archive/status for records with academic history;
- transaction boundaries for state transitions.

## 16. Suggested indexes

High-value:
- role assignment by user/school;
- teaching assignment by teacher/class/subject;
- curriculum nodes by subject/grade/parent/order;
- knowledge versions by subject/grade/status;
- question knowledge map by knowledge unit;
- participants by session/student;
- answers by session/student/question;
- mastery by student/knowledge unit;
- learning path by student/status;
- parent link by parent/student.

## 17. Confirmed longitudinal LMS extension — 2026-10-16

See `19_LIFELONG_LMS_WORKFLOWS.md` for the confirmed Cohort/StudentProfile/Enrollment, first-login gate, question-bank versions, isolated practice attempts and published gradebook. RoleAssignment represents current course authorization; Enrollment preserves class history independently. A cohort is not an academic year or a grade. GradeEntry is an explicit teacher-controlled record, separate from the objective attempt result and mastery evidence. No practice-to-formal-mastery weighting or term-average formula is decided.

Latest correction: `20_CLASS_CURRICULUM_AND_STAFF_SCOPE.md`. Student course authorization is projected from enrollment + ClassSubject, not granted one subject at intake. SubjectHead scope is per subject without class; Admin/Parent identities have school scope. The effective_assignments view centralizes those scopes while preserving legacy compatibility.


## AI integration checkpoint (22/10/2026)
Migration 015 adds assistant_turns scoped by user/school/course/lesson/conversation/activity. Migration 016 adds optional teacher_comments.ai_artifact_id for attributable AI-assisted drafts. See [47_AI_FEATURE_INTEGRATION.md](47_AI_FEATURE_INTEGRATION.md).

Migration 019: a class optionally references a same-school `homeroom_teacher_id`; a year is required and a teacher can have one homeroom per year. This responsibility grants no additional authentication role. See [51_PILOT_SCHOOL_SETUP.md](51_PILOT_SCHOOL_SETUP.md).

Migration028: participants preserve auto_score/auto_max_score separately; score stays NULL while pending_count>0. essay_grades stores teacher points/comment/revision and optional AI artifact per(session,student,question), with scope/year/point guards. Session collection enters GRADING until every submitted essay has a teacher decision. AI drafts reuse ai_artifacts/ai_calls, bind to the exact answer/rubric/score revision and never update academic points by themselves. See docs75 and docs74 checkpoints10–11.

28/10 practice clarification (docs74 checkpoint21): quiz_attempts.score is a legacy integer count of fully correct questions, not academic points. Preserve score/partial_count columns without migration; APIs project correctCount/wrongCount/unansweredCount from immutable delivery questions and stored responses. Partial whole-question outcomes are incorrect in practice count totals, missing responses separate. Official assessment points and mastery contracts remain unchanged.

28/10 shared bank (docs74 checkpoint23): migration030 adds SHARED/default to bank_versions.purpose while retaining all legacy TEST/PRACTICE values and existing snapshots. New revisions/imports always use SHARED; API presents one teacher-scoped bank. Purpose no longer decides eligibility; READY/ownership/course/class permissions still apply, and practice excludes ESSAY. No production migration authorized from this checkpoint.

28/10 subject gradebook (docs74 checkpoint24): migration031 adds nullable grade_entries.category with REGULAR/MIDTERM/FINAL values. Historical rows remain unclassified; no title-based backfill or score normalization. New publication requires explicit classification. Grades recorded from a test retain the source score/max_score and remain teacher-published separately. The report catalog derives from enrollment/class subjects across years; TBM calculation is deferred by the owner, with no stored or fabricated average. Demo reset schema guard includes031; production reset was not run.

29/10 migration032 replaces test_sessions.auto_collect_after IN(0,3,5) with nonnegative integer support.0 disables departure collection; positive values are the per-session threshold. No data backfill or new role. New classroom session assessment titles append the class name; existing titles/snapshots remain untouched. Plan storage stays for compatibility, while the teacher UI lists each independent test_session directly. Collection-rule changes use the same session row lock as START, and are rejected outside CREATED/WAITING_ROOM with an audit on success.
