import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ClassSizes from "./ClassSizes";

const sizes = (capacity: number | null) =>
  render(
    <ClassSizes
      classes={[
        { id: "1", name: "Math", capacity, _count: { classStudents: 3 } },
      ]}
    />,
  );

describe("ClassSizes", () => {
  it("says so when there are no classes", () => {
    expect(render(<ClassSizes classes={[]} />)).toContain("No classes yet.");
  });

  it("shows how full a class is only when it has a capacity", () => {
    expect(sizes(12)).toContain('aria-valuenow="25"');
    expect(sizes(null)).toContain(">3<");
    expect(sizes(null)).not.toContain("progressbar");
  });
});
