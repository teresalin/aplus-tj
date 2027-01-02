import { expect, it } from "vitest";

import { parseLocale } from "./locale";
import { messages } from "./messages";

it.each([
  ["zh-TW", "zh-TW"],
  ["en", "en"],
  ["fr", "en"],
  ["zh-tw", "en"],
  ["toString", "en"],
  ["", "en"],
  [undefined, "en"],
])("reads the cookie value %s as %s", (value, locale) => {
  expect(parseLocale(value)).toBe(locale);
});

/** Every text by its path, like "Navigation.main". */
function texts(value: object, path = ""): [string, string][] {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === "string"
      ? [[path + key, child] as [string, string]]
      : texts(child, `${path}${key}.`),
  );
}

it("has every text in every language", () => {
  const keys = texts(messages.en).map(([key]) => key);
  for (const translation of Object.values(messages)) {
    const entries = texts(translation);
    expect(entries.map(([key]) => key).sort()).toEqual([...keys].sort());
    expect(entries.filter(([, text]) => !text.trim())).toEqual([]);
  }
});
