# 02 — Roles and Permissions

## 1. Authorization model

Use a combination of:

- role;
- school scope;
- subject scope;
- class/teaching assignment;
- parent-student relationship;
- object state.

Do not rely on front-end hiding alone.

All authorization decisions affecting academic or student data must be enforced on the backend.

## 2. Roles

## 2.1 Admin / School Admin

Primary responsibility:
- platform configuration inside the school;
- organizational structure;
- account and assignment administration;
- high-level oversight.

Can:
- manage school settings;
- manage academic years;
- manage grades/classes;
- manage subjects;
- create/invite/manage users;
- assign Subject Head;
- assign teachers to subject/class;
- view audit logs according to policy;
- view school-level analytics;
- inspect knowledge processing status.

Should not normally:
- author subject knowledge;
- approve the academic correctness of Informatics content;
- generate/approve a teacher's assessment unless explicitly acting in another assigned role.

Rationale:
system administration and subject expertise are different responsibilities.

## 2.2 Subject Head

Primary responsibility:
- academic ownership of approved knowledge for assigned subject(s).

Can, only for assigned subject(s):
- upload textbook/knowledge sources;
- enter/edit metadata before publication;
- review processing results;
- publish a knowledge version;
- archive/supersede a version;
- inspect retrieval/source structure;
- optionally manage curriculum node metadata.

Cannot:
- manage another subject's knowledge;
- manage unrelated school users;
- view arbitrary student personal data unless also assigned another authorized role.

Every action must be attributable to an individual Subject Head account.

## 2.3 Subject Teacher

Primary responsibility:
- teach assigned subject/classes;
- create assessments;
- review AI drafts;
- analyze student evidence;
- review personalized improvement paths.

Can within teaching assignment:
- browse approved subject knowledge;
- create/edit/publish own assessments;
- run test sessions;
- view student results for assigned classes;
- review suspicious events;
- add teacher comments;
- review AI analysis;
- approve/edit/reject improvement paths;
- manually create questions;
- optionally request practice generation.

Cannot:
- publish new official textbook versions unless also Subject Head;
- access classes/subjects not assigned;
- let AI-generated test content bypass teacher approval.

## 2.4 Student

Can:
- access enrolled class/subject learning map;
- open allowed lessons;
- use AI Learning Assistant within allowed scope;
- join assigned/open test sessions;
- complete assessments;
- view released results;
- view own learning profile;
- follow assigned Personalized Improvement Path;
- do practice and reassessment;
- see own progress.

Cannot:
- see another student's data;
- edit approved knowledge;
- activate an assessment;
- see assessment questions before allowed start;
- access teacher-only analysis or notes.

## 2.5 Parent

Can only for explicitly linked child/children:
- view released scores;
- view progress;
- view parent-visible teacher comments;
- view understandable strengths/areas to improve;
- view learning-path progress;
- read AI-generated parent summaries derived from allowed facts.

Cannot:
- access other students;
- access teacher-only notes;
- edit academic data;
- directly approve learning paths.

## 2.6 School Management / Principal

For MVP this may be implemented using a restricted Admin analytics view if separate identity is unnecessary.

Possible later permissions:
- school-level aggregate analytics;
- class/grade/subject trends;
- no automatic access to all detailed student notes unless policy allows it.

## 3. Permission matrix

| Capability | Admin | Subject Head | Teacher | Student | Parent |
|---|---:|---:|---:|---:|---:|
| Manage school structure | ✅ | ❌ | ❌ | ❌ | ❌ |
| Manage users/roles | ✅ | ❌ | ❌ | ❌ | ❌ |
| Assign subject head | ✅ | ❌ | ❌ | ❌ | ❌ |
| Upload official subject knowledge | Audit/override only | ✅ own subject | ❌ by default | ❌ | ❌ |
| Publish knowledge | Audit/override only | ✅ own subject | ❌ by default | ❌ | ❌ |
| Browse approved knowledge | ✅ | ✅ own subject | ✅ assigned | ✅ enrolled | ❌/limited |
| Create assessment | ❌/optional | if also Teacher | ✅ assigned | ❌ | ❌ |
| Review AI questions | ❌/optional | if also Teacher | ✅ | ❌ | ❌ |
| Run test session | ❌/optional | if also Teacher | ✅ | ❌ | ❌ |
| Join test | ❌ | ❌ | preview only | ✅ | ❌ |
| View class result | high-level | subject scope if policy | ✅ assigned | own only | child only |
| View suspicious events | audit if policy | if teaching scope | ✅ assigned | own indicator optional | ❌ |
| Review learning path | ❌ | if teaching scope | ✅ | view assigned | view child |
| Write teacher comment | ❌ | if teaching scope | ✅ | ❌ | ❌ |
| Parent summary | ❌ | ❌ | optional preview | own student version | ✅ child |

## 4. Combined roles

A user may hold multiple roles.

Example:
- a Subject Head may also teach class 6A;
- then the same account has both knowledge-governance and teacher permissions.

Do not create duplicate accounts to represent each role.

## 5. Authorization checks

Examples:

### Publishing knowledge
Require:
- authenticated user;
- `SUBJECT_HEAD` role;
- assigned to the document subject;
- knowledge version is in an allowed pre-publication state;
- processing succeeded.

### Creating an assessment
Require:
- `TEACHER`;
- teacher has subject assignment;
- target class assignment if class-specific;
- selected knowledge scope belongs to same subject/grade.

### Viewing student result
Require one of:
- student is requesting own result;
- linked parent is requesting permitted child result;
- assigned teacher is requesting class result;
- authorized admin/management policy grants aggregate/detail access.

### Using AI assistant
Context must be filtered by:
- user role;
- school;
- enrollment/teaching assignment;
- current subject/lesson;
- approved knowledge only.
