import { practiceCountLabel } from "./practiceCounts";
import { ArrowUpRight, BookOpen, ClipboardCheck } from "lucide-react";
import type { Row } from "../../shared/api/api";
import { ResponsiveTable, Section } from "../../shared/ui/components";
import "./PracticePresentation.css";

export function PracticeHistory({
  attempts,
  deliveries,
  review,
}: {
  attempts: Row[];
  deliveries: Row[];
  review: (attempt: Row) => void;
}) {
  return (
    <Section
      title="Lịch sử các lượt đã nộp"
      action={
        <span className="practice-history-count">{attempts.length} lượt</span>
      }
    >
      <div className="table-scroll practice-history-table-wrap">
        <ResponsiveTable className="practice-history-table" sortable={false}>
          <thead>
            <tr>
              <th>Bài ôn</th>
              <th>Chế độ</th>
              <th>Kết quả</th>
              <th>Nộp lúc</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {[...attempts].reverse().map((attempt) => {
              const self = attempt.mode === "SELF_TEST";
              const ModeIcon = self ? ClipboardCheck : BookOpen;
              const date = new Date(attempt.submittedAt);
              return (
                <tr key={attempt.id}>
                  <td>
                    <div className="practice-history-lesson">
                      <span
                        className="practice-history-lesson-icon"
                        aria-hidden="true"
                      >
                        <BookOpen size={20} />
                      </span>
                      <strong>
                        {deliveries.find((d) => d.id === attempt.deliveryId)
                          ?.title || "Bài ôn đã nộp"}
                      </strong>
                    </div>
                  </td>
                  <td>
                    <span
                      className={`practice-history-mode ${self ? "self-test" : "study"}`}
                    >
                      <ModeIcon size={15} aria-hidden="true" />
                      {self ? "Tự kiểm tra" : "Ôn có hướng dẫn"}
                    </span>
                  </td>
                  <td>
                    <span className="practice-history-outcome">
                      {practiceCountLabel(attempt)}
                    </span>
                  </td>
                  <td>
                    <time
                      dateTime={date.toISOString()}
                      className="practice-history-time"
                    >
                      <strong>
                        {date.toLocaleDateString("vi-VN", {
                          timeZone: "Asia/Saigon",
                        })}
                      </strong>
                      <span>
                        {date.toLocaleTimeString("vi-VN", {
                          timeZone: "Asia/Saigon",
                        })}
                      </span>
                    </time>
                  </td>
                  <td>
                    <button
                      className="button secondary practice-history-review"
                      disabled={!attempt.questions?.length}
                      onClick={() => review(attempt)}
                    >
                      Xem lại
                      <ArrowUpRight size={17} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </ResponsiveTable>
      </div>
    </Section>
  );
}
