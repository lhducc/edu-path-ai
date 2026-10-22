# 01 — Product Requirements

## 1. Product goals

### Goal A — Controlled AI learning
Allow students to ask for explanations and practice without turning the product into an unrestricted chatbot.

### Goal B — Faster assessment preparation
Help teachers generate assessment drafts from a selected textbook scope while keeping the teacher in control.

### Goal C — Better learning evidence
Capture results by knowledge unit rather than only by final score.

### Goal D — Actionable personalization
Convert learning evidence into a student-specific improvement path that teachers can review.

### Goal E — Shared visibility
Give students, teachers, parents, and school administrators an understandable view of progress appropriate to their role.

## 2. Functional epics

## Epic 1 — School structure and access

Admin can manage:
- school profile;
- academic year;
- grades;
- classes;
- subjects;
- users;
- user-role assignments;
- subject assignments;
- teacher/class assignments.

Acceptance criteria:
- authorization is enforced server-side;
- each user uses an individual account;
- actions can be audited;
- Subject Heads cannot manage subjects outside their assignment;
- Teachers cannot create/manage assessments for unauthorized subjects/classes.

## Epic 2 — Knowledge Governance

Subject Head can:
- upload a textbook;
- provide required metadata;
- monitor processing;
- review extracted structure/metadata where applicable;
- publish a valid version;
- archive/supersede old versions.

Admin can:
- configure the school curriculum structure;
- assign Subject Heads;
- inspect/audit knowledge state.

Student/Teacher AI features may retrieve only from:
- published;
- active;
- authorized;
- scope-compatible knowledge.

MVP knowledge type:
- `TEXTBOOK`

Future document types:
- `CURRICULUM`
- `TEACHER_MATERIAL`
- `REFERENCE`
- `QUESTION_BANK`

## Epic 3 — Curriculum Learning Map

Students can:
- browse subject → chapter → lesson;
- see current/completed items;
- enter a lesson;
- read/display approved lesson content or a structured learning view;
- ask the AI Learning Assistant about the current lesson;
- optionally complete lightweight practice.

Teachers can:
- view the same curriculum structure;
- use it when selecting assessment scope.

## Epic 4 — AI Learning Assistant

The assistant must know:
- current user;
- student grade/class where applicable;
- current subject;
- current chapter/lesson;
- approved knowledge sources;
- optionally mastery/weakness context when the use case allows it.

The assistant should:
- explain concepts;
- provide examples;
- rephrase at a simpler level;
- provide hints;
- create small practice activities;
- stay within approved content scope.

The assistant must not:
- invent textbook facts;
- expose other students' data;
- provide teacher/admin private data to students;
- claim unsupported academic certainty.

## Epic 5 — Assessment creation

Teacher can create an assessment by selecting:
- class or target group;
- subject;
- chapter/lesson range;
- number of questions;
- supported question types;
- difficulty distribution;
- duration;
- basic test settings.

AI can generate a **draft** using:
- selected scope metadata;
- published textbook knowledge;
- generation constraints.

Teacher can:
- review;
- edit;
- delete;
- regenerate;
- manually add questions;
- reorder;
- set score/weight;
- approve/publish.

No AI-generated assessment may become active without teacher confirmation.

### Supported MVP question types

Recommended:
- single-choice MCQ;
- true/false.

Extensible later:
- multiple-answer;
- fill blank;
- short answer;
- matching;
- essay.

## Epic 6 — Assessment import

This is optional for MVP.

Desired future behavior:
- teacher uploads an existing test;
- system parses questions;
- teacher reviews parsed content;
- system attempts to map questions to knowledge units;
- teacher corrects mapping;
- assessment can then use the same test-session and analytics pipeline.

Do not let this feature block the core MVP.

## Epic 7 — Test Waiting Room

Teacher:
- opens a test session;
- receives a join code or equivalent join mechanism;
- sees joined student names and count;
- sees absent/not-yet-joined students if roster is known;
- presses Start when ready.

Student:
- joins the correct session;
- remains in waiting state until teacher starts;
- cannot view active questions before the session starts.

## Epic 8 — Live Test Session

During the test:
- student receives the assessment;
- answers are autosaved or safely persisted;
- remaining time is shown if timed;
- submission state is reliable;
- reconnect is handled safely;
- suspicious browser/session events are recorded.

Possible events:
- `TAB_BLUR`
- `WINDOW_FOCUS_LOST`
- `FULLSCREEN_EXIT`
- `PAGE_LEAVE`
- `DISCONNECTED`
- `RECONNECTED`
- `RELOAD`

These events are evidence only. They must not automatically label a student as cheating.

## Epic 9 — Scoring and analysis

For objective questions:
- score automatically;
- store per-question result;
- map result back to knowledge units.

Teacher views:
- average/median/basic score distribution;
- hardest questions;
- high-error questions;
- weak knowledge units;
- class-level patterns;
- student-level detail;
- suspicious event summary.

Student views:
- score if released;
- correct/incorrect detail depending on teacher settings;
- strengths;
- areas to improve;
- recommended next steps.

## Epic 10 — Student Knowledge Profile

Maintain a structured mastery/progress profile per student and knowledge unit.

Evidence may include:
- test results;
- quiz/practice results;
- lesson completion;
- reassessment;
- teacher comments;
- prior learning-path outcomes.

The profile should be explainable. Avoid opaque "AI score" without evidence.

## Epic 11 — Personalized Improvement Path

System prepares an AI proposal from structured evidence.

Flow:
`Evidence → Knowledge Profile → Gap Detection → AI Proposal → Teacher Review → Assigned Path → Student Work → Reassessment → Profile Update`

Teacher can:
- approve;
- edit;
- reject;
- manually create a path.

Student can:
- see assigned steps;
- open related lesson content;
- use AI Assistant in context;
- do practice;
- complete/reassess.

## Epic 12 — Teacher comments

Teacher can record comments at appropriate scopes, for example:
- general student comment;
- subject comment;
- assessment comment;
- learning-path comment.

AI may use comments as supporting context only where authorized.

Comments must keep author and timestamp.

## Epic 13 — Parent communication

Parent can see the linked student's permitted learning information:
- recent assessment results;
- progress;
- strengths;
- areas needing improvement;
- teacher comments where intended for parent visibility;
- learning-path status.

AI may transform factual data into an understandable summary.

AI must not:
- fabricate behavior;
- make disciplinary conclusions;
- diagnose conditions;
- expose internal teacher-only notes.

## Epic 14 — School overview

Admin/school management may see:
- class/subject-level participation;
- high-level performance trends;
- knowledge areas needing attention;
- adoption/use indicators.

MVP can keep this basic.

## 3. Business priorities

### P0 — Core MVP
- authentication and role-based access;
- school structure;
- knowledge governance;
- textbook ingestion/RAG;
- curriculum map;
- AI Learning Assistant;
- assessment creation;
- AI-generated question draft;
- teacher review;
- waiting room;
- test session;
- objective scoring;
- suspicious event logging;
- analytics by knowledge unit;
- personalized learning path proposal/review;
- parent progress summary.

### P1 — Strong enhancement
- richer teacher analytics;
- practice generation;
- question regeneration controls;
- manual teacher comment workflow;
- path reassessment;
- better parent summary;
- source citations inside AI answer.

### P2 — Later
- complex assessment import;
- essay grading;
- advanced proctoring;
- multi-school;
- mobile apps;
- full timetable;
- notification channels;
- deep BI.

## 4. Product success criteria for MVP

MVP is successful if the demo can prove:

1. AI answers are grounded in approved Informatics 6 knowledge.
2. A teacher can create a usable test faster with AI assistance.
3. Teacher remains in control of generated content.
4. Students can join and complete a controlled test session.
5. The system can explain not only a score but which content is weak.
6. The system can propose a specific improvement path.
7. Teacher can approve/adjust that path.
8. Parent/student can understand progress in plain language.
9. The system maintains traceability and authorization boundaries.
