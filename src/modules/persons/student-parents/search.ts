import type { PersonOption } from "./types";

const separators = /[\s()+.-]/g;
const isPhoneQuery = (query: string) =>
  /^\d+$/.test(query.replace(separators, ""));

/** Whether a person's name, phone number or email contains the typed text. */
export function matchesPerson(person: PersonOption, typed: string): boolean {
  const query = typed.trim().toLowerCase();
  if (
    [person.name, person.preferredName, person.email, person.phone].some(
      (value) => value?.toLowerCase().includes(query),
    )
  ) {
    return true;
  }
  // Staff write phone numbers with and without spaces and dashes.
  return (
    isPhoneQuery(query) &&
    !!person.phone
      ?.replace(separators, "")
      .includes(query.replace(separators, ""))
  );
}

/** Starts a new parent from a search that found nobody. */
export function searchedDetails(typed: string) {
  const query = typed.trim();
  if (query.includes("@")) return { email: query };
  return isPhoneQuery(query) ? { phone: query } : { name: query };
}
