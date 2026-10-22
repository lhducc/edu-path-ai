# 13 — Source Traceability

## 1. Source documents

### A. EduPath AI — Hành trình học tập thông minh
Proposal MVP for an AI education product for THCS.

Key source-derived points:
- MVP should be narrow in data scope but complete in the core value flow.
- Core value loop:
  `Tự học → Đánh giá → Phân tích → Phát hiện nội dung cần cải thiện → Xây dựng lộ trình → Học cùng AI → Đánh giá lại → Theo dõi tiến bộ`
- AI is a learning/professional assistant, not a replacement for teachers.
- AI knowledge is limited to content controlled by school/teachers.
- Teacher reviews AI-generated tests/material before official use.
- Main users: Student, Teacher, Parent, School management/Admin.
- Key features include:
  - knowledge map;
  - AI Learning Assistant;
  - AI-assisted test generation;
  - analysis beyond score;
  - personalized improvement path;
  - basic test activity monitoring;
  - AI-assisted comments.
- MVP:
  - one simulated THCS;
  - Grade 6;
  - Informatics 6;
  - selected chapters/lessons;
  - full end-to-end demonstration.
- Future expansion:
  - more subjects;
  - Grade 6–9;
  - advanced school analytics;
  - timetable;
  - notifications;
  - mobile;
  - integrations.

### B. Official education-event notice
An Giang Department of Education and Training notice regarding the 2026 event on teachers' creativity with digital technology and AI.

Relevant context:
- encourages AI/digital solutions for teaching and management;
- includes smart classes, assessment, management, responsible AI, educational innovation;
- encourages products directly applicable in classrooms/schools and solving practical problems;
- submission deadline in the notice: 23:59 on 25/10/2026;
- expected final event date: 05/12/2026.

## 2. Conversation-derived design decisions

These are current project decisions accepted after discussion, not text copied directly from the proposal.

### Knowledge governance
- Dedicated Knowledge Management UI/module.
- No shared upload account.
- Admin manages system structure.
- Subject Head manages knowledge only for assigned subject.
- MVP knowledge content is textbook only.
- Architecture remains extensible to other document types.
- Knowledge lifecycle includes review/publish/version/audit.

### AI context
- Do not embed every internal record.
- Structured data stays in relational storage and is queried normally.
- Unstructured academic knowledge uses RAG.
- Current screen/application state is explicit context.
- Use an AI Context Engine to combine:
  - structured data;
  - app context;
  - retrieved knowledge;
  - task policy.

### Assessment
- Teacher selects scope/count/difficulty/question type.
- AI generates from approved textbook range.
- Teacher reviews/edits/manual adds.
- Assessment file import is optional/deferred if complex.
- Each question should map to knowledge unit(s).

### Test session
- Waiting-room flow similar to classroom quiz products:
  students join first; teacher starts later.
- Teacher sees names/count/state.
- Basic focus/tab/disconnect events are tracked.
- Events are not automatic cheating verdicts.

### Personalization
- Student evidence builds an explainable knowledge profile.
- AI proposes a Personalized Improvement Path.
- Teacher reviews/edits/approves it.
- Student learns with AI support.
- Reassessment updates the profile.

### Parent
- Parent sees progress and learning evidence.
- AI may produce understandable summaries from real data.
- AI must not invent facts.

## 3. Requirement hierarchy

When conflict occurs, use this order:

1. Explicit latest project decision in current documentation.
2. Original EduPath proposal.
3. Existing implemented behavior, if already intentionally approved.
4. Technical recommendation.

If a new request conflicts with this hierarchy, record a decision instead of silently changing product meaning.
