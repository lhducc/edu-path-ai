import { AssistantChat, type AssistantReply } from "./PracticeAssistant";
import { api, type Row } from "../../shared/api/api";
export async function askLesson(
  lessonId: string,
  message: string,
  request: typeof api = api,
  options?: { conversationId?: string; mode: string; sectionId?: string },
): Promise<AssistantReply> {
  const answer = await request<Row>("/assistant", "POST", {
    lessonId,
    message,
    ...options,
  });
  return {
    text: answer.answer,
    sources: answer.sources || answer.citations || [],
    conversationId: answer.conversationId,
    solutionUnlocked: answer.solutionUnlocked,
  };
}
export function LessonAssistant({
  lessonId,
  title,
  available = true,
  sectionTitle = "",
  sectionId = "",
}: {
  lessonId: string;
  title: string;
  available?: boolean;
  sectionTitle?: string;
  sectionId?: string;
}) {
  return (
    <AssistantChat
      contextId={`${lessonId}:${sectionTitle}`}
      context={sectionTitle || title}
      welcome={
        available
          ? "Bạn muốn tìm hiểu điều gì? Chọn một câu gợi ý hoặc viết câu hỏi của bạn nhé."
          : "Phần học đang chờ xuất bản nội dung. Mình sẽ hỗ trợ khi nguồn học đã sẵn sàng nhé."
      }
      placeholder="Bạn muốn hỏi gì về bài học?"
      suggestions={[
        "Giải thích phần này bằng một ví dụ gần gũi nhé.",
        "Những ý chính mình cần nhớ là gì?",
        "Hỏi mình một câu để kiểm tra xem đã hiểu chưa nhé.",
      ]}
      disabled={!available}
      respond={async (message, options) => {
        if (!available)
          throw Error("Trợ lí AI chưa sẵn sàng. Bạn thử lại sau nhé.");
        return askLesson(
          lessonId,
          sectionTitle
            ? `Mình đang học phần “${sectionTitle}”. ${message}`
            : message,
          api,
          { ...options!, sectionId },
        );
      }}
    />
  );
}
