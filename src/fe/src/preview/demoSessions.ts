import type { Row, User } from "../shared/api/api";
import {
  sessionTitle,
  settlePreviewGrades,
  type TestPlan,
} from "../features/assessments/testModel";

// Keep the student exam contract and teacher room contract over one in-memory record.
export function syncDemoSessions(data: Row, actor: User) {
  if (!data.demo) return;
  for (const plan of data.testPlans as TestPlan[])
    for (const room of plan.rooms) {
      if (
        room.state === "IN_PROGRESS" &&
        room.endAt &&
        room.endAt <= Date.now()
      ) {
        room.state = "COMPLETED";
        room.participants
          .filter((p) => p.joined)
          .forEach((p) => {
            p.submitted = true;
          });
        settlePreviewGrades(room);
      }
      const own = room.participants.find((p) => p.id === actor.id);
      data.sessionDetails[room.id] = {
        id: room.id,
        title: sessionTitle(plan, room),
        class_id: room.classId,
        state: room.state,
        join_code: room.joinCode,
        accepting: room.state === "WAITING_ROOM",
        duration_seconds: plan.duration * 60,
        end_at: room.endAt ? new Date(room.endAt).toISOString() : undefined,
        released_at: room.released ? "2026-10-29T02:00:00Z" : undefined,
        review_released_at: room.reviewAllowed
          ? "2026-10-29T02:00:00Z"
          : undefined,
        auto_collect_after: room.autoCollectAfter || 0,
        questions: own?.questions.length
          ? own.questions
          : plan.variants[0].questions,
        participants: room.participants
          .filter((p) => p.joined)
          .map((p) => ({
            student_id: p.id,
            name: p.name,
            submitted_at: p.submitted ? "2026-10-29T02:00:00Z" : undefined,
            score: p.score,
            max_score: p.maxScore,
            auto_score: p.autoScore,
            auto_max_score: p.autoMaxScore,
            pending_count: p.pendingCount,
            event_count: p.events.length,
          })),
        answersByStudent: Object.fromEntries(
          room.participants.map((p) => [
            p.id,
            Object.fromEntries(
              p.questions.flatMap((q) => {
                const choice = p.answers[q.id],
                  selectedChoices = p.selections?.[q.id],
                  response = p.responses?.[q.id];
                return choice !== undefined || selectedChoices || response
                  ? [[q.id, { choice, selectedChoices, response, revision: 1 }]]
                  : [];
              }),
            ),
          ]),
        ),
      };
    }
  data.profile.results = (data.testPlans as TestPlan[]).flatMap((plan) =>
    plan.rooms
      .filter((room) => room.released)
      .flatMap((room) =>
        room.participants
          .filter((p) => p.submitted)
          .map((p) => ({
            student_id: p.id,
            session_id: room.id,
            title: sessionTitle(plan, room),
            score: p.score,
            max_score: p.maxScore,
            submitted_at: "2026-10-29T02:00:00Z",
            released_at: "2026-10-29T02:00:00Z",
          })),
      ),
  );
  for (const path of data.profile.paths) {
    if (
      path.status === "REASSESSMENT" &&
      data.profile.results.some(
        (r: Row) =>
          r.student_id === path.student_id &&
          r.session_id === path.reassessment_session_id,
      )
    )
      path.status = "COMPLETED";
  }
}

export function saveDemoSession(data: Row, path: string) {
  if (!data.demo || !path.startsWith("/sessions/")) return;
  const sessionId = path.split("/")[2];
  for (const plan of data.testPlans as TestPlan[]) {
    const room = plan.rooms.find((r) => r.id === sessionId);
    const s = data.sessionDetails[sessionId];
    if (!room || !s) continue;
    room.state = s.state;
    room.released = !!s.released_at;
    room.reviewAllowed = !!s.review_released_at;
    for (const p of room.participants) {
      const participant = s.participants.find(
        (row: Row) => row.student_id === p.id,
      );
      if (!participant) continue;
      p.joined = true;
      p.submitted = !!participant.submitted_at;
      for (const [qid, answer] of Object.entries(
        s.answersByStudent[p.id] || {},
      ) as [string, Row][]) {
        if (answer.choice !== undefined) p.answers[qid] = answer.choice;
        if (answer.selectedChoices)
          (p.selections ||= {})[qid] = answer.selectedChoices;
        if (answer.response) (p.responses ||= {})[qid] = answer.response;
      }
      for (const qid of Object.keys(p.answers))
        if (!s.answersByStudent[p.id]?.[qid]) delete p.answers[qid];
      for (const qid of Object.keys(p.selections || {}))
        if (!s.answersByStudent[p.id]?.[qid]) delete p.selections![qid];
      for (const qid of Object.keys(p.responses || {}))
        if (!s.answersByStudent[p.id]?.[qid]) delete p.responses![qid];
    }
    settlePreviewGrades(room);
  }
}
