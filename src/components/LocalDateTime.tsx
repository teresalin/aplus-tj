"use client";

import dayjs from "dayjs";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Formats a timestamp in the viewer's timezone. Empty until after hydration,
 * since the server's timezone can differ from the browser's.
 */
export default function LocalDateTime({
  value,
  format,
}: {
  value: Date;
  format: string;
}) {
  const text = useSyncExternalStore(
    subscribe,
    () => dayjs(value).format(format),
    () => "",
  );

  return <>{text}</>;
}
