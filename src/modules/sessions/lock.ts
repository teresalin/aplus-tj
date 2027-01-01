import "server-only";
import type { Prisma } from "@prisma/client";

/**
 * Locks a session until the transaction ends, so its time, status and
 * attendance can't change meanwhile, and its class, which enrollment changes
 * lock too.
 */
export async function lockSession(
  tx: Prisma.TransactionClient,
  sessionId: string,
): Promise<void> {
  await tx.$queryRaw`
    SELECT s.id FROM session s JOIN class c ON c.id = s.class_id
    WHERE s.id = ${sessionId}::uuid FOR UPDATE`;
}
