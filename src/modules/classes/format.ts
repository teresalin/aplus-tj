/** Enrolled students against the class's places, when it has a limit. */
export function formatClassSize(enrolled: number, capacity: number | null) {
  return capacity === null ? String(enrolled) : `${enrolled} of ${capacity}`;
}
