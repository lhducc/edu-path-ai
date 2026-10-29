import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NumberInput } from "../src/shared/ui/NumberInput";

it("keeps zero, blank and decimal values distinct and retains native constraints", () => {
  for (const value of [0, "", 0.25]) {
    const html = renderToStaticMarkup(
      <NumberInput
        aria-label="Điểm"
        value={value}
        min={0}
        max={10}
        step={0.0001}
        required
        onChange={() => {}}
      />,
    );
    expect(html).toContain(`value="${value}"`);
    expect(html).toContain('type="number"');
    expect(html).toContain('min="0"');
    expect(html).toContain('max="10"');
    expect(html).toContain('step="0.0001"');
    expect(html).toContain('required=""');
  }
});
