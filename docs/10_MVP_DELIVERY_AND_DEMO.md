# 10 — MVP Delivery Priorities and Demo Plan

## 1. Delivery philosophy

Build vertically, not horizontally.

A smaller end-to-end loop is more valuable than:
- many incomplete dashboards;
- many subjects;
- a broad LMS shell;
- AI buttons that are not grounded in data.

## 2. Recommended implementation order

### Phase 1 — Foundation
- authentication;
- user/role model;
- school/grade/class/subject;
- teacher assignment;
- student enrollment;
- parent-student link;
- audit framework.

### Phase 2 — Curriculum + Knowledge
- curriculum nodes;
- knowledge source/version;
- upload pipeline;
- extraction/chunking;
- embeddings;
- retrieval with filters;
- Subject Head UI;
- publish/archive.

### Phase 3 — Student learning
- subject map;
- lesson view;
- AI Learning Assistant;
- source-aware answers;
- progress tracking.

### Phase 4 — Assessment authoring
- assessment draft;
- scope selector;
- AI question generation;
- teacher review;
- manual question authoring;
- question-to-knowledge mapping;
- publish.

### Phase 5 — Test session
- waiting room;
- join flow;
- teacher participant dashboard;
- start transition;
- student test UI;
- answer autosave;
- timer;
- submission;
- suspicious events.

### Phase 6 — Analysis
- objective grading;
- per-question statistics;
- per-knowledge-unit statistics;
- student mastery evidence;
- teacher analytics.

### Phase 7 — Personalization
- mastery profile;
- gap detection;
- AI learning path proposal;
- teacher review/edit/approve;
- student path UI;
- reassessment.

### Phase 8 — Parent
- child progress page;
- parent-visible comments;
- AI summary from structured facts.

## 3. Demo seed data

Recommended demo environment:

- 1 simulated school;
- active academic year;
- Grade 6;
- class 6A;
- Informatics 6;
- 1 Admin;
- 1 Subject Head for Informatics;
- 1 Teacher;
- 10–30 seeded Students;
- 2–5 Parent accounts if parent demo is needed;
- several curriculum chapters/lessons;
- one published textbook version;
- one assessment with 10–20 questions;
- one completed historical assessment for analytics demo;
- one student with visible weak/strong knowledge units.

Use synthetic names/data unless real participants explicitly consent.

## 4. Demo script

### Scene 1 — Governance
Login as Subject Head.
- open Knowledge Management;
- upload/select Informatics 6 textbook;
- show metadata;
- show processing;
- publish.

Key message:
> AI only uses school-approved knowledge.

### Scene 2 — Self learning
Login as Student.
- open Informatics 6 map;
- enter a lesson;
- ask AI a lesson question;
- show grounded response.

Key message:
> Student knows where they are and has an in-context learning companion.

### Scene 3 — Teacher creates assessment
Login as Teacher.
- choose class 6A;
- choose lesson range;
- set 10–20 questions;
- set difficulty;
- AI generates drafts;
- teacher edits one;
- teacher manually adds one;
- publish.

Key message:
> AI reduces preparation work; teacher remains in control.

### Scene 4 — Waiting room
Students join.
Teacher sees:
- names;
- participant count;
- waiting state.

Teacher presses Start.

### Scene 5 — Live test
Student answers.
Trigger one harmless focus-loss event in demo.
Teacher sees a suspicious-event indicator.

Key message:
> System records evidence; it does not automatically accuse the student.

### Scene 6 — Analysis
Complete/submission.
Teacher sees:
- class score;
- hardest question;
- weak knowledge unit;
- student detail.

### Scene 7 — Personalized path
Open one student.
- show weak concepts;
- generate AI path;
- teacher edits/approves;
- student sees assigned steps.

### Scene 8 — Parent
Parent sees:
- progress trend;
- strengths;
- improvement area;
- AI-generated understandable summary.

## 5. MVP acceptance checklist

### Knowledge
- [ ] only authorized Subject Head can publish own-subject knowledge
- [ ] published knowledge retrieval is subject/grade scoped
- [ ] old versions are preserved
- [ ] audit actor is stored

### AI assistant
- [ ] uses current lesson context
- [ ] uses published knowledge
- [ ] no cross-student leakage
- [ ] failure is graceful

### Assessment
- [ ] teacher can select scope
- [ ] AI questions are drafts
- [ ] teacher can edit/manual add
- [ ] knowledge mapping is stored
- [ ] publish is explicit

### Test session
- [ ] student cannot see test in waiting room
- [ ] teacher starts session
- [ ] answers persist
- [ ] submission is safe/idempotent
- [ ] suspicious events are logged as events, not verdicts

### Analytics
- [ ] score calculation is deterministic
- [ ] question correctness rate exists
- [ ] knowledge-unit analysis exists
- [ ] student mastery evidence exists

### Personalization
- [ ] AI proposal uses real evidence
- [ ] teacher can edit/approve/reject
- [ ] assigned path references real learning content
- [ ] reassessment can update mastery

### Parent
- [ ] only linked child is accessible
- [ ] comments obey visibility
- [ ] AI summary uses filtered facts

## 6. Features that should not delay demo

Do not block demo on:
- perfect OCR;
- all textbook chapters;
- multiple subjects;
- webcam proctoring;
- essay grading;
- complex file import;
- full notification system;
- mobile app;
- advanced charts.

## 7. Quality over breadth

A judge/teacher should be able to follow cause and effect:

`Question wrong → mapped concept weak → concept appears in student profile → learning path targets concept → reassessment updates evidence`

That traceability is one of the strongest parts of the product.
