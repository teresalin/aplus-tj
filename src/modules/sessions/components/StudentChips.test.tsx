import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it } from "vitest";
import StudentChips from "./StudentChips";

describe("StudentChips", () => {
  it("says None for an empty roster", () => {
    expect(render(<StudentChips students={[]} />)).toContain("None");
  });

  it("links each student", () => {
    const html = render(
      <StudentChips students={[{ id: "s1", name: "Test Student" }]} />,
    );
    expect(html).toContain('href="/persons/students/s1/details"');
    expect(html).not.toContain("None");
  });
});
