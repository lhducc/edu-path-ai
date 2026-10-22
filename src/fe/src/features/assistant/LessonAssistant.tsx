import { AssistantChat, type AssistantReply } from "./PracticeAssistant";
import { api, type Row } from "../../shared/api/api";
export async function askLesson(
  lessonId: string,
  message: string,
  request: typeof api = api,
): Promise<AssistantReply> {
  const answer = await request<Row>("/assistant", "POST", {
    lessonId,
    message,
  });
  return {
    text: answer.answer,
    sources: answer.sources || answer.citations || [],
  };
}
export function LessonAssistant({
  lessonId,
  title,
  available = true,
}: {
  lessonId: string;
  title: string;
  available?: boolean;
}) {
  return (
    <AssistantChat
      contextId={lessonId}
      context={title}
      welcome="Chào bạn! Mình sẽ cùng bạn tìm hiểu bài học. Bạn đang thắc mắc điều gì?"
      placeholder="Bạn muốn hỏi gì về bài học?"
      suggestion="Gợi ý cách học bài này"
      respond={async (message) => {
        if (!available)
          throw Error("Trợ lí AI chưa sẵn sàng. Bạn thử lại sau nhé.");
        return askLesson(lessonId, message);
      }}
    />
  );
}
