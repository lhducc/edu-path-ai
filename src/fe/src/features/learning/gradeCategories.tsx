export const gradeCategories: Record<string, string> = {
  REGULAR: "Đánh giá thường xuyên",
  MIDTERM: "Giữa kỳ",
  FINAL: "Cuối kỳ",
};

export function GradeCategorySelect({ value = "" }: { value?: string }) {
  return (
    <label>
      Loại điểm
      <select name="category" required defaultValue={value || ""}>
        <option value="">Chọn loại điểm</option>
        {Object.entries(gradeCategories).map(([code, name]) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
