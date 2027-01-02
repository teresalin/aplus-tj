import type { SetStateAction } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
  dialog: vi.fn(),
  search: vi.fn(),
  button: vi.fn(),
}));
vi.mock("@/hooks/use-api-mutation", () => ({
  useApiMutation: () => mocks.mutate,
}));
vi.mock("@/components/FormDialog", () => ({
  default: (props: object) => {
    mocks.dialog(props);
    return null;
  },
}));
vi.mock("@mui/material/Autocomplete", () => ({
  default: (props: object) => {
    mocks.search(props);
    return null;
  },
}));
vi.mock("@mui/material/Button", () => ({
  default: (props: object) => {
    mocks.button(props);
    return null;
  },
}));
// Its date picker needs a provider.
vi.mock(
  "@/modules/persons/parents/components/ParentFormFields",
  async (original) => ({
    ...(await original<object>()),
    default: () => null,
  }),
);

import LinkDialog from "./LinkDialog";

const mei = {
  id: "mei",
  name: "Test Mei",
  preferredName: null,
  phone: "0900",
  email: null,
};

/** The dialog as a user sees it; static rendering keeps no state, so the test does. */
function openDialog(adding: "parent" | "student", personId: string) {
  render(
    <LinkDialog
      open
      onClose={vi.fn()}
      adding={adding}
      personId={personId}
      options={[mei]}
      suggestBillingContact={false}
    />,
  );
  const props = mocks.dialog.mock.lastCall![0];
  let values = { ...props.initialValues, relationship: "Mother" };
  const setValues = (update: SetStateAction<typeof values>) => {
    values = typeof update === "function" ? update(values) : update;
  };
  const draw = () => render(<>{props.children(values, setValues)}</>);
  const search = () => {
    draw();
    return mocks.search.mock.lastCall![0];
  };
  return {
    type: (text: string) => search().onInputChange(null, text, "input"),
    leaveField: () => search().onInputChange(null, "", "reset"),
    choose: (person: typeof mei) => search().onChange(null, person),
    shown: () => search().inputValue,
    addNewParent: () => {
      mocks.button.mockClear();
      draw();
      mocks.button.mock.calls
        .find(([button]) => button.children === "Add a new parent")![0]
        .onClick();
    },
    canSubmit: () => props.canSubmit(values),
    submit: async () => {
      await props.onSubmit(values);
      return mocks.mutate.mock.lastCall![0];
    },
  };
}

beforeEach(() => vi.clearAllMocks());

describe("LinkDialog", () => {
  it.each([
    ["parent", "alice", "alice", "mei"],
    ["student", "nan", "mei", "nan"],
  ] as const)(
    "links a chosen %s with the ids the right way round",
    async (adding, personId, studentId, parentId) => {
      const dialog = openDialog(adding, personId);
      dialog.choose(mei);
      const { url, body } = await dialog.submit();
      expect(url).toBe(`/api/persons/students/${studentId}/parents`);
      expect(body).toEqual({
        parentId,
        relationship: "Mother",
        billingContact: false,
      });
    },
  );

  it("can't be saved until someone is chosen, or after typing over them", () => {
    const dialog = openDialog("parent", "alice");
    dialog.type("Test");
    expect(dialog.canSubmit()).toBe(false);
    dialog.choose(mei);
    expect(dialog.shown()).toBe("Test Mei");
    expect(dialog.canSubmit()).toBe(true);
    dialog.type("Test Jane");
    expect(dialog.canSubmit()).toBe(false);
  });

  it("starts a new parent from the search and sends it instead of an id", async () => {
    const dialog = openDialog("parent", "alice");
    dialog.type("Test Jane");
    dialog.leaveField();
    dialog.addNewParent();
    expect(dialog.canSubmit()).toBe(true);
    const { url, body } = await dialog.submit();
    expect(url).toBe("/api/persons/students/alice/parents");
    expect(body.newParent).toMatchObject({ name: "Test Jane" });
    expect(body).not.toHaveProperty("parentId");
  });
});
