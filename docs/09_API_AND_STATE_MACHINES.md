# 09 — API Shape and State Machines

Local practice/exam update26/10 (docs74): DeliverQuiz accepts1–50 distinct authorized classes and creates independent snapshots atomically. `GET /api/deliveries/{id}/report?mode=STUDY|SELF_TEST` is owner-teacher scoped and reads the latest completed attempt per mode against the current roster; missing attempts remain null. Questions permit2–26 choices; `correctAnswers` identifies multiple-choice. Student question payloads return only `multiple`, never the key. Exam save accepts `selectedChoices` for multi-choice; legacy `choice` is unchanged. Quiz/practice submit accepts `selections: {questionId: number[]}` alongside legacy `answers`; each question must use its matching shape. Exact-set grading, shuffle translation and clear/revision are enforced server-side.

26/10 owner decision supersedes the24/10 report visibility in docs68: GET `/api/sessions/{id}` and its SSE stream return aggregate counts and automatic-part score to the joined student immediately after submission. Until explicit teacher permission, `result.questions`, `questions` and `answers` are empty and `review` is absent. Publication (`release`) does not open answer review. A scoped teacher may call `allow-review` (classroom action `ALLOW_REVIEW`) only after COMPLETED; then the student's own delivered-order outcomes, submitted choices, correct choices and explanations become visible. Action is audited and idempotent. No gradebook entry is created by viewing or allowing review; official score publication remains separate.

Practice runs (migration023): POST `/api/practice-runs` starts STUDY or SELF_TEST with a student/requestId idempotency key; only one active run per student. GET `/api/practice-runs/current` supports recovering the unfinished state after reload; no answer draft is persisted. POST `/{id}/abandon` creates no attempt/result and is idempotent. POST `/{id}/check` returns correctness only for a scoped active STUDY run, never SELF_TEST or an active official exam. Quiz submit includes `runId`; SELF_TEST permits unanswered questions, rejects foreign/invalid choices and stores mode in submitted history. STUDY requires all questions. AI endpoints are blocked server-side during active SELF_TEST. Completed history can be reviewed after submission; question material in practice history is suppressed while taking SELF_TEST or an official exam. Abandoned/active runs do not replace latest completed results.

Explanation flow (migration024): teacher POST `/api/question-explanations/draft` validates role/course/unit/question and returns an editable AI draft; it does not overwrite a saved question or require an explanation to save. Student POST `/api/practice-runs/{id}/explanation` requires own active STUDY run and delivery access, prefers the approved teacher explanation, otherwise reuses/generates the scoped common explanation. The response records the opened explanation in that run; `/api/assistant` with deliveryId/questionId requires that record before accepting follow-up chat. SELF_TEST and an active official exam block access even to a cached/teacher explanation. Standalone self-study chat keeps its existing flow. Budget/request-slot/account attribution remain in the existing AI orchestration; no automatic generation on render, choice change or cache miss until the student requests explanation. Personal follow-up chat is outside the shared cache.

23/10 local class-setup patch (not deployed): POST `/api/setup/class` optionally accepts `subjects: string[]` (max40, unique, same-school catalog). Omission preserves current subjects. Draft saves only the draft; confirmation atomically applies subjects/qualified teachers, audits curriculum changes and refreshes affected student sessions, retaining existing Admin/year/exam/revision gates. READY classes require staffOnly and retain enrollment. Account handover re-export does not retrieve or reset passwords. See [58](58_CLASS_SETUP_AND_HANDOVER.md).

23/10 section workspace: PUT `/api/curriculum-lessons/{id}/editors` assigns/removes an individual author (Admin/Subject Head only). GET `/api/knowledge/{id}/pages` reads physical page inventory; GET `/pages/{page}/image` renders a private bounded preview with authorization, without AI. PUT `/api/lesson-sections/{id}/pages` saves many-to-many selections with expected section revision. Draft/submitted/published boundaries apply; published selections require a new source revision before modification. See [49](49_SECTION_CARDS_AND_LESSON_ASSIGNMENTS.md).

Knowledge workspace (migration 017): GET `/api/knowledge-workspace`, PUT `/api/knowledge-permissions`, POST/PUT `/api/curriculum-chapters[/{id}]` and `/api/curriculum-lessons[/{id}]`. PDF upload creates DRAFT without paid processing; PUT `/api/knowledge/{id}/pages` requires current revision, POST `/extract-text` explicitly extracts native PDF text, POST `/revision` clones a published document into a separate draft. POST `/{id}/submit` moves READY_FOR_REVIEW → SUBMITTED; `/reject` requires a note and returns to READY_FOR_REVIEW; `/publish` requires Admin or explicit reviewer and atomically replaces only this document's previous version. Published content is immutable; `/archive` removes it from retrieval. All rights are checked server-side by school/subject/grade. See [48](48_SUBJECT_KNOWLEDGE_WORKSPACE.md).

22/10: [45_LATE_ADMISSION_AND_STUDENT_EXAM_UX.md](45_LATE_ADMISSION_AND_STUDENT_EXAM_UX.md) supersedes blanket late-entry denial: teacher-approved late admission shares the existing deadline; pending applicants cannot access questions. New admission/status endpoints and acceptance are documented there.

Security correction: POST /api/admin/years/{id}/{action} supports Admin-only open (PREPARING → ACTIVE) and close (→ CLOSED), with audit. Closing rejects unresolved exams; CLOSED/past years reject academic/structural writes. Identity, approved knowledge and historical reads remain independent. See 41_SECURITY_REMEDIATION.md.

21/10/2026: the manual one-class subset now has Go route implementations with passing PostgreSQL integration tests (document 38); the complete classroom browser flow remains pending: `GET/POST /api/decks`, `GET/POST /api/deliveries`, `POST /api/deliveries/{id}/close`, `GET/POST /api/quiz-attempts`, `GET/POST /api/test-plans`, `POST /api/test-plans/{id}/rooms/{room}` (OPEN/START/CLOSE/CANCEL/RELEASE), and `DELETE /api/sessions/{id}/answers/{question}` with a revision. Practice submit requires a stable per-attempt `requestId`; a retry returns the original result, while reuse with different answers fails. This does not implement RANDOM/MANUAL variants, multiple classes, synthetic actors or demo reset in real APIs. See document 37 for boundaries and unverified states.

School setup FE update20/10: [32_SCHOOL_SETUP_FE_HANDOFF.md](32_SCHOOL_SETUP_FE_HANDOFF.md) records profile import, explicit eligibility, enrollment confirmation, staffing and one-time account handover. New `/setup/*` commands remain isolated in-memory operations, not finalized Go endpoints or server-enforced state machines. Backend tasks B0–B6 remain pending.

FE-first update 20/10/2026: document [29](29_TEST_WORKSPACE_FE_FIRST.md) records the multi-class administration workflow and variant assignment. Prototype-only `/test-plans` calls are in-memory adapter operations, not Go endpoints or finalized API contracts. Server lifecycle, transaction, timing and audit requirements below remain authoritative for real execution.

This document provides implementation guidance. If the repository already has GraphQL/RPC conventions, preserve them rather than forcing REST.

## 1. General API principles

- authorization server-side;
- idempotency for sensitive repeated actions;
- explicit state transitions;
- pagination for lists;
- validation errors with field detail;
- correlation/request id for AI/background processing;
- never return cross-school data.

The confirmed 2026-10-16 LMS extension and its concrete endpoint/state boundaries are in `19_LIFELONG_LMS_WORKFLOWS.md`: temporary credential → mandatory first password change; bank DRAFT → READY → ARCHIVED with immutable versions; practice open → submitted snapshot; grade draft → teacher-published with audited revision corrections. These workflows do not bypass existing exam-release or learning-path approval boundaries.

## 2. Possible REST-style resource groups

### Auth/User
- `GET /me`
- `GET /users`
- `POST /users`
- `PATCH /users/:id`
- `POST /role-assignments`

### School structure
- `/academic-years`
- `/grades`
- `/classes`
- `/subjects`
- `/teaching-assignments`
- `/enrollments`

### Knowledge
- `POST /knowledge-sources`
- `POST /knowledge-sources/:id/versions`
- `POST /knowledge-versions/:id/process`
- `GET /knowledge-versions/:id/status`
- `POST /knowledge-versions/:id/publish`
- `POST /knowledge-versions/:id/archive`
- `GET /knowledge-sources?...`

### Curriculum
- `GET /subjects/:id/curriculum`
- `GET /curriculum-nodes/:id`
- `GET /curriculum-nodes/:id/progress`

### AI Learning Assistant
- `POST /ai/learning-assistant/messages`
or feature-scoped equivalent.

Request should include current curriculum context id, not arbitrary client-claimed authorization scope only.

### Assessment
- `POST /assessments`
- `PATCH /assessments/:id`
- `POST /assessments/:id/generate-questions`
- `POST /assessments/:id/questions`
- `PATCH /questions/:id`
- `POST /assessments/:id/publish`

### Test session
- `POST /assessments/:id/sessions`
- `POST /test-sessions/:id/open-waiting-room`
- `POST /test-sessions/:id/join`
- `POST /test-sessions/:id/start`
- `PUT /test-sessions/:id/answers/:questionId`
- `POST /test-sessions/:id/events`
- `POST /test-sessions/:id/submit`
- `POST /test-sessions/:id/close`
- `GET /test-sessions/:id/teacher-dashboard`

### Results/analytics
- `GET /test-sessions/:id/analytics`
- `GET /students/:id/subjects/:subjectId/mastery`
- `GET /students/:id/results`

### Personalized path
- `POST /students/:id/subjects/:subjectId/learning-path-proposals`
- `PATCH /learning-paths/:id`
- `POST /learning-paths/:id/approve`
- `POST /learning-paths/:id/reject`
- `POST /learning-paths/:id/assign`
- `POST /learning-path-items/:id/complete`

### Parent
- `GET /parent/children`
- `GET /parent/children/:studentId/progress`
- `GET /parent/children/:studentId/summary`

## 3. Do not trust client scope

Example:
client sends:
```json
{"subjectId":"MATH"}
```

Backend must verify the logged-in teacher is assigned to that subject/class.

Same for:
- student id;
- class id;
- knowledge source;
- session;
- parent-child link.

## 4. Knowledge state transitions

Allowed:

- `DRAFT → UPLOADED`
- `UPLOADED → PROCESSING`
- `PROCESSING → READY_FOR_REVIEW`
- `PROCESSING → PROCESSING_FAILED`
- `PROCESSING_FAILED → PROCESSING`
- `READY_FOR_REVIEW → PUBLISHED`
- `PUBLISHED → ARCHIVED`

Forbidden examples:
- `DRAFT → PUBLISHED`
- `PROCESSING_FAILED → PUBLISHED`

Publish requirements:
- authorized Subject Head;
- processing succeeded;
- required metadata complete.

## 5. Assessment state transitions

Recommended:
- `DRAFT → REVIEW_READY`
- `REVIEW_READY → PUBLISHED`
- `PUBLISHED → ARCHIVED`

AI generation is an operation on a draft; it should not imply publication.

Published assessments should use version-safe editing:
- clone/new version for major changes if a session already exists.

## 6. Test Session state transitions

- `CREATED → WAITING_ROOM`
- `WAITING_ROOM → IN_PROGRESS`
- `IN_PROGRESS → CLOSED`
- `CLOSED → GRADING`
- `GRADING → COMPLETED`

Cancellation:
- `CREATED → CANCELLED`
- `WAITING_ROOM → CANCELLED`
- maybe `IN_PROGRESS → CANCELLED` only with explicit recovery policy.

Start must be an atomic backend transition.

## 7. Participant states

Possible:
- `NOT_JOINED`
- `JOINED_WAITING`
- `IN_PROGRESS`
- `SUBMITTED`
- `DISCONNECTED`
- `RECONNECTED`
- `EXPIRED`

Keep participant connectivity separate from final academic submission where practical.

## 8. Learning Path state transitions

- `AI_PROPOSED → TEACHER_REVIEW`
- `TEACHER_REVIEW → ASSIGNED`
- `TEACHER_REVIEW → REJECTED`
- `ASSIGNED → IN_PROGRESS`
- `IN_PROGRESS → REASSESSMENT`
- `REASSESSMENT → COMPLETED`

Teacher edits may occur in `TEACHER_REVIEW`.

## 9. Idempotency-sensitive operations

Protect against duplicate:
- assessment question generation job submission;
- knowledge processing job;
- session start;
- final test submission;
- result release;
- learning path assignment.

Use an idempotency key or state+transaction guard depending on architecture.

## 10. Realtime needs

Waiting room and live teacher dashboard benefit from:
- WebSocket;
- SSE;
- real-time database subscriptions;
- polling as fallback.

Events:
- student joined;
- student left/disconnected;
- session started;
- submission completed;
- suspicious event arrived.

The business requirement is real-time-ish visibility; exact transport is a technical decision.

## 11. Background jobs

Good candidates:
- document extraction;
- embedding;
- large AI generation;
- post-test analytics if expensive;
- parent summary generation.

Job record should track:
- id;
- type;
- status;
- progress if meaningful;
- attempts;
- error;
- created/started/finished timestamps.

## 12. Error taxonomy

Examples:
- `FORBIDDEN_SCOPE`
- `INVALID_STATE_TRANSITION`
- `KNOWLEDGE_NOT_PUBLISHED`
- `AI_PROVIDER_UNAVAILABLE`
- `AI_OUTPUT_INVALID`
- `SESSION_NOT_STARTED`
- `SESSION_ALREADY_SUBMITTED`
- `SESSION_EXPIRED`
- `PARENT_LINK_REQUIRED`

Use stable machine-readable codes plus human-readable messages.


## AI integration checkpoint (22/10/2026)

School administration addition (23/10): `PUT /api/admin/classes/{id}/homeroom` accepts `teacherId` (empty to clear). Admin only, class-year not closed/past, active same-school teacher assigned to that class, one homeroom per teacher/year; audits `CLASS_HOMEROOM_ASSIGNED`. [51](51_PILOT_SCHOOL_SETUP.md) records the narrowly scoped owner-authorized demo activation exception; the general first-login gate remains enforced for other accounts.

POST /api/assistant accepts lessonId or deliveryId/questionId, message, optional conversationId and mode HINT/SOLUTION. The server resolves activity permissions and requires a successful prior turn before SOLUTION. It returns conversationId/solutionUnlocked with answer/sources. Active official exams remain blocked. POST /api/ai-feedback accepts studentId and optional attemptId; facts are server-owned, unchanged evidence can reuse cached output, teacher feedback stays a draft until POST /api/comments (optional artifactId) with visibility. No automatic retry or publication. See document 47.


## Thu bài theo phiên —26/10/2026

### Phân bổ điểm thập phân

`POST /api/decks` nhận scoringMode WEIGHTED/POINTS_10. Mode bỏ trống trên bản mới là WEIGHTED cho API cũ; trên bản đang có giữ mode cũ. POINTS_10 chỉ cho TEST và không hạ về WEIGHTED. weight nhận0,0001–100, tối đa4chữ số; bản reviewedPOINTS_10 yêu cầu tổng chính xác10. Bản nháp thiếu điểm được lưu để tiếp tục chỉnh. Mở phiên tái kiểm tra tổng/scoped source và chụp điểm vào questions riêng của assessment. GET/submit/result giữ số thập phân; kết quả cũ không được tính lại bởi migration026.

### AI giải thích khi xem lại lượt ôn đã nộp

Endpoint `/practice-runs/{id}/explanation` chấp nhận own ACTIVE/STUDY hoặc SUBMITTED(cảSTUDY/SELF_TEST). Lượt bỏ dở và lượt SELF_TEST đang làm vẫn bị từ chối. Lượt đã nộp có thể xem lại dù delivery ngừng nhận lượt mới, trong phạm vi lớp/môn còn được phép. Ưu tiên teacher text/cache, model chỉ theo thao tác mở giải thích; kiểm tra khóa assessment trước và sau chuẩn bị lời giải. Quiz-attempts trả runId để mở đúng lượt; legacy không có run giữ xem lời giáo viên như trước.

Follow-up nhận runId, phải có explanation đã mở trong đúng own run/delivery/question. UI có thể hiển thị ngay lời giáo viên trong kết quả nhưng chỉ ghi trạng thái mở khi học sinh bấm hỏi thêm; không gọi model khi render. Khóa official/SELF_TEST đang làm áp dụng cả lịch sử cũ. Không dùng lời giải đã mở ở run khác để vượt gate của run đang chọn.

- `POST /api/test-plans/{id}/rooms/{room}` action `COLLECT`, `studentIds`1–200 phần tử duy nhất: giáo viên sở hữu/còn phân công, phiên IN_PROGRESS còn giờ, tất cả đã vào đúng phiên. Transaction khóa phiên, xác thực toàn nhóm trước chấm; thu lặp không chấm lại, giữ nguyên phiên và học sinh khác. Audit lưu danh sách và lý do TEACHER_COLLECTED.
- Config tạo phiên `autoCollectAfter`:0(mặc định tắt),3hoặc5. Không cập nhật chính sách các phiên đã có. GET session trả quy tắc cho phòng chờ, dashboard trả autoCollectAfter.
- Event TAB_BLUR/WINDOW_FOCUS_LOST/PAGE_LEAVE mở một lần rời màn hình; FOCUS_RETURN kết thúc lần đó. Event ID lặp không tính lại; nhiều loại sự kiện trong cùng lần rời chỉ tăng một lần. Fullscreen/mất mạng giữ là bằng chứng riêng. Mốc thời gian client không quyết định thu bài. Đủ ngưỡng thì chấm đáp án đã lưu, khóa sửa, audit TEST_RULE_COLLECTED; không tự kết luận vi phạm hay áp điểm0.

## Word question import — 24/10/2026

### Structured responses —26/10/2026

Question.kind CHOICE(default)/TRUE_FALSE/SHORT_ANSWER/MATCHING/ESSAY; fields/key theo docs75. ESSAY chỉ TEST, text thuần/rubric tùy chọn và chấm tay ở028. Student taking payload dùng allowlist, không có statement.correct/acceptedAnswers/correctMatches/rubric. Teacher/review chỉ nhận key trong phạm vi được phép.

`GET /api/sessions/{id}/grading` trả bàn chấm cho giáo viên sở hữu. `PUT /api/sessions/{id}/essay-grades/{student}/{question}` nhận score bắt buộc/kể cả0, comment, revision, suggestionId tùy chọn; lưu điểm/mastery/audit atomically, không cho sửa sau công bố. `POST /api/sessions/{id}/essay-suggestions/{student}/{question}` chỉ tạo nháp có artifact, không lưu điểm; cần rubric và phiên đã thu. Artifact gắn bài/câu/giáo viên/revision và kiểm lại khi lưu. Điểm còn chờ giữNULL, đóng phiên→GRADING→chấm đủ→COMPLETED; RELEASE và ALLOW_REVIEW vẫn riêng.

`PUT /api/sessions/{id}/answers/{question}` nhận response{statements?,matches?,text?} cho dạng mới, cùng revision của choice. Không trộn choice/selectedChoices với response. Clear tạo revision tombstone cho cả response. Storage canonical, GET dịch lại chỉ số matching theo bản đề học sinh. Null/thừa trường/sai kiểu/IDlạ/indexngoài miền bị chặn; false là trả lời. Submit dùng bản lưu, chấm partial từng ý/cặp. Result trả partial_count, chỉ số tổng quan và điểm; câu/key tiếp tục ẩn trước ALLOW_REVIEW.

`POST /api/quiz-attempts` nhận thêm responses map questionId→response; retry cùng request không được đổi responses. STUDY yêu cầu đủ ý/cặp/text, SELF_TEST cho bỏ trống/thiếu ý; cả hai lưu partialCount riêng. Check nhận response chỉ STUDY, trả correct/partial/earned/possible mà không đưa key. Word mẫu hỗ trợ nhãn dạng tường minh và [Điểm:…]; server vẫn validate toàn bộ nội dung và teacher review.

- `POST /api/word-questions/enrich`: scoped teacher; `{classId, lessonId, questions}` (1–20). Explicit budgeted AI call proposes only unitId/difficulty/explanation. Original question/choices/correct answer remain teacher-owned. No mandatory textbook retrieval for this specific owner-approved task. No automatic approval or retry.
- `POST /api/bank/import-word`: scoped teacher; `{importId, classId, purpose, questions}`. One transaction validates every unit/question then inserts DRAFT bank versions, audited as `BANK_WORD_IMPORTED`. Stable import ID makes identical retries safe; changed content under the same IDs returns409. Existing review/publication endpoints remain authoritative.
- No schema migration. Student AI no longer has a ten-turn demo ceiling; cost ledger, in-flight limits, permissions and official-test lock still apply.
- Production demo reset is a manual maintenance operation, outside API/CI/migrations. See docs62 for guards, preservation and approval/backup requirements.

Owner correction28/10/2026: Ôn luyện không dùng điểm/trọng số/quy đổi điểm để báo kết quả. Chỉ tổng hợp số câu đúng, sai và chưa trả lời; câu nhiều ý/ghép nối chỉ đúng khi đúng toàn bộ, có trả lời nhưng chưa đúng hết thuộc số câu sai. Giữ so sánh từng ý/cặp và giải thích để học lại; không cộng điểm phần trong ôn luyện. Kiểm tra chính thức vẫn giữ chấm điểm/partial hiện hữu. Trường legacy score của quiz_attempts là số câu đúng, không phải điểm, giữ tương thích dữ liệu cũ; bổ sung correctCount/wrongCount/unansweredCount ở API. Không migration/reset dữ liệu. Practice check bỏ earned/possible, chỉ phản hồi trạng thái. AI nhận xét ôn luyện chỉ nhận số lượng câu và không được quy đổi thành điểm. Thay thế phần practice của hợp đồng trước, không đổi official exam.

Owner28/10 AI essay: gợi ý điểm chỉ bội số0,5 từ0 đến điểm tối đa, server từ chối điểm sai bước thay vì tự làm tròn. Context v2 phân biệt teacherReferenceAnswer (lưu tương thích trong rubric) với studentAnswer, yêu cầu đối chiếu ngữ nghĩa và giải thích ý đúng/thiếu/sai cùng cách phân bổ điểm nếu là đề xuất AI. Hash policy mới không dùng lại artifact v1. Không đổi quyền giáo viên, bước lưu/công bố hoặc độ chính xác điểm thủ công. Xem docs75.

28/10 gradebook integration (docs74 checkpoint24): grade_entries.category is nullable for historical entries, new UI explicitly selects REGULAR/MIDTERM/FINAL for manual/import/session recording. Never infer category from title or a test score. Unclassified historical published entries stay visible in subject details, but cannot publish a new unclassified draft. Changing published metadata still requires reason/revision/audit. GET /api/report-card?studentId=... reuses own-student/linked-parent authorization and returns published entries plus the enrollment/class-subject catalog across years, including subjects without grades. A grade of0 is present; missing grades stay absent. Owner explicitly deferred the TBM policy; show an em dash until the formula, completeness and rounding rules are supplied. Session recording is idempotent only for the same semester/category; conflicts require teacher review in the gradebook.

29/10 classroom action SET_COLLECTION_RULE uses existing POST /api/test-plans/{id}/rooms/{room} with value as an integer string. Only the assigned owning teacher in school/course/class scope may update; accepted values0(off) or positive signed32-bit integer. A transaction locks the test_session, checks CREATED/WAITING_ROOM, updates auto_collect_after and audits SESSION_COLLECTION_RULE_CHANGED. START locks the same row; running/finished/cancelled rules cannot change. Student events continue recording when off; blur/visibility duplicates share one screen-away episode and only the student's own saved answers are collected on reaching the threshold. New UI creation sends0; legacy API creation remains compatible with valid values. No plan-wide update or reset.
