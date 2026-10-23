# 03 — Knowledge Governance and RAG Source Management

23/10 update: [49_SECTION_CARDS_AND_LESSON_ASSIGNMENTS.md](49_SECTION_CARDS_AND_LESSON_ASSIGNMENTS.md) now grants Subject Head publication in assigned scope and lesson-level teacher delegation. This supersedes the no-implicit-publication clause in document 48 below.

**Current decision (22/10/2026):** [48_SUBJECT_KNOWLEDGE_WORKSPACE.md](48_SUBJECT_KNOWLEDGE_WORKSPACE.md) supersedes legacy implicit Subject Head publication below. Individual editors author within subject/grade scope; Admin or explicitly granted reviewers approve. Multiple independent lesson documents and shared glossary sources use document-level versioning.

## 1. Business decision

EduPath should have a dedicated **Knowledge Management** area in the product.

Do **not** create one shared account just for uploading documents.

Recommended production model:

- Admin manages people, structure, assignments, and system-level configuration.
- Subject Head manages approved academic knowledge for assigned subject(s).
- All actions use named individual accounts.
- Audit logging records who changed what and when.

## 2. Why this model

A shared account causes:
- weak accountability;
- impossible or unreliable audit attribution;
- poor security practice;
- password sharing;
- difficult offboarding;
- unclear academic ownership.

An all-powerful Admin authoring every subject creates another problem:
- technical administration is not the same as subject expertise.

Subject-scoped academic ownership is more realistic.

## 3. MVP content scope

MVP should support only the document type:

`TEXTBOOK`

Primary target:
- Grade 6;
- Informatics 6.

The schema must remain extensible for:

- `CURRICULUM`
- `TEACHER_MATERIAL`
- `REFERENCE`
- `QUESTION_BANK`

Do not implement those extra workflows unless needed.

## 4. Knowledge lifecycle

Recommended state machine:

`DRAFT → UPLOADED → PROCESSING → READY_FOR_REVIEW → PUBLISHED → ARCHIVED`

Failure path:

`PROCESSING → PROCESSING_FAILED`

Possible future:
`PUBLISHED → SUPERSEDED`

### DRAFT
Metadata may be entered but file may not yet be finalized.

### UPLOADED
File accepted and pending processing.

### PROCESSING
Extraction/chunking/embedding is underway.

### READY_FOR_REVIEW
Processing succeeded. Subject Head may inspect metadata and source structure.

### PUBLISHED
The source is allowed to participate in production retrieval.

### ARCHIVED
No longer active for normal retrieval, but retained for history/audit.

## 5. Required metadata

At minimum:

- `school_id`
- `academic_year_id` or validity range when applicable
- `grade_id`
- `subject_id`
- `document_type`
- `title`
- `publisher` if relevant
- `curriculum_name` if relevant
- `book_series` if relevant
- `version_label`
- `language`
- `status`
- `uploaded_by`
- `reviewed_by`
- `published_by`
- timestamps
- checksum/hash for duplicate detection
- original filename
- storage object key

Useful:
- edition year;
- source notes;
- page count;
- extraction method;
- processing pipeline version.

## 6. Ingestion pipeline

Reference pipeline:

`Upload → Validate → Store original → Extract → Normalize → Structure → Chunk → Embed → Index → Review → Publish`

### 6.1 Validate

Check:
- supported format;
- non-empty;
- file size;
- malware/security policy if available;
- duplicate checksum;
- metadata completeness;
- user's subject authorization.

### 6.2 Store original

Always preserve original source object.

Do not make the vector database the only copy of academic knowledge.

### 6.3 Extract

Possible methods:
- native PDF text extraction;
- OCR only when necessary;
- parser-specific extraction for future DOCX/PPTX.

Store:
- page number;
- text block;
- heading/section hints;
- extraction confidence if available.

### 6.4 Normalize

Normalize:
- whitespace;
- repeated headers/footers;
- broken line wraps;
- encoding;
- page markers.

Do not aggressively "rewrite" textbook content during normalization.

### 6.5 Structure

Whenever possible identify:

`Subject → Chapter → Lesson → Section → Chunk`

This structure is much more valuable than arbitrary fixed-length chunks alone.

### 6.6 Chunk

Chunks should retain metadata:
- source/version;
- page;
- chapter;
- lesson;
- section;
- chunk index.

Recommended design:
- semantic/section-aware chunking first;
- token length limits second;
- small overlap only where useful.

### 6.7 Embed and index

Store vector embeddings in the chosen vector layer.

The business model does not require a specific product:
- pgvector;
- Qdrant;
- Weaviate;
- Pinecone;
- other approved equivalent.

Codex must follow the repository decision.

### 6.8 Publish

A processed document is **not automatically production knowledge**.

Publishing must be an explicit action by an authorized user.

## 7. Retrieval rules

A retrieval query should be constrained before similarity ranking.

Example filters:
- `school_id = current_school`
- `status = PUBLISHED`
- `subject_id = current_subject`
- `grade_id = current_grade`
- `knowledge_version = active`
- optional `chapter_id`
- optional `lesson_id`

Then perform semantic retrieval inside the valid scope.

Do not search all vectors globally and "hope" the model ignores irrelevant results.

## 8. Versioning

Never overwrite academic history without trace.

When a new edition is introduced:
- create a new version;
- process it independently;
- publish it;
- mark old version archived/superseded;
- preserve old assessment/question provenance.

Historical assessments should continue to know which knowledge version existed when they were created.

## 9. Audit events

At minimum log:
- upload;
- metadata edit;
- processing started/completed/failed;
- publish;
- archive;
- replacement/supersede;
- delete request if deletion is supported;
- retrieval-config changes.

Audit fields:
- actor;
- action;
- entity id;
- timestamp;
- old/new state where appropriate;
- request/correlation id.

## 10. RAG output provenance

AI features should retain enough metadata to say where context came from.

For example:
- source title;
- chapter;
- lesson;
- page/chunk id;
- source version.

Student-facing citation UX may be simplified, but backend provenance should exist.

## 11. Deletion policy

Avoid hard-deleting a published source when:
- assessments reference it;
- AI artifacts reference it;
- audit/legal trace matters.

Prefer archive/deactivate.

## 12. Failure handling

If processing fails:
- original document stays stored;
- status becomes `PROCESSING_FAILED`;
- show actionable error;
- allow retry;
- do not make partial embeddings searchable as published knowledge.

## 13. Security

- validate upload authorization server-side;
- use signed/private storage URLs where appropriate;
- do not expose raw private storage keys to unauthorized users;
- sanitize filenames;
- limit file type/size;
- log processing failures;
- isolate school/subject retrieval scopes.
