import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AssignmentList from "./AssignmentList";

const assignment = {
  id: "1",
  name: "Quiz",
  description: "Unit 7",
  dueDate: new Date("2026-03-10T00:00:00Z"),
};

describe("AssignmentList", () => {
  it("says so when nothing is due", () => {
    expect(render(<AssignmentList assignments={[]} />)).toContain(
      "Nothing due right now.",
    );
  });

  it("prefers the class name over the description", () => {
    const html = render(
      <AssignmentList
        assignments={[{ ...assignment, class: { id: "c", name: "Math" } }]}
      />,
    );
    expect(html).toContain("Mar 10");
    expect(html).toContain("Math");
    expect(html).not.toContain("Unit 7");
    expect(html).toContain("noWrap");
  });

  it("falls back to the description and a missing-date label", () => {
    const html = render(
      <AssignmentList assignments={[{ ...assignment, dueDate: null }]} />,
    );
    expect(html).toContain("No date");
    // Descriptions can be long, and this may be the only place to read them.
    expect(html).not.toContain("noWrap");
    expect(html).toContain("Unit 7");
  });
});
