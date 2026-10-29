import { useEffect, useState } from "react";
import type { Row } from "../api/api";

export function QuestionKnowledgeFields({
  unitId,
  lessons,
  units,
  change,
}: {
  unitId: string;
  lessons: Row[];
  units: Row[];
  change: (unitId: string) => void;
}) {
  const current = units.find((unit) => unit.id === unitId);
  const currentLesson = current?.lesson_id || current?.lessonId || "";
  const [lessonId, setLessonId] = useState<string>(currentLesson);
  useEffect(() => {
    if (unitId) setLessonId(currentLesson);
  }, [unitId, currentLesson]);
  const options = units.filter(
    (unit) => (unit.lesson_id || unit.lessonId) === lessonId,
  );
  return (
    <div className="question-knowledge-fields">
      <div className="form-grid">
        <label>
          Bài học
          <select
            value={lessonId}
            onChange={(event) => {
              setLessonId(event.target.value);
              change("");
            }}
          >
            <option value="">Chọn bài học</option>
            {lessons.map((lesson) => (
              <option key={lesson.id} value={lesson.id}>
                {lesson.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nội dung được đánh giá
          <select
            value={options.some((unit) => unit.id === unitId) ? unitId : ""}
            disabled={!lessonId || !options.length}
            onChange={(event) => change(event.target.value)}
            required
          >
            <option value="">
              {lessonId && !options.length
                ? "Bài này chưa có nội dung"
                : "Chọn nội dung trong bài"}
            </option>
            {options.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!unitId && (
        <p className="question-knowledge-hint">
          {lessonId && !options.length
            ? "Bài học này chưa có nội dung để gắn câu hỏi. Thầy cô chọn bài khác hoặc bổ sung nội dung trong chương trình."
            : "Thầy cô chọn bài học, sau đó chọn nội dung được đánh giá."}
        </p>
      )}
      {unitId && !current && (
        <p className="form-error">
          Nội dung đã gắn không còn trong danh sách hiện tại. Thầy cô chọn lại
          bài học và nội dung.
        </p>
      )}
    </div>
  );
}
