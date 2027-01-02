// @vitest-environment happy-dom
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import TextField from "@mui/material/TextField";
import dayjs from "dayjs";
import { NextIntlClientProvider } from "next-intl";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";

import FormDialog from "@/components/FormDialog";
import AppProviders from "@/components/providers/AppProviders";
import { LOCALE_COOKIE, parseLocale } from "@/i18n/locale";
import { messages } from "@/i18n/messages";
import LanguageButton from "./LanguageButton";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ refresh }),
}));
vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);
afterEach(() => act(() => root.unmount()));

/** Renders the page in the cookie's language, as the server does. */
function renderPage() {
  const locale = parseLocale(
    document.cookie.match(`${LOCALE_COOKIE}=([^;]*)`)?.[1],
  );
  root.render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      <AppProviders initialMode="light">
        <LanguageButton />
        <FormDialog
          open
          title="Edit"
          initialValues={{ name: "", date: dayjs("2026-03-15") }}
          onClose={vi.fn()}
          onSubmit={vi.fn()}
        >
          {(values, setValues) => (
            <>
              <TextField
                value={values.name}
                onChange={(e) => setValues({ ...values, name: e.target.value })}
                inputProps={{ "data-testid": "name" }}
              />
              <DatePicker value={values.date} />
            </>
          )}
        </FormDialog>
      </AppProviders>
    </NextIntlClientProvider>,
  );
}

const find = <T extends Element>(selector: string) => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`No ${selector}`);
  return element;
};

function type(input: HTMLInputElement, text: string) {
  // React only notices a change made through the element's own setter.
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )!.set!.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

const dateText = () =>
  [...document.querySelectorAll<HTMLInputElement>("form input")].at(-1)?.value;

it("switches the language, and keeps an open dialog and its input", () => {
  refresh.mockImplementation(renderPage);
  act(renderPage);
  const name = find<HTMLInputElement>('[data-testid="name"]');
  act(() => type(name, "Unsaved"));
  expect(dateText()).toContain("03/15/2026");

  act(() => find<HTMLElement>('[aria-label="Change language"]').click());
  expect(find('[role="menuitemradio"][aria-checked="true"]').textContent).toBe(
    "English",
  );
  act(() => find<HTMLElement>('[lang="zh-TW"]').click());

  expect(refresh).toHaveBeenCalledOnce();
  find('[aria-label="變更語言"]');
  // The same element, not a new one with the same text.
  expect(find('[data-testid="name"]')).toBe(name);
  expect(name.value).toBe("Unsaved");
  expect(dateText()).toContain("2026/03/15");
});
