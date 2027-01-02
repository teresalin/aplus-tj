import type { Locale } from "../locale";
import en from "./en.json";
import zhTW from "./zh-TW.json";

export type Messages = typeof en;

// The type makes a missing translation fail the type check.
export const messages: Record<Locale, Messages> = { en, "zh-TW": zhTW };
