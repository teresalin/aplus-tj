import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/use-api-mutation", () => ({ useApiMutation: () => vi.fn() }));

import { AttendanceFields, changedMarks } from "./RecordAttendanceButton";

const roster = [
  { id: "alice", name: "Test Alice", present: true },
  { id: "bob", name: "Test Bob", present: false },
];
const fields = (marks: Record<string, boolean>) =>
  render(<AttendanceFields roster={roster} marks={marks} onMark={vi.fn()} />);

describe("recording attendance", () => {
  it("sends only the marks that differ from what is recorded", () => {
    expect(changedMarks(roster, { alice: true, bob: false })).toEqual([]);
    expect(changedMarks(roster, { alice: false, bob: true })).toEqual([
      { id: "alice", name: "Test Alice", present: false },
      { id: "bob", name: "Test Bob", present: true },
    ]);
  });

  it("names the students whose recorded attendance will be removed", () => {
    expect(fields({ bob: true })).not.toContain("removes the recorded");
    expect(fields({ alice: false })).toMatch(
      /removes the recorded attendance of.*Test Alice/,
    );
  });
});
