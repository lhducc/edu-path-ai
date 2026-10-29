import { Pagination } from "../../shared/ui/Pagination";
import { useTableSort } from "../../shared/table/tableSort";
import { useState } from "react";
import { correctChoices } from "../../shared/quiz/choiceAnswers";
import { QuestionExplanation } from "../../shared/quiz/QuestionExplanation";
import {
  isStructured,
  type StructuredQuestion,
} from "../../shared/quiz/questionResponses";
import { ResponseReview } from "../../shared/quiz/ResponseReview";
import { questionKindNames } from "../../shared/quiz/QuestionEditor";
import type { Row } from "../../shared/api/api";
import {
  Badge,
  Empty,
  Modal,
  ResponsiveTable,
} from "../../shared/ui/components";

export const difficultyNames: Record<string, string> = {
  EASY: "Dễ",
  MEDIUM: "Trung bình",
  HARD: "Khó",
};

export function bankQuestionForBrowser(row: Row, units: Row[] = []): Row {
  if (!row.body) return row;
  const unit = units.find((unit) => unit.id === row.body.unitId);
  return {
    ...row,
    ...row.body,
    id: row.version_id,
    bankVersionId: row.version_id,
    status: row.status,
    lessonId: unit?.lesson_id,
    lesson_title: unit?.lesson_title || unit?.title || "Kiến thức trong bài",
  };
}
export function Difficulty({ value }: { value: string }) {
  return (
    <Badge
      tone={value === "EASY" ? "blue" : value === "MEDIUM" ? "amber" : "purple"}
    >
      {difficultyNames[value] || value}
    </Badge>
  );
}
export function QuestionDetail({
  question: q,
  showExplanation = true,
  showMetadata = true,
}: {
  question: Row;
  showExplanation?: boolean;
  showMetadata?: boolean;
}) {
  return (
    <div className="question-detail">
      {showMetadata && (
        <div className="toolbar">
          <Badge tone="blue">{q.lesson_title || "Kiến thức trong bài"}</Badge>
          <Difficulty value={q.difficulty} />
          <Badge tone="blue">
            {questionKindNames[q.kind || "CHOICE"] || q.kind}
          </Badge>
        </div>
      )}
      <h3>{q.stem}</h3>
      {isStructured(q) ? (
        <ResponseReview question={q as StructuredQuestion} answerKeyOnly />
      ) : (
        <div className="detail-choices">
          {q.choices.map((c: string, i: number) => (
            <div
              key={i}
              className={`detail-choice ${correctChoices(q).includes(i) ? "correct" : ""}`}
            >
              <b>{String.fromCharCode(65 + i)}</b>
              <span>{c}</span>
              {correctChoices(q).includes(i) && (
                <Badge tone="green">✓ Đáp án đúng</Badge>
              )}
            </div>
          ))}
        </div>
      )}
      {showExplanation && (
        <div className="explanation">
          <strong>Giải thích</strong>
          {q.explanation?.trim() ? (
            <QuestionExplanation text={q.explanation} />
          ) : (
            <p>Chưa có giải thích.</p>
          )}
        </div>
      )}
      {q.kind === "ESSAY" && q.rubric?.trim() && (
        <div className="explanation">
          <strong>Hướng dẫn chấm</strong>
          <p style={{ whiteSpace: "pre-wrap" }}>{q.rubric}</p>
        </div>
      )}
    </div>
  );
}
export function filterQuestions(
  items: Row[],
  query: string,
  lesson: string,
  difficulty: string,
) {
  const normalize = (v: string) =>
    v
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .toLowerCase();
  return items.filter(
    (q) =>
      q.status === "READY" &&
      normalize(q.stem).includes(normalize(query)) &&
      (!lesson || (q.lessonId || q.unitId) === lesson) &&
      (!difficulty || q.difficulty === difficulty),
  );
}
export function QuestionBrowser({
  items,
  existing = [],
  add,
}: {
  items: Row[];
  existing?: Row[];
  add?: (questions: Row[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [lesson, setLesson] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [detail, setDetail] = useState<Row | null>(null);
  const [showSelected, setShowSelected] = useState(false);
  const inDeck = (q: Row) =>
    existing.some((e) => e.stem.trim() === q.stem.trim());
  const filtered = filterQuestions(items, query, lesson, difficulty).filter(
    (q) => !showSelected || selected.includes(q.id),
  );
  const tableSort = useTableSort<Row>(
    filtered,
    (q) => [
      ...(add ? [""] : []),
      q.stem,
      q.lesson_title,
      difficultyNames[q.difficulty] || q.difficulty,
    ],
    () => setPage(1),
  );
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filtered.length / 8)),
  );
  return (
    <div className="question-browser">
      <div className="filter-grid">
        <label>
          Tìm câu hỏi
          <input
            type="search"
            value={query}
            placeholder="Nhập nội dung câu hỏi…"
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          Bài học
          <select
            value={lesson}
            onChange={(e) => {
              setLesson(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả bài học</option>
            {Array.from(
              new Map(
                items.map((q) => [q.lessonId || q.unitId, q.lesson_title]),
              ).entries(),
            ).map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Mức độ
          <select
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả mức độ</option>
            {Object.entries(difficultyNames).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      {add && (
        <label className="confirmation-label">
          <input
            type="checkbox"
            checked={showSelected}
            onChange={(e) => {
              setShowSelected(e.target.checked);
              setPage(1);
            }}
          />
          Chỉ xem câu đã chọn ({selected.length})
        </label>
      )}
      <div className="table-scroll">
        <ResponsiveTable
          sortState={tableSort.sortState}
          onSort={tableSort.onSort}
        >
          <thead>
            <tr>
              {add && <th>Chọn</th>}
              <th>Câu hỏi</th>
              <th>Bài học</th>
              <th>Mức độ</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {tableSort.rows
              .slice((currentPage - 1) * 8, currentPage * 8)
              .map((q) => (
                <tr key={q.id}>
                  {add && (
                    <td>
                      {inDeck(q) ? (
                        <Badge tone="blue">Đã có trong đề</Badge>
                      ) : (
                        <input
                          aria-label={`Chọn câu: ${q.stem}`}
                          type="checkbox"
                          checked={selected.includes(q.id)}
                          onChange={(e) =>
                            setSelected(
                              e.target.checked
                                ? [...selected, q.id]
                                : selected.filter((id) => id !== q.id),
                            )
                          }
                        />
                      )}
                    </td>
                  )}
                  <td>{q.stem}</td>
                  <td>{q.lesson_title}</td>
                  <td>
                    <Difficulty value={q.difficulty} />
                  </td>
                  <td>
                    <button
                      className="text-button"
                      onClick={() => setDetail(q)}
                    >
                      Xem câu hỏi
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </ResponsiveTable>
      </div>
      {!filtered.length && (
        <Empty title="Không có câu hỏi phù hợp">Thử thay đổi bộ lọc.</Empty>
      )}
      <Pagination page={currentPage} total={filtered.length} change={setPage} />
      {add && (
        <div className="sticky-actions">
          <span>{selected.length} câu đã chọn</span>
          <button
            className="button primary"
            disabled={!selected.length}
            onClick={() =>
              add(
                items
                  .filter((q) => selected.includes(q.id) && !inDeck(q))
                  .map((q) => ({ ...q, id: crypto.randomUUID() })),
              )
            }
          >
            Thêm vào bộ câu hỏi
          </button>
        </div>
      )}
      {detail && (
        <Modal title="Chi tiết câu hỏi" close={() => setDetail(null)}>
          <QuestionDetail question={detail} />
        </Modal>
      )}
    </div>
  );
}
