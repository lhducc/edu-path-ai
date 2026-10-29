import { NumberInput } from "../../shared/ui/NumberInput";
import { useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { Pagination } from "../../shared/ui/Pagination";
import type { Row } from "../../shared/api/api";
import { pointsTotal, pointsLabel } from "../../shared/quiz/questionPoints";
import { Modal } from "../../shared/ui/components";
import { questionGroups } from "../../shared/quiz/QuestionReviewWorkspace";
import {
  matchesQuestionType,
  type ChoiceFilter,
} from "../../shared/quiz/QuestionTypeFilter";

export function emptyDeckQuestion(type: ChoiceFilter, unitId: string): Row {
  // shortcut: legacy persistence requires unit/difficulty; replace defaults when unclassified questions are supported.
  const q: Row = {
    id: crypto.randomUUID(),
    stem: "",
    choices: ["", ""],
    correct: 0,
    unitId,
    weight: 1,
    difficulty: "EASY",
    origin: "MANUAL",
    sourceIds: [],
    shuffleSafe: false,
    explanation: "",
  };
  if (type === "MULTIPLE")
    Object.assign(q, { multiple: true, correctAnswers: [0, 1] });
  else if (type === "TRUE_FALSE")
    Object.assign(q, {
      kind: type,
      choices: [],
      statements: [
        { id: "a", text: "", correct: true },
        { id: "b", text: "", correct: false },
      ],
    });
  else if (type === "SHORT_ANSWER")
    Object.assign(q, { kind: type, choices: [], acceptedAnswers: [""] });
  else if (type === "MATCHING")
    Object.assign(q, {
      kind: type,
      left: [
        { id: "a", text: "" },
        { id: "b", text: "" },
      ],
      correctMatches: { a: 0, b: 1 },
    });
  else if (type === "ESSAY")
    Object.assign(q, { kind: type, choices: [], rubric: "" });
  return q;
}

export function applyDeckStructure(
  questions: Row[],
  counts: Record<string, number>,
  removed: Set<string>,
  allowEssay: boolean,
  unitId: string,
  groupPoints: Record<string, number> = {},
) {
  const groups = questionGroups.filter((g) => allowEssay || g.type !== "ESSAY");
  if (
    questions.some(
      (q) =>
        removed.has(q.id) &&
        !groups.some((g) => matchesQuestionType(q, g.type)),
    )
  )
    throw Error("Dạng câu hỏi không hợp lệ.");
  for (const group of groups) {
    const rows = questions.filter((q) => matchesQuestionType(q, group.type));
    const target = counts[group.type] ?? 0;
    if (
      !Number.isInteger(target) ||
      target < 0 ||
      target > 50 ||
      rows.filter((q) => removed.has(q.id)).length !==
        Math.max(0, rows.length - target)
    )
      throw Error("Thầy cô chọn đủ số câu cần bỏ trong từng nhóm.");
  }
  const result = questions.filter((q) => !removed.has(q.id));
  for (const group of groups) {
    const existing = result.filter((q) =>
      matchesQuestionType(q, group.type),
    ).length;
    for (let i = existing; i < (counts[group.type] ?? 0); i++)
      result.push(emptyDeckQuestion(group.type, unitId));
  }
  if (result.length > 50) throw Error("Mỗi đề có tối đa 50 câu.");
  const weights = new Map<string, number>();
  for (const group of groups) {
    if (!(group.type in groupPoints)) continue;
    const rows = result.filter((q) => matchesQuestionType(q, group.type));
    const points = groupPoints[group.type],
      units = Math.round(points * 10000);
    if (
      !Number.isFinite(points) ||
      points < 0 ||
      points > 10 ||
      Math.abs(points * 10000 - units) > 0.000001 ||
      (rows.length ? units < rows.length : units !== 0)
    )
      throw Error(
        "Điểm nhóm phải đủ chia cho các câu, tối đa 10 điểm và 4 chữ số thập phân.",
      );
    rows.forEach((q, i) =>
      weights.set(
        q.id,
        (Math.floor(units / rows.length) + (i < units % rows.length ? 1 : 0)) /
          10000,
      ),
    );
  }
  return result.map((q) =>
    weights.has(q.id) ? { ...q, weight: weights.get(q.id) } : q,
  );
}

export function DeckStructureSettings({
  questions,
  allowEssay,
  unitId,
  close,
  apply,
}: {
  questions: Row[];
  allowEssay: boolean;
  unitId: string;
  close: () => void;
  apply: (questions: Row[]) => void;
}) {
  const groups = questionGroups.filter((g) => allowEssay || g.type !== "ESSAY");
  const rowsFor = (type: ChoiceFilter) =>
    questions.filter((q) => matchesQuestionType(q, type));
  const [counts, setCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(groups.map((g) => [g.type, rowsFor(g.type).length])),
  );
  const [removed, setRemoved] = useState(new Set<string>());
  const [error, setError] = useState("");
  const [added, setAdded] = useState<string[]>([]);
  const [deleted, setDeleted] = useState<string[]>([]);
  const [groupPoints, setGroupPoints] = useState<Record<string, number>>({});
  const [deleteType, setDeleteType] = useState<ChoiceFilter | null>(null);
  const [pickType, setPickType] = useState<ChoiceFilter | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const heading = useRef<HTMLHeadingElement>(null);
  const pickerBefore = useRef(new Set<string>());
  const deletedBefore = useRef<
    Record<string, { count: number; points?: number; removed: string[] }>
  >({});
  useEffect(() => {
    heading.current?.focus();
  }, [deleteType, pickType]);
  function displayedPoints(type: ChoiceFilter) {
    if (type in groupPoints) return groupPoints[type];
    const rows = rowsFor(type);
    return (
      pointsTotal(rows.filter((q) => !removed.has(q.id))) +
      Math.max(0, (counts[type] || 0) - rows.length)
    );
  }
  const totalPoints =
    groups.reduce(
      (sum, g) => sum + Math.round(displayedPoints(g.type) * 10000),
      0,
    ) / 10000;
  const totalCount = Object.values(counts).reduce((n, count) => n + count, 0);
  const availableGroups = groups.filter(
    (g) =>
      !counts[g.type] &&
      !added.includes(g.type) &&
      (!rowsFor(g.type).length || deleted.includes(g.type)),
  );
  function restore(type: ChoiceFilter) {
    const before = deletedBefore.current[type];
    setDeleted(deleted.filter((t) => t !== type));
    setCounts({ ...counts, [type]: before.count });
    setAdded([...added, type]);
    setRemoved(
      new Set(
        [...removed]
          .filter((id) => !rowsFor(type).some((q) => q.id === id))
          .concat(before.removed),
      ),
    );
    setGroupPoints((old) => {
      const next = { ...old };
      if (before.points === undefined) delete next[type];
      else next[type] = before.points;
      return next;
    });
    setError("");
  }
  function confirmDelete(type: ChoiceFilter) {
    const rows = rowsFor(type);
    deletedBefore.current[type] = {
      count: counts[type],
      points: groupPoints[type],
      removed: rows.filter((q) => removed.has(q.id)).map((q) => q.id),
    };
    setDeleted([...deleted, type]);
    setAdded(added.filter((t) => t !== type));
    setCounts({ ...counts, [type]: 0 });
    setRemoved(new Set([...removed, ...rows.map((q) => q.id)]));
    setGroupPoints((old) => {
      const next = { ...old };
      delete next[type];
      return next;
    });
    setDeleteType(null);
    setError("");
  }
  function toggle(id: string) {
    setRemoved((old) => {
      const next = new Set(old);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setError("");
  }
  function openPicker(type: ChoiceFilter) {
    pickerBefore.current = new Set(removed);
    setPickType(type);
    setQuery("");
    setPage(1);
  }
  function back() {
    if (deleteType) setDeleteType(null);
    else if (pickType) {
      setRemoved(pickerBefore.current);
      setPickType(null);
    } else close();
  }
  const activeType = deleteType || pickType;
  const activeGroup = groups.find((g) => g.type === activeType);
  const pickerRows = pickType
    ? rowsFor(pickType).map((q, i) => ({ q, number: i + 1 }))
    : [];
  const filtered = pickerRows.filter(({ q }) =>
    q.stem
      .toLocaleLowerCase("vi")
      .includes(query.trim().toLocaleLowerCase("vi")),
  );
  const needed = pickType
    ? Math.max(0, pickerRows.length - counts[pickType])
    : 0;
  const selected = pickerRows.filter(({ q }) => removed.has(q.id)).length;
  function questionRow(
    q: Row,
    number: number,
    limit: number,
    selectedCount: number,
  ) {
    return (
      <label
        className={`structure-question-row ${removed.has(q.id) ? "is-selected" : ""}`}
        key={q.id}
      >
        <input
          type="checkbox"
          checked={removed.has(q.id)}
          disabled={!removed.has(q.id) && selectedCount >= limit}
          onChange={() => toggle(q.id)}
        />
        <span>
          <strong>Câu {number}</strong>
          <span
            className="structure-question-text"
            title={q.stem || "Câu trống"}
          >
            {q.stem || "Câu trống"}
          </span>
        </span>
        {allowEssay && <small>{pointsLabel(Number(q.weight))} điểm</small>}
      </label>
    );
  }
  return (
    <Modal
      title={
        deleteType
          ? "Xóa dạng câu hỏi?"
          : pickType
            ? "Chọn câu loại khỏi đề"
            : "Cấu trúc đề"
      }
      close={back}
      footer={
        <div className="word-import-actions">
          <button className="button secondary" onClick={back}>
            {activeType ? "Quay lại" : "Hủy"}
          </button>
          {deleteType ? (
            <button
              className="button primary"
              onClick={() => confirmDelete(deleteType)}
            >
              Xác nhận xóa dạng
            </button>
          ) : pickType ? (
            <button
              className="button primary"
              disabled={selected !== needed}
              onClick={() => setPickType(null)}
            >
              Xác nhận bỏ {needed} câu
            </button>
          ) : (
            <button
              className="button primary"
              onClick={() => {
                try {
                  apply(
                    applyDeckStructure(
                      questions,
                      counts,
                      removed,
                      allowEssay,
                      unitId,
                      groupPoints,
                    ),
                  );
                  close();
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              Áp dụng thay đổi
            </button>
          )}
        </div>
      }
    >
      <div
        className={`deck-structure-settings ${deleteType ? "structure-confirm" : pickType ? "structure-picker" : ""}`}
      >
        {deleteType ? (
          <>
            <h3 ref={heading} tabIndex={-1}>
              {activeGroup?.title}
            </h3>
            <div className="structure-removal-notice">
              <strong>
                {counts[deleteType]} câu trong cấu trúc
                {allowEssay && (
                  <> · {pointsLabel(displayedPoints(deleteType))} điểm</>
                )}
              </strong>
              <p>
                Dạng này có {rowsFor(deleteType).length} câu đã soạn. Toàn bộ
                câu thuộc dạng này sẽ được loại khỏi đề khi thầy cô áp dụng thay
                đổi.
              </p>
            </div>
            <p>
              Thầy cô vẫn có thể khôi phục ở danh sách “Sẽ xóa khi áp dụng”. Các
              dạng khác được giữ nguyên.
            </p>
          </>
        ) : pickType ? (
          <>
            <h3 ref={heading} tabIndex={-1}>
              {activeGroup?.title}
            </h3>
            <div className="structure-picker-summary" role="status">
              <strong>
                Đã chọn {selected}/{needed} câu cần bỏ
              </strong>
              <span>
                {pickerRows.length} câu hiện có → còn {counts[pickType]} câu
              </span>
            </div>
            <label className="structure-search">
              Tìm câu hỏi
              <input
                type="search"
                placeholder="Nhập nội dung câu hỏi…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
              />
            </label>
            <div className="structure-question-list">
              {filtered
                .slice((page - 1) * 4, page * 4)
                .map(({ q, number }) =>
                  questionRow(q, number, needed, selected),
                )}
              {!filtered.length && <p>Không tìm thấy câu hỏi phù hợp.</p>}
            </div>
            <Pagination
              page={page}
              size={4}
              total={filtered.length}
              change={setPage}
            />
          </>
        ) : (
          <>
            <div className="structure-overview">
              <h3 ref={heading} tabIndex={-1}>
                {allowEssay ? "Phân bổ câu hỏi và điểm" : "Phân bổ câu hỏi"}
              </h3>
              <p>
                {allowEssay
                  ? "Số điểm là tổng của từng dạng. Khi sửa điểm nhóm, hệ thống chia đều cho các câu trong nhóm."
                  : "Thầy cô điều chỉnh số câu cho từng dạng. Khi giảm số câu, hãy chọn cụ thể những câu cần bỏ."}
              </p>
            </div>
            <div
              className={`deck-structure-columns ${allowEssay ? "with-points" : ""} structure-column-head`}
              aria-hidden="true"
            >
              <strong>Dạng câu hỏi</strong>
              <strong>Số câu</strong>
              {allowEssay && <strong>Số điểm</strong>}
              <span />
            </div>
            {groups
              .filter(
                (g) =>
                  !deleted.includes(g.type) &&
                  (counts[g.type] > 0 ||
                    added.includes(g.type) ||
                    rowsFor(g.type).length),
              )
              .map((group) => {
                const rows = rowsFor(group.type),
                  excess = Math.max(0, rows.length - counts[group.type]),
                  selectedCount = rows.filter((q) => removed.has(q.id)).length;
                return (
                  <section className="structure-group" key={group.type}>
                    <div
                      className={`deck-structure-columns ${allowEssay ? "with-points" : ""}`}
                    >
                      <strong>{group.title}</strong>
                      <label>
                        <span className="sr-only">Số câu {group.title}</span>
                        <NumberInput
                          min={0}
                          max={50}
                          value={counts[group.type]}
                          aria-label={`Số câu ${group.title}`}
                          onChange={(e) => {
                            setCounts({
                              ...counts,
                              [group.type]: Number(e.target.value),
                            });
                            setRemoved(
                              new Set(
                                [...removed].filter(
                                  (id) => !rows.some((q) => q.id === id),
                                ),
                              ),
                            );
                            setGroupPoints((old) => {
                              const next = { ...old };
                              delete next[group.type];
                              return next;
                            });
                            setError("");
                          }}
                        />
                      </label>
                      {allowEssay && (
                        <label>
                          <span className="sr-only">Số điểm {group.title}</span>
                          <NumberInput
                            aria-label={`Số điểm ${group.title}`}
                            min={0}
                            max={10}
                            step={0.0001}
                            value={displayedPoints(group.type)}
                            onChange={(e) => {
                              setGroupPoints({
                                ...groupPoints,
                                [group.type]: Number(e.target.value),
                              });
                              setError("");
                            }}
                          />
                        </label>
                      )}
                      <button
                        type="button"
                        className="icon-button danger-text"
                        aria-label={`Xóa dạng ${group.title}`}
                        title="Xóa dạng"
                        onClick={() => setDeleteType(group.type)}
                      >
                        <Trash2 size={19} />
                      </button>
                    </div>
                    {excess > 0 && (
                      <div className="structure-reduction">
                        <div className="structure-reduction-heading">
                          <strong>Chọn {excess} câu để loại khỏi đề</strong>
                          <span role="status">
                            Đã chọn {selectedCount}/{excess}
                          </span>
                        </div>
                        {allowEssay && (
                          <p>
                            Điểm các câu còn lại được giữ nguyên nếu thầy cô
                            không sửa điểm nhóm.
                          </p>
                        )}
                        {rows.length > 6 ? (
                          <button
                            className="button secondary"
                            onClick={() => openPicker(group.type)}
                          >
                            Chọn câu cần bỏ · {rows.length} câu
                          </button>
                        ) : (
                          <div className="structure-question-list">
                            {rows.map((q, i) =>
                              questionRow(q, i + 1, excess, selectedCount),
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
            {!!deleted.length && (
              <div className="structure-removal-notice" role="status">
                <strong>Sẽ xóa khi áp dụng:</strong>
                {groups
                  .filter((g) => deleted.includes(g.type))
                  .map((g) => (
                    <p key={g.type}>
                      <span>
                        {g.title} · {deletedBefore.current[g.type].count} câu
                      </span>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => restore(g.type)}
                      >
                        Khôi phục
                      </button>
                    </p>
                  ))}
              </div>
            )}
            <div
              className={`deck-structure-columns ${allowEssay ? "with-points" : ""} deck-structure-total`}
              role="status"
            >
              <strong>Tổng cộng</strong>
              <strong>{totalCount}</strong>
              {allowEssay && <strong>{pointsLabel(totalPoints)} / 10</strong>}
              <span />
            </div>
            {!!availableGroups.length && (
              <label>
                Thêm dạng câu hỏi
                <select
                  value=""
                  onChange={(e) => {
                    const type = e.target.value as ChoiceFilter;
                    if (deleted.includes(type)) {
                      restore(type);
                      return;
                    }
                    setAdded([...added, type]);
                    setCounts({ ...counts, [type]: 1 });
                    setError("");
                  }}
                >
                  <option value="">Chọn dạng câu hỏi…</option>
                  {availableGroups.map((g) => (
                    <option key={g.type} value={g.type}>
                      {g.title}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
