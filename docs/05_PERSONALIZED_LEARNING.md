# 05 — Personalized Learning, Curriculum Path, and AI Assistant

**Confirmed refinement 22/10/2026:** [46_AI_PILOT_AND_STRUCTURED_SELF_STUDY_PLAN.md](46_AI_PILOT_AND_STRUCTURED_SELF_STUDY_PLAN.md). Free navigation across published lesson sections (no prerequisite section-completion locks); section-aware guidance may reveal worked solutions under application-controlled learning policy, followed by independent practice. Pilot prioritizes assessment/revision of Lesson 3 and advance self-study of Lesson 4. This is an approved plan, not a claim of completed implementation.

## 1. Two different "learning paths"

Do not merge these concepts.

### A. Curriculum Learning Path
The official/common subject map.

Example:
`Informatics 6 → Chapter → Lesson → Section`

All students in the subject broadly share this structure.

### B. Personalized Improvement Path
A student-specific remediation/improvement plan based on evidence.

Example:
`Review Lesson 4 → Practice concept X → Review Lesson 5 section 2 → Mini quiz → Reassessment`

The personalized path points into the curriculum, but is not the curriculum itself.

## 2. Curriculum Learning Path requirements

Student should be able to see:
- subject structure;
- current lesson;
- completed lessons;
- next available lesson;
- optional progress state.

Possible node types:
- subject;
- chapter;
- lesson;
- section;
- practice.

MVP can keep navigation simple.

## 3. Student Knowledge Profile

The system should maintain an explainable profile by knowledge unit.

Do not model it as a single opaque "AI ability score."

A mastery record may contain:
- `student_id`
- `knowledge_unit_id`
- `mastery_score` (0–100 or 0–1, if chosen)
- `evidence_count`
- `last_evidence_at`
- `confidence`
- `updated_at`
- optional breakdown by evidence source.

Evidence types:
- formal test;
- practice quiz;
- reassessment;
- lesson activity;
- teacher observation/comment.

## 4. Mastery calculation

The exact algorithm is an implementation decision, but requirements are:

- deterministic inputs are stored;
- score is explainable;
- recent evidence can be weighted if desired;
- a single wrong question should not necessarily overwrite all prior evidence;
- teacher can see why a concept is considered weak.

For MVP, a simple weighted rule is acceptable if documented.

Example:
- formal test: weight 1.0;
- reassessment: weight 1.0;
- practice: weight 0.5;
- lesson completion alone: not proof of mastery.

Do not pretend a sophisticated ML model exists unless actually implemented and validated.

## 5. Gap detection

A learning gap is derived from:
- low mastery;
- repeated wrong answers;
- poor performance on mapped questions;
- regression;
- teacher comments;
- incomplete prerequisite concepts.

Gap detection should first be structured/deterministic where possible.

AI can help prioritize/explain, but should not invent a gap unsupported by evidence.

## 6. Personalized Improvement Path flow

Recommended state flow:

`EVIDENCE_READY → AI_PROPOSED → TEACHER_REVIEW → ASSIGNED → IN_PROGRESS → REASSESSMENT → COMPLETED`

Teacher may reject a proposal:

`TEACHER_REVIEW → REJECTED`

Teacher may edit before assignment.

## 7. AI path proposal input

Prepared context may include:
- student id or pseudonymous label;
- grade/subject;
- weak knowledge units;
- mastery values;
- recent assessment errors;
- prior path history;
- teacher comments;
- curriculum prerequisites;
- available approved lesson/practice resources.

AI should not receive irrelevant personal data.

## 8. AI path proposal output

Use structured output.

Example:

```json
{
  "summary": "Student needs reinforcement in ...",
  "goals": [
    {"knowledgeUnitId":"KU_001","targetMastery":70}
  ],
  "steps": [
    {
      "order":1,
      "type":"REVIEW_LESSON",
      "curriculumNodeId":"LESSON_04",
      "reason":"..."
    },
    {
      "order":2,
      "type":"PRACTICE",
      "knowledgeUnitIds":["KU_001"],
      "questionCount":5,
      "difficulty":"EASY"
    },
    {
      "order":3,
      "type":"REASSESSMENT",
      "knowledgeUnitIds":["KU_001"]
    }
  ]
}
```

Every actionable step should reference a real curriculum/knowledge identifier when possible.

## 9. Teacher review

Teacher can:
- change order;
- remove step;
- add step;
- change target;
- assign due date;
- add note;
- approve;
- reject.

Persist:
- original AI proposal;
- final teacher-approved version;
- who changed it;
- timestamps.

This improves traceability and evaluation of AI usefulness.

## 10. Student experience

Student sees:
- why this path was assigned in understandable language;
- steps;
- progress;
- current step;
- teacher note;
- AI Assistant within the current learning context.

Avoid discouraging labels such as "weak student."

Prefer:
- "Nội dung cần củng cố"
- "Bước tiếp theo"
- "Tiến bộ"

## 11. AI Learning Assistant context

When student is inside a lesson or path step, the assistant context should include:

Structured app context:
- student authorization;
- grade;
- subject;
- current curriculum node;
- current learning-path step if any;
- optional weak knowledge units.

RAG context:
- published textbook chunks limited to current scope.

Optional structured evidence:
- only the student's own mastery/progress when useful.

Example question:
> "WWW khác Internet như thế nào?"

The system should already know the student is in:
`Informatics 6 → current lesson`

The student should not need to restate this.

## 12. Assistant capabilities

Within approved scope:
- explain more simply;
- give example;
- give analogy;
- ask a checking question;
- provide hint;
- create a small practice item;
- explain why an answer is wrong after allowed release.

## 13. Assistant guardrails

Do not:
- reveal unreleased test answers;
- answer active assessment questions in a way that undermines test integrity;
- retrieve another student's data;
- retrieve unpublished knowledge;
- invent school facts;
- treat model output as a grade.

During an active test, AI Assistant should be disabled or restricted according to test policy.

## 14. Reassessment

After path completion:
- assign targeted practice/reassessment;
- record new evidence;
- update mastery;
- compare before/after;
- surface progress.

The end goal is not "AI produced a plan"; it is "evidence shows whether the plan helped."

## 15. Progress narrative

AI may generate:
- student summary;
- teacher summary;
- parent summary.

Input must be structured facts.

Example factual input:
- mastery Search Engine: 42% → 71%;
- two practice sets completed;
- reassessment 8/10;
- teacher note.

AI converts facts into natural language without creating new facts.
