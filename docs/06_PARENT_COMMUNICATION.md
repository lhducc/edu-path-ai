# 06 — Parent Communication and Digital Progress Sheet

## 1. Product purpose

Parents should understand the learning process, not only see a number.

The parent experience is a lightweight "enhanced digital communication book" focused on:
- recent results;
- progress;
- strengths;
- areas to improve;
- teacher comments;
- current improvement path.

This is not a full parent-school messaging platform in MVP.

## 2. Parent-child linking

A Parent account must be explicitly linked to one or more students.

Never infer access from:
- matching surname;
- matching email domain;
- guessed relationship.

Store explicit relationship records.

## 3. Parent-visible data

Recommended:
- student name/basic school context;
- subject progress;
- released test results;
- mastery summary;
- trend over time;
- assigned Personalized Improvement Path status;
- teacher comments marked parent-visible;
- AI-generated plain-language summary.

## 4. Teacher-only vs parent-visible notes

Teacher comments should support visibility classification.

Example:
- `TEACHER_ONLY`
- `STUDENT_VISIBLE`
- `PARENT_VISIBLE`
- `STUDENT_AND_PARENT_VISIBLE`

Do not expose internal notes accidentally.

## 5. AI-generated parent comments

Pattern:

`Facts → Policy filter → AI wording → Optional teacher review → Parent view`

AI input may include:
- score trend;
- completion trend;
- mastery changes;
- current improvement targets;
- parent-visible teacher comments.

AI should produce:
- clear;
- non-technical;
- supportive;
- evidence-based wording.

## 6. What AI must not do

AI must not:
- invent classroom behavior;
- label a child as lazy, dishonest, inattentive, etc. without authorized evidence;
- diagnose a medical/psychological condition;
- make disciplinary decisions;
- expose suspicious-event raw logs unless product policy explicitly permits it;
- expose teacher-only comments.

## 7. Example summary pattern

Facts:
- test scores: 6.5 → 7.5 → 8.0;
- mastery improved in Internet and WWW;
- Search Engine remains below target;
- current assigned remediation includes Lesson 4 and Lesson 5 review.

AI can write:
- progress improved over recent assessments;
- strengths are becoming more stable;
- one named topic still needs reinforcement;
- school has assigned specific next steps.

The AI is describing facts, not generating facts.

## 8. Future extensions

Not MVP-critical:
- push notifications;
- parent acknowledgement;
- direct teacher-parent chat;
- attendance;
- timetable;
- school announcements;
- fee/payment modules.

Keep parent communication focused on the EduPath learning loop.
