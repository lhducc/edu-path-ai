CREATE TABLE knowledge_permissions (
 school_id text NOT NULL REFERENCES schools, user_id text NOT NULL REFERENCES users,
 subject text NOT NULL, grade integer NOT NULL CHECK(grade BETWEEN 6 AND 9),
 can_edit boolean NOT NULL DEFAULT false, can_review boolean NOT NULL DEFAULT false,
 granted_by text NOT NULL REFERENCES users, updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(school_id,user_id,subject,grade),
 FOREIGN KEY(school_id,subject) REFERENCES subjects(school_id,code)
);
CREATE TABLE curriculum_chapters (
 id text PRIMARY KEY,school_id text NOT NULL REFERENCES schools,subject text NOT NULL,
 grade integer NOT NULL CHECK(grade BETWEEN 6 AND 9),title text NOT NULL,position integer NOT NULL CHECK(position>0),
 FOREIGN KEY(school_id,subject) REFERENCES subjects(school_id,code),UNIQUE(school_id,subject,grade,title)
);
ALTER TABLE lessons ADD COLUMN chapter_id text REFERENCES curriculum_chapters;
INSERT INTO curriculum_chapters(id,school_id,subject,grade,title,position)
SELECT 'chapter-'||md5(school_id||':'||subject||':'||grade||':'||chapter),school_id,subject,grade,chapter,min(position) FROM lessons GROUP BY school_id,subject,grade,chapter;
UPDATE lessons l SET chapter_id=c.id FROM curriculum_chapters c WHERE c.school_id=l.school_id AND c.subject=l.subject AND c.grade=l.grade AND c.title=l.chapter;
CREATE TABLE lesson_sections(id text PRIMARY KEY,lesson_id text NOT NULL REFERENCES lessons,title text NOT NULL,position integer NOT NULL CHECK(position>0));
CREATE TABLE knowledge_documents (
 id text PRIMARY KEY,school_id text NOT NULL REFERENCES schools,subject text NOT NULL,grade integer NOT NULL CHECK(grade BETWEEN 6 AND 9),
 lesson_id text REFERENCES lessons,section_id text REFERENCES lesson_sections,title text NOT NULL,
 shared boolean NOT NULL DEFAULT false,created_by text NOT NULL REFERENCES users,created_at timestamptz NOT NULL DEFAULT now(),
 CHECK((shared AND lesson_id IS NULL AND section_id IS NULL) OR (NOT shared AND lesson_id IS NOT NULL)),
 FOREIGN KEY(school_id,subject) REFERENCES subjects(school_id,code)
);
ALTER TABLE knowledge_versions ADD COLUMN document_id text REFERENCES knowledge_documents;
ALTER TABLE knowledge_versions ADD COLUMN submitted_by text REFERENCES users;
ALTER TABLE knowledge_versions ADD COLUMN submitted_at timestamptz;
ALTER TABLE knowledge_versions ADD COLUMN updated_by text REFERENCES users;
ALTER TABLE knowledge_versions ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE knowledge_versions ADD COLUMN review_note text NOT NULL DEFAULT '';
ALTER TABLE knowledge_versions ADD COLUMN revision integer NOT NULL DEFAULT 1 CHECK(revision>0);
ALTER TABLE knowledge_versions DROP CONSTRAINT knowledge_versions_status_check;
ALTER TABLE knowledge_versions ADD CONSTRAINT knowledge_versions_status_check CHECK(status IN ('DRAFT','UPLOADED','PROCESSING','PROCESSING_FAILED','READY_FOR_REVIEW','SUBMITTED','PUBLISHED','ARCHIVED'));
CREATE UNIQUE INDEX one_published_document_version ON knowledge_versions(document_id) WHERE active AND document_id IS NOT NULL;
DROP INDEX one_active_book;
CREATE UNIQUE INDEX one_draft_document_version ON knowledge_versions(document_id) WHERE document_id IS NOT NULL AND status NOT IN ('PUBLISHED','ARCHIVED');
ALTER TABLE knowledge_versions DROP CONSTRAINT knowledge_versions_school_id_checksum_key;
CREATE UNIQUE INDEX legacy_knowledge_checksum ON knowledge_versions(school_id,checksum) WHERE document_id IS NULL;
ALTER TABLE chunks ADD COLUMN section_id text REFERENCES lesson_sections;
ALTER TABLE chunks ADD COLUMN printed_page integer CHECK(printed_page>0);
CREATE INDEX workspace_document_scope ON knowledge_documents(school_id,subject,grade,lesson_id);
