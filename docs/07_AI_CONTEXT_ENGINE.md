# 07 — AI Context Engine and Hybrid Retrieval Architecture

## 1. Core decision

EduPath should not implement "RAG everywhere."

Use a **Context-Aware AI architecture** that combines:

1. **Structured application data**
2. **Current application/UI context**
3. **Approved unstructured knowledge via RAG**
4. **Task-specific policy/prompt**
5. **LLM/provider**

Conceptual architecture:

```text
User Action
   |
   v
AI Context Engine
   |------ Structured Data Adapter ------> Relational DB
   |------ Knowledge Retriever ----------> Vector/RAG layer
   |------ App Context ------------------> Current screen/session/entity
   |------ Policy/Prompt Registry
   |
   v
LLM Provider
   |
   v
Schema Validation / Safety / Provenance
   |
   v
Application Feature
```

## 2. Why not embed everything

Examples of data that should usually stay structured:
- student identity;
- class membership;
- test;
- score;
- answer correctness;
- question statistics;
- progress;
- teacher comment metadata;
- learning-path state.

For questions such as:
> "How many students in class 6A got Q7 wrong?"

Use SQL/application logic.

Vector similarity is not a replacement for exact data querying.

## 3. What belongs in RAG

Good candidates:
- textbook pages;
- curriculum text;
- approved teacher materials;
- reference explanations;
- approved question-bank explanations.

These are unstructured/semantic knowledge sources.

## 4. Application context

UI refinement20/10/2026: practice assistant uses “mình” for itself and “bạn” for the learner. Each chat turn carries the active question ID and display number captured when sent, as well as the assessment/lesson scope when connected to a provider. Switching questions updates the active context without reassigning old messages to the new question. The current FE chat is a labeled local demonstration, not a live grounded AI integration; it must not be described as evidence of RAG quality or student mastery. Official test sessions continue to block learning assistance.

Application context is often more important than another retrieval query.

Examples:
- current user;
- current role;
- current school;
- current class;
- current subject;
- current lesson;
- current assessment;
- current student;
- current learning-path step;
- active test status.

This context should be passed explicitly from application state/domain resolution.

Do not ask the LLM to infer it from user text when the application already knows it.

## 5. Task routing

The Context Engine should classify by known feature/task, not by an unconstrained agent if avoidable.

Examples:

### `LEARNING_EXPLANATION`
Needs:
- app context;
- RAG;
- maybe student's own mastery.

### `ASSESSMENT_GENERATION`
Needs:
- teacher config;
- RAG in selected scope;
- curriculum metadata.

### `CLASS_ANALYSIS`
Needs:
- structured SQL analytics;
- optional RAG only to explain knowledge concepts.

### `STUDENT_ANALYSIS`
Needs:
- structured student evidence;
- optional teacher comments;
- curriculum metadata.

### `LEARNING_PATH_PROPOSAL`
Needs:
- mastery gaps;
- student evidence;
- curriculum graph;
- available lesson references;
- optional RAG for learning-resource grounding.

### `PARENT_SUMMARY`
Needs:
- filtered structured facts;
- parent-visible teacher comments;
- generally no vector retrieval unless explaining a topic.

## 6. Retrieval decision table

| Task | SQL/Structured | App Context | RAG | Teacher Review |
|---|---:|---:|---:|---:|
| Explain lesson | optional | ✅ | ✅ | no |
| Generate assessment | config | ✅ | ✅ | ✅ mandatory |
| Class analysis | ✅ | ✅ | optional | teacher consumes |
| Student analysis | ✅ | ✅ | optional | recommended |
| Personalized path | ✅ | ✅ | optional/✅ | ✅ mandatory before assignment |
| Parent summary | ✅ | ✅ | usually no | optional policy |
| Suspicious-event summary | ✅ | ✅ | no | ✅ interpretation by teacher |

## 7. Context assembly

Recommended internal structure:

```json
{
  "task": "ASSESSMENT_GENERATION",
  "actor": {
    "userId": "...",
    "role": "TEACHER",
    "schoolId": "..."
  },
  "appContext": {
    "gradeId": "...",
    "subjectId": "...",
    "classId": "...",
    "chapterIds": ["..."],
    "lessonIds": ["..."]
  },
  "structuredFacts": {
    "questionCount": 20,
    "difficultyDistribution": {
      "EASY": 0.3,
      "MEDIUM": 0.5,
      "HARD": 0.2
    }
  },
  "retrievedKnowledge": [
    {
      "sourceId": "...",
      "versionId": "...",
      "chunkId": "...",
      "page": 12,
      "text": "..."
    }
  ],
  "policy": {
    "language": "vi",
    "mustStayInScope": true,
    "teacherReviewRequired": true
  }
}
```

## 8. Context boundaries

The Context Engine must enforce:
- same school;
- authorized subject;
- authorized student/class;
- published knowledge only;
- minimum necessary student data;
- no cross-student leakage.

## 9. Prompt design

Prompts should be task-specific.

Avoid one giant system prompt for every feature.

Recommended prompt layers:

1. global safety/product policy;
2. task policy;
3. structured facts;
4. retrieved evidence;
5. user request;
6. output schema.

## 10. Structured outputs

For code-consumed AI outputs, require JSON/schema-based output where provider capability allows.

Validate output before persistence.

If invalid:
- retry with bounded attempts;
- fail gracefully;
- never silently persist malformed fields.

## 11. Provenance

Each AI artifact should record:
- task type;
- model/provider;
- prompt/policy version;
- knowledge source ids/chunk ids used;
- structured entity ids referenced;
- creation time;
- actor/request initiator;
- whether human-reviewed;
- final accepted/rejected state where relevant.

## 12. AI artifact categories

Suggested:
- `LEARNING_EXPLANATION`
- `GENERATED_QUESTION`
- `CLASS_ANALYSIS`
- `STUDENT_ANALYSIS`
- `LEARNING_PATH_PROPOSAL`
- `PARENT_SUMMARY`
- `PRACTICE_GENERATION`

## 13. Hallucination control

Use multiple layers:

1. tight authorization;
2. task-specific context;
3. filtered retrieval;
4. source provenance;
5. explicit prompt rule not to invent missing facts;
6. structured output validation;
7. deterministic computation outside AI;
8. human review for high-impact academic output.

## 14. AI failure handling

If AI provider is unavailable:
- normal non-AI application data should still load;
- teacher should not lose drafts;
- show retryable error;
- do not publish empty/partial AI-generated content;
- let teacher continue manually where possible.

## 15. Provider abstraction

Use an interface such as:

```text
AIProvider.generateStructured(...)
AIProvider.generateText(...)
AIProvider.embed(...)
```

or separate generation and embedding providers.

Do not spread provider SDK calls across controllers/components.

## 16. Retrieval abstraction

Use an interface such as:

```text
KnowledgeRetriever.search(query, filters, topK)
```

This allows vector-store changes without rewriting business logic.

## 17. Anti-cheat is not an AI use case by default

Basic suspicious event capture is deterministic browser/session telemetry.

Do not add LLMs to classify cheating unless a future validated business need exists.

For MVP:
- collect events;
- summarize;
- teacher reviews.

## 18. Privacy/minimization

Before calling an external model:
- remove data not needed for the task;
- avoid full student records;
- avoid other students' identifiers;
- prefer internal ids or minimal labels;
- follow repository/security policy.

## 19. Recommended business-facing wording

Instead of saying:
> "EduPath uses RAG."

Prefer:
> "EduPath uses context-aware AI that combines structured learning data with retrieval from school-approved knowledge."

This better describes the actual product.


## Pilot retrieval update (22/10/2026)
See [47_AI_FEATURE_INTEGRATION.md](47_AI_FEATURE_INTEGRATION.md). Without Gemini credentials the bounded retrieval adapter uses PostgreSQL text ranking within published school/course/lesson sources. With Gemini configured it retains model-matched vector retrieval. This pilot choice does not solve scanned-PDF ingestion or certify retrieval quality.

## Local tutor refinement — 24/10/2026

Owner authorized docs59 implementation on QA only. Prompt registry v5 preserves approved-source boundaries while allowing arithmetic reasoning and familiar examples within the current lesson. It separates source facts from the assistant's explanation, avoids repeated SGK attribution and unsupported claims about textbook instructions, and solves only the exercise currently discussed. Citation ids remain validated server-side and shown in the existing source footer. No real-provider quality claim follows from this prompt change.

Conversation context now includes at most six recent turns in the exact existing user/school/subject/grade/lesson/conversation/delivery/question/section scope, ordered chronologically. Each answer sent as history is capped at 3,000 characters; messages remain capped at 1,500. Stored turns are not truncated or migrated. This retains the earlier exercise during a short "don't understand → why → challenge source → solution" exchange without sending the full conversation. Permission, active-test lock, source publication, guidance-before-solution and spending gates remain in force.
