# 00 — Project Context

## 1. Background

EduPath AI is a proposed AI-enabled education product for lower-secondary schools. The MVP is intentionally narrow in data coverage but should demonstrate a complete learning-value flow rather than a collection of disconnected AI demos.

The product was framed for an education innovation context where practical classroom/school deployment and responsible AI use are important. The working product direction emphasizes:

- self-learning;
- assessment;
- learning-gap analysis;
- personalized improvement;
- teacher oversight;
- parent visibility;
- school-level extensibility.

## 2. Core problem

A score is a result at one point in time. It does not fully answer:

- What knowledge has the student actually mastered?
- What concepts are still weak?
- What should the student review first?
- Is the student improving after remediation?
- What does the teacher need to revisit with the whole class?
- What should parents understand beyond a final score?

Teachers also face scale problems: reviewing many students, identifying error patterns, producing remediation content, and writing understandable feedback take significant time.

Parents often see outcomes but not the learning process.

Students may want to self-study but do not always know:
- where to start;
- what sequence to follow;
- what to review;
- what to do when they do not understand a concept.

## 3. Product thesis

EduPath turns learning data into an understandable path.

The product should answer:

> "Học sinh đang ở đâu, cần cải thiện gì và nên đi tiếp như thế nào?"

The core loop is:

1. Student learns from an organized subject map.
2. Student receives support from an AI Learning Assistant grounded in approved knowledge.
3. Teacher creates and runs an assessment.
4. System captures results by question and knowledge unit.
5. System analyzes individual and class-level gaps.
6. AI proposes a Personalized Improvement Path.
7. Teacher reviews/edits/approves the path.
8. Student follows the path with AI support and practice.
9. Student is reassessed.
10. Progress is tracked and summarized for teacher/student/parent.

## 4. MVP scope

### In scope

- One simulated THCS school.
- Grade 6.
- Informatics 6 as the primary subject.
- A limited number of chapters/lessons configured deeply enough to demonstrate the full loop.
- School structure and role-based access.
- Controlled knowledge base.
- Textbook ingestion and RAG.
- Curriculum/lesson map.
- AI Learning Assistant.
- Teacher assessment creation.
- AI-assisted question generation.
- Teacher review/edit/manual question creation.
- Test waiting room and live test session.
- Basic suspicious event tracking.
- Automatic scoring for supported objective question types.
- Post-test class and student analysis.
- Student Knowledge Profile.
- AI-proposed Personalized Improvement Path.
- Teacher approval/editing.
- Parent progress/communication view.
- AI-assisted explanatory comments based on real system data.

### Explicitly not required for MVP success

These may appear later or behind "Coming soon":

- all Grade 6–9 subjects;
- complete timetable;
- full school ERP/SIS functionality;
- advanced parent messaging;
- advanced proctoring;
- webcam monitoring;
- deterministic "cheating detection";
- complex exam file import;
- native mobile applications;
- enterprise integrations;
- advanced multi-school management;
- high-end analytics/BI;
- broad teacher material marketplace.

## 5. Product roles

The working actor model is:

- **Admin / School Admin**
- **Subject Head**
- **Subject Teacher**
- **Student**
- **Parent**
- **School Management / Principal view** may be represented by Admin analytics in MVP and separated later if needed.

## 6. Product principles

### 6.1 Human-in-the-loop

AI may:
- explain;
- propose;
- summarize;
- generate a draft;
- detect patterns;
- create practice material.

Teacher remains responsible for:
- approving assessment content;
- approving/adjusting personalized learning paths;
- interpreting suspicious events;
- making important academic judgments.

### 6.2 Controlled knowledge

Student-facing learning explanations and AI-generated assessments must be grounded in knowledge approved by the school/subject owner.

MVP source:
- Informatics 6 textbook.

Future sources:
- curriculum documents;
- teacher materials;
- reference materials;
- approved question banks.

### 6.3 Evidence first

AI-generated feedback must distinguish:
- **facts** from system data;
- **interpretation** from AI;
- **proposal** that may require teacher review.

### 6.4 Mastery, not just score

Questions should connect to one or more curriculum/knowledge units so a score can be decomposed into:
- lesson mastery;
- concept mastery;
- skill/cognitive level;
- improvement over time.

## 7. Primary demo story

A strong MVP demo should tell one coherent story:

1. Admin sets up Grade 6, class 6A, Informatics 6, teacher assignments.
2. Subject Head uploads and publishes the approved textbook.
3. System processes the book into retrievable knowledge.
4. Student opens the Informatics learning map and studies a lesson.
5. Student asks the AI Assistant a question; AI answers from approved knowledge.
6. Teacher creates a test for a selected range of lessons.
7. AI proposes questions within that range.
8. Teacher edits and approves them.
9. Students join a waiting room using a code.
10. Teacher sees participant names/count and starts the test.
11. The test records answers and suspicious session events.
12. Students submit; objective questions are scored.
13. Teacher sees class analytics and weak topics.
14. One student sees a detailed mastery view.
15. AI proposes an improvement path based on evidence.
16. Teacher approves/edits the path.
17. Student follows the path with AI help.
18. Parent sees understandable progress and improvement information.

This demo should feel like one product, not separate screens.
