import type { WordQuestion } from "./wordQuestions";

// Explicit type/answer labels avoid guessing from ordinary lesson prose.
export function structuredWordQuestion(
  body: string,
  number: number,
): WordQuestion | null {
  const lines = body
    .trim()
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const header = lines[0]?.match(
    /^\[(Đúng\s*\/\s*Sai|Trả lời ngắn|Điền khuyết|Ghép nối|Tự luận)\]\s*(.+)$/iu,
  );
  if (!header) {
    if (lines[0]?.startsWith("["))
      throw Error(
        `Câu ${number}: nhãn dạng câu hỏi chưa hợp lệ. Hãy dùng mẫu EduPath.`,
      );
    return null;
  }
  const stem = header[2].trim(),
    type = header[1].toLowerCase();
  const fail = () => {
    throw Error(
      `Câu ${number}: kiểm tra nhãn ý, nội dung và đáp án theo mẫu ${header[1]}.`,
    );
  };
  const base = { stem, choices: [], correct: 0 };
  if (type === "tự luận") {
    const content: string[] = [stem],
      rubric: string[] = [];
    let hasRubric = false;
    for (const line of lines.slice(1)) {
      if (/^Hướng dẫn chấm:/iu.test(line)) {
        if (hasRubric) return fail();
        hasRubric = true;
        rubric.push(line.replace(/^Hướng dẫn chấm:\s*/iu, ""));
      } else {
        if (/^Đáp án:/iu.test(line)) return fail();
        (hasRubric ? rubric : content).push(line);
      }
    }
    const questionText = content.join("\n"),
      rubricText = rubric.join("\n").trim();
    if (questionText.length > 4000 || [...rubricText].length > 4000)
      return fail();
    return { ...base, kind: "ESSAY", stem: questionText, rubric: rubricText };
  }
  if (type.includes("sai")) {
    const statements = lines.slice(1).map((line, i) => {
      const m = line.match(/^([a-z])[.)]\s*(.+?)\s*\[(Đúng|Sai)\]$/u);
      if (!m || m[1] !== String.fromCharCode(97 + i)) return fail();
      return { id: m[1], text: m[2].trim(), correct: m[3] === "Đúng" };
    });
    if (statements.length < 2 || statements.length > 12) return fail();
    return { ...base, kind: "TRUE_FALSE", statements };
  }
  if (type === "trả lời ngắn" || type === "điền khuyết") {
    if (lines.length !== 2 || !/^Đáp án:\s*/iu.test(lines[1])) return fail();
    const acceptedAnswers = lines[1]
      .replace(/^Đáp án:\s*/iu, "")
      .split("||")
      .map((s) => s.trim());
    if (
      !acceptedAnswers.length ||
      acceptedAnswers.length > 20 ||
      acceptedAnswers.some((s) => !s || [...s].length > 500)
    )
      return fail();
    return { ...base, kind: "SHORT_ANSWER", acceptedAnswers };
  }
  const left: { id: string; text: string }[] = [],
    choices: string[] = [],
    correctMatches: Record<string, number> = {};
  let answerLine = "";
  for (const line of lines.slice(1)) {
    const l = line.match(/^([a-z])[.)]\s*(.+)$/u),
      right = line.match(/^([A-Z])[.)]\s*(.+)$/u);
    if (l && !choices.length && !answerLine) {
      if (l[1] !== String.fromCharCode(97 + left.length)) return fail();
      left.push({ id: l[1], text: l[2] });
    } else if (right && !answerLine) {
      if (right[1] !== String.fromCharCode(65 + choices.length)) return fail();
      choices.push(right[2]);
    } else if (/^Ghép:\s*/u.test(line) && !answerLine)
      answerLine = line.replace(/^Ghép:\s*/u, "");
    else return fail();
  }
  if (
    left.length < 2 ||
    left.length > 26 ||
    choices.length < left.length ||
    choices.length > 26 ||
    !answerLine
  )
    return fail();
  for (const pair of answerLine.split(";")) {
    const m = pair.trim().match(/^([a-z])\s*-\s*([A-Z])$/u);
    if (
      !m ||
      correctMatches[m[1]] !== undefined ||
      !left.some((p) => p.id === m[1]) ||
      m[2].charCodeAt(0) - 65 >= choices.length
    )
      return fail();
    correctMatches[m[1]] = m[2].charCodeAt(0) - 65;
  }
  if (
    Object.keys(correctMatches).length !== left.length ||
    new Set(Object.values(correctMatches)).size !== left.length
  )
    return fail();
  return { ...base, kind: "MATCHING", left, choices, correctMatches };
}
