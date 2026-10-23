CREATE TABLE knowledge_lesson_editors (
 lesson_id text NOT NULL REFERENCES lessons,
 user_id text NOT NULL REFERENCES users,
 assigned_by text NOT NULL REFERENCES users,
 assigned_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(lesson_id,user_id)
);
ALTER TABLE knowledge_versions ADD COLUMN pdf_pages integer CHECK(pdf_pages BETWEEN 1 AND 300);
ALTER TABLE lesson_sections ADD COLUMN source_revision integer NOT NULL DEFAULT 1;
CREATE TABLE knowledge_section_pages (
 section_id text NOT NULL REFERENCES lesson_sections,
 version_id text NOT NULL REFERENCES knowledge_versions,
 page integer NOT NULL CHECK(page BETWEEN 1 AND 300),
 printed_page integer CHECK(printed_page>0),
 selected_by text NOT NULL REFERENCES users,
 PRIMARY KEY(section_id,version_id,page)
);
CREATE INDEX section_pages_version ON knowledge_section_pages(version_id);
