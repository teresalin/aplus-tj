import type { Prisma, StudentParent } from "@prisma/client";

/** What the linking dialog searches and shows about a person. */
export const personOptionSelect = {
  id: true,
  name: true,
  preferredName: true,
  phone: true,
  email: true,
} as const satisfies Prisma.PersonSelect;

export type PersonOption = Prisma.PersonGetPayload<{
  select: typeof personOptionSelect;
}>;

/** A link seen from one side; `person` is the parent or student on the other. */
export type FamilyLink = Pick<
  StudentParent,
  "id" | "relationship" | "billingContact"
> & { person: PersonOption };
