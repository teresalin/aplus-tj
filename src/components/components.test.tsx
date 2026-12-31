import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it } from "vitest";
import EmptyState from "./EmptyState";
import PageHeader from "./layout/PageHeader";
import { DetailList } from "./Section";

describe("PageHeader", () => {
  it("shows the back link and description only when given", () => {
    expect(render(<PageHeader title="Class" />)).not.toMatch(/<a |<p/);

    const html = render(
      <PageHeader
        title="Class"
        description="Grade 3"
        back={{ href: "/classes", label: "Classes" }}
      />,
    );
    expect(html).toContain('href="/classes"');
    expect(html).toContain("Grade 3");
  });
});

describe("EmptyState", () => {
  it("shows the description and action only when given", () => {
    expect(render(<EmptyState icon={null} title="Empty" />)).not.toMatch(
      /<button|<p/,
    );

    const html = render(
      <EmptyState
        icon={null}
        title="Empty"
        description="Add one"
        action={<button>Add</button>}
      />,
    );
    expect(html).toContain("Add one");
    expect(html).toContain("<button>Add</button>");
  });
});

describe("DetailList", () => {
  it("shows a dash only for a missing value", () => {
    const list = (value: string | number | null) =>
      render(<DetailList items={[{ label: "Phone", value }]} />);
    expect(list(null)).toContain("—");
    expect(list("")).toContain("—");
    expect(list(0)).not.toContain("—");
  });
});
