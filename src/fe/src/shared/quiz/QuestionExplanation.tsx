import { LearningText } from "../../features/assistant/LearningText";
import "./QuestionExplanation.css";

export function QuestionExplanation({
  text,
  animate = false,
}: {
  text: string;
  animate?: boolean;
}) {
  return (
    <div
      className={`question-explanation-focus${animate ? " is-revealed" : ""}`}
    >
      <LearningText text={text} />
    </div>
  );
}
