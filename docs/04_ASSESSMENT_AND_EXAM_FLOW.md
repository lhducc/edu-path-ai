# 04 — Assessment Creation, Test Session, and Analysis

24/10 local big-update decision: [68_STUDENT_EXAM_RESULT_REPORT.md](68_STUDENT_EXAM_RESULT_REPORT.md) supersedes student answer-key disclosure after exam release. Students receive their own score and per-question grading status only after teacher publication; no correct-choice key or explanation. Teacher review and practice explanations remain separate. Implementation/QA is local, not a production release.

Deferred owner feedback23/10: see docs53, “self-contained text questions”. Until image attachments exist, future AI generation should avoid missing figure/table dependencies and rote recall of example bit strings, while keeping provenance in teacher explanations. Owner explicitly asked for a plan only and deferred implementation until after demo; current prompt/code and saved questions are unchanged.

21/10/2026: [37_MANUAL_CLASSROOM_BACKEND.md](37_MANUAL_CLASSROOM_BACKEND.md) scopes the first real API integration to manual authoring, practice and one common test for one class. Code and migration 011 are added and the local PostgreSQL integration tests now pass; document 38 records authentication browser checks. The full classroom browser round trip remains pending. Multi-variant and multi-class workflows below remain preview-only.

Confirmed FE-first extension 20/10/2026: [29_TEST_WORKSPACE_FE_FIRST.md](29_TEST_WORKSPACE_FE_FIRST.md). A test administration record groups class Test Sessions and holds reviewed common/manual/generated variant snapshots. Existing Assessment and TestSession meanings stay intact; Go endpoints and student Exam are not yet integrated with this new prototype workflow. See document 29 for explicit backend follow-ups.

UI decision20/10/2026: student question-taking uses the shared `QuizTakingTemplate` across practice/exam and future mini-quiz, self-study and learning-path quiz entry points. Keep feature-specific timing, answer persistence, scoring and completion outside this presentation component. Official exams show the mascot with fixed encouragement and a visibly locked AI area; no interactive chat is mounted or AI call made for encouragement. Existing server policy rejects learning-assistant use while an official test is active. This UI reuse does not create new mini-quiz/lesson/path completion workflows.

## 1. Assessment creation flow

Teacher starts a new assessment.

Suggested wizard:

1. **Basic information**
   - title;
   - target class/group;
   - subject;
   - duration;
   - instructions.

2. **Knowledge scope**
   - grade;
   - chapter(s);
   - lesson(s);
   - optional specific knowledge units.

3. **Question composition**
   - total number of questions;
   - question type distribution;
   - difficulty distribution;
   - total score/weighting.

4. **AI generation**
   - system retrieves only approved knowledge inside selected scope;
   - AI generates question drafts;
   - each generated question includes proposed answer/explanation and knowledge mapping.

5. **Teacher review**
   - edit;
   - delete;
   - regenerate;
   - manually add;
   - reorder;
   - change mapping/difficulty/score.

6. **Publish**
   - assessment becomes ready for use;
   - questions are frozen/versioned for that assessment version.

## 2. Assessment constraints

Before generation:
- teacher must have authorization for the subject/class;
- scope must belong to that subject/grade;
- at least one active published knowledge source must exist for AI generation;
- requested number/type/difficulty must be valid.

## 3. AI generation contract

Input:
- teacher-selected structured configuration;
- knowledge scope identifiers;
- retrieved textbook excerpts;
- generation policy.

Output should be structured, not free-form prose.

Recommended fields:

```json
{
  "stem": "...",
  "type": "SINGLE_CHOICE",
  "choices": [
    {"key":"A","text":"..."},
    {"key":"B","text":"..."},
    {"key":"C","text":"..."},
    {"key":"D","text":"..."}
  ],
  "correctAnswer": "B",
  "explanation": "...",
  "difficulty": "MEDIUM",
  "knowledgeUnitIds": ["..."],
  "sourceReferences": [
    {"knowledgeSourceId":"...", "chunkId":"...", "page":12}
  ]
}
```

Do not accept the model output directly into a published assessment.

Validate:
- schema;
- supported type;
- answer exists;
- options are unique enough;
- mapping is valid;
- source references belong to requested scope.

## 4. Manual question creation

Teacher can add a question manually.

Manual questions should still support:
- difficulty;
- score;
- knowledge-unit mapping;
- optional explanation;
- optional source reference.

If a question has no knowledge mapping, analytics quality is reduced. UI should encourage mapping.

## 5. Question → knowledge mapping

This is a critical design requirement.

A question may map to:
- one primary knowledge unit;
- optionally several supporting units.

Store mapping explicitly.

Example:

`Q14 → Informatics 6 → Chapter 2 → Lesson 5 → Search Engine`

This enables:
- class weakness analysis;
- student mastery profile;
- targeted learning path;
- reassessment comparison.

## 6. Assessment states

Recommended:

`DRAFT → REVIEW_READY → PUBLISHED → ARCHIVED`

Optional:
`DRAFT → AI_GENERATING → DRAFT`

Publication requires teacher action.

## 7. Test Session

An Assessment is reusable content.

A **Test Session** is one execution instance for a class/group/date.

Example:
- Assessment: "Kiểm tra Chương 2"
- Session: "6A — 12/10/2026 — Period 2"

## 8. Test Session state machine

Recommended:

`CREATED → WAITING_ROOM → IN_PROGRESS → CLOSED → GRADING → COMPLETED`

Alternative terminal:
`CANCELLED`

### CREATED
Session exists but join may not yet be open.

### WAITING_ROOM
Students can join but cannot see test content.

### IN_PROGRESS
Teacher has started. Authorized joined students receive test.

### CLOSED
No new answers accepted except explicitly handled reconnect/grace rules.

### GRADING
System calculates supported objective scores and post-processing.

### COMPLETED
Results/analytics available according to release settings.

## 9. Waiting Room requirements

Teacher sees:
- test title;
- class;
- join code;
- joined count;
- roster list;
- joined/not joined state;
- reconnect state if relevant.

Student sees:
- session identity;
- waiting status;
- "Teacher has not started the test yet."

Security:
- joining is not equivalent to starting;
- do not deliver full question payload before `IN_PROGRESS`;
- join code alone should not bypass student identity/authorization when identity exists.

## 10. Start behavior

Teacher presses Start.

Backend should:
- validate session is `WAITING_ROOM`;
- persist `started_at`;
- transition atomically;
- establish official end time if timed;
- notify clients;
- allow already joined students to enter test.

Late join policy is a product setting and should be explicit, not accidental.

## 11. Answer persistence

Recommended:
- autosave per answer or small batch;
- store server timestamp;
- idempotent updates;
- do not rely only on browser memory;
- handle reconnect.

For each answer capture:
- session;
- student;
- question;
- selected/entered answer;
- save/update timestamp;
- final-submission flag or version.

## 12. Submission

Student can:
- manually submit;
- auto-submit at time expiration if timed.

Backend validates:
- session/student;
- not already finally submitted unless resubmission policy allows;
- time window;
- answer ownership.

Persist submission atomically.

## 13. Suspicious event tracking

Business wording:
**Suspicious Events**, not "AI catches cheaters."

Example event types:
- `TAB_BLUR`
- `WINDOW_FOCUS_LOST`
- `FULLSCREEN_EXIT`
- `PAGE_LEAVE`
- `DISCONNECTED`
- `RECONNECTED`
- `RELOAD`

Possible event data:
- occurred_at;
- client timestamp;
- server received timestamp;
- session/student;
- duration when measurable;
- metadata;
- sequence number.

Do not auto-fail or auto-punish a student from these events.

Teacher UI may show:
- count by type;
- timeline;
- "Requires review" heuristic.

Heuristic must be labeled as heuristic.

## 14. Scoring

MVP objective scoring:
- single-choice;
- true/false.

Per answer:
- correct/incorrect;
- earned score;
- question weight.

Store enough information to recompute if scoring configuration changes before final release.

## 15. Post-test analytics

### Test-level

Show:
- number assigned;
- joined;
- submitted;
- average;
- distribution;
- question correctness rate;
- hardest questions.

### Class-level knowledge analytics

Aggregate by knowledge unit.

Example:
- Internet basics: 84%
- WWW: 76%
- Browser: 63%
- Search Engine: 41%

### Student-level

Show:
- score;
- correct/incorrect questions;
- mastery evidence by knowledge unit;
- suspicious event summary;
- strengths;
- areas needing improvement;
- AI-generated explanation based on facts.

## 16. AI analysis

AI should receive prepared facts such as:

```json
{
  "classSummary": {...},
  "knowledgeUnitStats": [...],
  "questionStats": [...],
  "studentStats": [...]
}
```

AI then explains patterns.

Do not ask the model to infer class statistics from raw answer logs when SQL/application logic can compute them exactly.

## 17. Result release

Teacher should control whether/when students can see:
- total score;
- correct answer;
- explanation;
- class comparison if ever supported.

Avoid exposing another student's identifiable results.

## 18. Optional assessment import

Keep behind a later milestone unless trivial.

If implemented:
`Upload → Parse → Draft Questions → Teacher Review → Knowledge Mapping → Publish`

Imported content must enter the same normalized Question model as AI/manual questions.
