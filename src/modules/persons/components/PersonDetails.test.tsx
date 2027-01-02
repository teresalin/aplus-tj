import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PersonHeader } from "./PersonDetails";

const person = {
  name: "Test Person",
  gender: null,
  email: null,
  phone: null,
  dateOfBirth: new Date("2015-01-10T00:00:00Z"),
};

describe("PersonHeader", () => {
  it("shows the subtitle only when given", () => {
    const paragraphs = (subtitle?: string) =>
      render(
        <PersonHeader status="Enrolled" person={person} subtitle={subtitle} />,
      ).split(/<p[ >]/).length;
    expect(paragraphs("Teacher")).toBe(paragraphs() + 1);
    expect(
      render(
        <PersonHeader status="Enrolled" person={person} subtitle="Teacher" />,
      ),
    ).toContain(">Teacher<");
  });

  it("shows a status only when given", () => {
    expect(
      render(<PersonHeader person={person} status={null} />),
    ).not.toContain("MuiChip");
    expect(
      render(<PersonHeader person={person} status="Enrolled" />),
    ).toContain("Enrolled");
  });

  it("shows contact details only when known", () => {
    const html = render(<PersonHeader status="Enrolled" person={person} />);
    expect(html).toContain("2015-01-10");
    expect(html).not.toContain("mailto:");
    expect(
      render(
        <PersonHeader
          status="Enrolled"
          person={{ ...person, email: "a@example.com" }}
        />,
      ),
    ).toContain("mailto:a@example.com");
  });
});
