# Nền demo tạo đề và kiểm tra — 23/10/2026

Owner explicitly authorized only three setup areas at localhost:5180: curriculum/knowledge for Lessons3–4, ten supplied Lesson3 bank questions plus real AI configuration for owner-operated generation, and the agreed two-class accounts. This supersedes the initially empty/AI-off checkpoint in doc52 for this environment only. No public deployment, synthetic test session, deck, answer or score was created.

## Prepared data

- School display name: Tiểu Học Và Trung Học Cơ Sở Cái Dầu. Academic year2026–2027, demo dates2026-09-01–2027-05-31.
- One bootstrap admin remains separate from the individual teaching account. Teacher/head teaches Informatics to6A4/6A7 and is homeroom teacher of6A4. Combined teacher/head uses one teacher workspace; no server roles were merged.
- Classes have32 and36 students. Only names/class from the already purpose-limited local roster were reused; original source hashes were verified. No DOB, original identifier, address, parent or score data was imported.
- Cohort K1; codes001–068 appended to K1, normalized lowercase in storage. Login name follows given name + previous-name initials + stable code. All68 student logins were verified against the correct class and subject.
- Owner-authorized demo exception: student password equals username and first-login gate disabled for these68 students. Teacher/admin retain strong passwords and are activated for the demo. The general first-login gate remains. The scoped operational change records70 audit entries and increments token versions; no passwords appear in audit.

## Curriculum and knowledge

Two chapters, two lessons, four section cards each, following doc50. Eight original one-page PDFs are uploaded once at lesson level. Printed pages13–16 and18–21 are mapped separately from PDF page1 and reused across sections.

Content was manually compiled and visually checked against all eight rendered pages; it is a curated text/figure/table representation, not a claim of full OCR transcription. Ambiguous visual details are explicitly left to the original PDF, rather than invented. Source authoring, submission and publication use existing scoped APIs and audit logs; publication is attributed to the bootstrap administrator as owner-requested setup, not a claim that the teacher personally reviewed it. All eight sources are PUBLISHED. No vision, OCR provider or embedding calls were made.

## Question bank and composition

The supplied local Word file has ten questions. Owner clarified that underlined answer letters are authoritative. OOXML `w:u` runs give **B A B D B A B C B C**; import preserves stems/options and these answers. Questions are READY, TEST purpose, attached to the teacher's6A4 bank and appropriate Lesson3 knowledge units. The composition flow copies selected content into a subject/grade deck, so the teacher can review and subsequently choose either assigned class. No pre-made assessment/deck/session was created.

Question7's electronic-circuit explanation comes from the supplied question, not a direct textbook quotation. Explanation text and difficulty tags were prepared during setup; final assessments still require teacher review.

Real composition now exposes Từ ngân hàng as well as AI hỗ trợ. The real nested bank response is adapted for the shared QuestionBrowser, retaining version identity and status. Lesson filters group units under the actual lesson instead of duplicate lesson labels. Flat preview records remain supported; the older management view still receives its original nested response. Preview-only Word import remains a known unsupported real-app operation and is not exposed as working.

## Real AI configuration

`deploy/compose.pilot-setup-ai.yml` and `scripts/start-pilot-ai.ps1` opt in to the existing private DeepSeek key without printing or tracking it. Model `deepseek-flash`; application cap **50000 microUSD = $0.05**, independent of the provider account balance. Input/output rates conservatively use peak pricing verified at [DeepSeek pricing](https://api-docs.deepseek.com/quick_start/pricing/) on2026-10-23 ($0.30/$1.20 per million tokens). No search/fetch tools are enabled. Budget initialization only raises an unused zero ceiling; it never clears spending, reservations or uncertain calls. Repeated startup preserves the ledger.

Key/model availability was checked using the read-only model-list endpoint. **No generation request has been sent for this setup.** Gemini is unset; existing lexical retrieval uses published scoped sources. The owner will press generation and evaluate quality. Base `pilot-setup-local.ps1 start` returns AI to off; explicitly run `start-pilot-ai.ps1` again to enable the override. Do not run the old seeded review startup.

## Verification and handover

**Required before production snapshot — owner confirmed23/10:** remove the exact import annotation “Đáp án theo dấu gạch chân trong tài liệu được chủ sản phẩm cung cấp.” from user-visible explanations. Keep the educational explanation, answer keys, choices and knowledge mapping. Import provenance belongs in private receipts/audit, not learning content. Check the bank and any draft deck copies already made by the owner; clean via valid version/revision workflows with audit rather than rewriting completed exam snapshots. Update the local import helper so future runs cannot reintroduce the annotation. Verify the displayed result before freezing DB/uploads for production. This request records a release task only; current test data is unchanged.

- API verification:68 logins with matching passwords/no first-login gate, correct class assignments; two lessons, eight sections, eight published sources; ten READY questions; zero decks/test plans. No paid generation or synthetic academic evidence.
- Focused PostgreSQL tests passed for new login-name normalization, intake/activation/reset/history, school structure/assignment authorization and homeroom scope. The initial sandbox connection refusal was rerun successfully with local DB access.
-113 frontend tests passed; FE and Docker builds passed. Actual teacher UI verified both lessons published, ten selectable bank questions, single Lesson3 filter and AI dialog offering both lessons. Browser checked desktop1280×720 and mobile390×844; temporary viewport reset. No saved composer draft remains after verification. Provider-generated answer quality and the complete live examination remain owner-operated acceptance steps.
- Private files: `data/pilot-setup-20261023/HUONG_DAN_TEST_DEMO.md`, individual class account lists, preparation/verification receipts and pre-setup DB backup. Directory/file ACLs restricted and Git ignore verified. Screenshots `bank-ready-desktop.png`/`bank-ready-mobile.png` contain no student roster.

Old5177 database and uploads were not changed. Broader school-setup parity gaps in docs31–32/52 remain deferred; this setup does not certify production readiness or public hosting.

## Deferred after owner generation test — self-contained text questions

Owner tested real generation successfully, then explicitly deferred changes until after the demo. **Plan only: no prompt/code/deployed configuration or existing questions changed for this feedback, and no agent-paid regeneration.**

Observed issue: definition questions such as “Dãy bit là gì?” work independently. Other drafts ask students to recall an unprovided encoding table, the first row of the illustrated8×8 letter A, or the exact bit string for the440Hz example. Source grounding alone does not make these fair, self-contained assessment questions; the current quiz renderer has no question-image attachment workflow.

Planned correction:

1. Update the shared assessment-generation policy to produce text questions containing all necessary scenario data. Do not depend on an absent figure, table, diagram or “example in the lesson”. Keep source-page references in teacher explanations/provenance, not as missing student-facing data.
2. Prefer knowledge and reasoning over memorizing arbitrary example bit strings. For an encoding exercise, include the necessary mapping/method in the stem without giving away the answer; otherwise choose a concept question. Replace picture-reading questions when a faithful textual equivalent would be unwieldy.
3. Example directions: ask why sound must be represented as bits rather than recalling440→110111000; supply character mappings if asking to encode a new word; provide grid dimensions and the one-bit-per-pixel rule when asking storage size instead of asking to recall a row in an absent image. Reasoning must remain supported by approved sources.
4. Consider server checks for clearly unattached figure/table references, with understandable errors and no automatic paid retry. Such checks cannot certify semantic self-containment; validate representative good/bad outputs and retain teacher review.
5. Apply future changes consistently to preview and real authoring within their supported workflows. Do not add a preview-only image feature or rewrite already saved teacher drafts silently. Model-quality acceptance requires an explicitly authorized generation test; mock-provider tests alone are insufficient.

Question images and automatic figure extraction remain a separate future feature, outside the current demo scope. No regeneration or edits are needed now per the owner.

## Deferred — tutor clarity and reasoning correctness

Owner supplied an actual self-study conversation and requested notes for later prompt improvement. **Plan only: no current prompt/code/content changes and no paid test calls.** The feedback includes an accuracy failure, not merely verbosity: one response says3 is in the right half of0–7, describes right/right/left, then concludes011. The final follow-up correctly demonstrates left/right/right. A later correct answer does not erase the earlier misleading explanation.

Priorities for the follow-up:

- Check each intermediate step against the stated rule and final result. For3: `[0 1 2 3] | [4 5 6 7]` → left/0, `[0 1] | [2 3]` → right/1, `[2] | [3]` → right/1. Identify and explicitly correct an earlier mistake instead of silently changing the explanation. Do not diagnose excessive grounding as the proven cause of the reasoning failure.
- Separate approved subject facts from teaching technique: keep the school/subject/lesson knowledge boundary, but permit simpler paraphrases, grounded deductions, analogies and worked examples using approved concepts. Label an analogy/new worked example as explanation rather than a textbook quotation. Do not introduce unsupported curricular facts or become a general chatbot.
- When the learner says they do not understand a particular operation, explain that operation directly, with concrete values, one action at a time: split into equal halves, locate the target, record left=0/right=1, keep only the half containing the target. Do not replace this with a general bit definition or a table to memorize. Explain the example's setup:0–7 is the chosen set of eight values, not the mandatory range for every encoding exercise; relate three halving decisions to the three-bit example without pretending that rationale is a direct textbook sentence. Avoid adopting the learner's ambiguous comparison-based shortcut as the formal rule.
- Ask a small check about the current worked example before immediately moving the learner to a different target such as2. Do not repeatedly assign a new exercise while the student is still asking how3 works. When there is enough evidence of confusion, show the complete worked example before inviting a retry.
- Use short Markdown paragraphs, selective bold and numbered steps or a compact table where helpful. Verify the shared chat renderer actually displays this safely and consistently in preview/authenticated study/practice; preserve exam AI lock. Do not dump long binary strings and every source example into a request for key ideas.
- Keep summaries in the selected section: the representation section should not drift into storage-device capacity examples from the later units section unless needed and explained. Inspect both section-aware retrieval/context assembly and prompt behavior; prompt changes alone may not resolve cross-section retrieval.
- Source UI should deduplicate citations and identify material actually supporting the answer. The sample repeats all four retrieved pages after every response even when the explanation only uses page13. Preserve source provenance without overwhelming students or implying every retrieved page supports each claim.

Acceptance examples: summary of section1; initial explanation of3→011; repeated confusion about splitting; question “why0–7?”; a learner proposing an inaccurate shortcut; recovery from a deliberately inconsistent prior answer. Assess both correctness and Grade6 readability with teacher review. Mock tests can verify policy/context plumbing; an authorized real-model evaluation is still needed to assess teaching quality.

Additional owner example23/10: the worked example for2 is clearer, but the tutor abbreviates the subsequent example for6 and introduces another reasoning error. Correct sequence for6: `[0 1 2 3] | [4 5 6 7]` → right/1; `[4 5] | [6 7]` → right/1; `[6] | [7]` → left/0; result110. The supplied answer incorrectly says6 is in the left half on the second split and concludes100. Future policy must keep the same explicit split/target/record/retain structure for every worked example until the learner demonstrates understanding; do not infer mastery merely because one example was shown. Avoid adding a second example unless it helps the current request. Add2→010 and6→110 to regression/evaluation cases, checking intermediate states as well as final strings. This remains a deferred note, not a current prompt change or paid evaluation request.

## Deferred — choice shuffling parity

Owner confirmed23/10: record for later, no implementation change during demo. The authoring `shuffleSafe` checkbox marks a question as eligible for choice shuffling; it does not itself shuffle options. Preview execution can shuffle choices and remap `correct` using original option identity. Authenticated Go test creation currently rejects `shuffleQuestions`/`shuffleChoices` and requires one common test with original ordering; the visible authoring checkbox therefore implies an unsupported real execution capability.

Later work must align preview and authenticated presentation, persist per-question shuffle eligibility if needed, and implement server-owned choice order/answer-key snapshots before exposing enabled shuffling. Verify correctness through student delivery, reload/reconnect, submission, grading and teacher review: if the correct content moves from C to A, A must be graded correct for that student's delivered order. Skip ineligible/grouped questions; positional options such as “both A and B” require teacher review and must not be blindly reordered. Preserve existing exam snapshots and permissions. Until implemented, the current demo uses original question/option order. No checkbox, prompt, source question or exam data was changed for this note.
