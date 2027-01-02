import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/use-api-mutation", () => ({ useApiMutation: () => vi.fn() }));

import type { FamilyLink } from "@/modules/persons/student-parents";
import FamilyLinksSection, { toLinkChanges } from "./FamilyLinksSection";

const link: FamilyLink = {
  id: "link",
  relationship: "Mother",
  billingContact: true,
  person: {
    id: "mei",
    name: "Test Mei",
    preferredName: null,
    phone: "0900",
    email: null,
  },
};
const section = (
  links: FamilyLink[],
  props: Partial<Parameters<typeof FamilyLinksSection>[0]> = {},
) =>
  render(
    <FamilyLinksSection
      listing="parent"
      personId="alice"
      links={links}
      options={[]}
      {...props}
    />,
  );

describe("FamilyLinksSection", () => {
  it("lets only admins change links", () => {
    expect(section([link])).toMatch(/Link parent.*Edit.*Remove/);
    const readOnly = section([link], { options: null });
    expect(readOnly).toContain("/persons/parents/mei/details");
    expect(readOnly).toContain("Billing contact");
    expect(readOnly).not.toContain("<button");
  });

  it("says when a student has no billing contact", () => {
    const missing = "No parent is marked";
    const unmarked = [{ ...link, billingContact: false }];
    expect(section(unmarked)).toContain(missing);
    expect(section([link])).not.toContain(missing);
    expect(section([])).toContain("No parents linked");
    // The parent's page doesn't know about the student's other parents.
    expect(section(unmarked, { listing: "student" })).not.toContain(missing);
  });
});

describe("toLinkChanges", () => {
  it("sends only what changed", () => {
    expect(toLinkChanges(link, link)).toEqual({});
    expect(
      toLinkChanges(link, { relationship: "Other", billingContact: true }),
    ).toEqual({ relationship: "Other" });
    expect(
      toLinkChanges(link, { relationship: "Mother", billingContact: false }),
    ).toEqual({ billingContact: false });
  });
});
