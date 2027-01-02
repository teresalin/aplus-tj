import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";

import { LOCALE_COOKIE, parseLocale } from "./locale";
import { messages } from "./messages";

/** The language and texts of a request. next-intl's plugin loads this file. */
export default getRequestConfig(async () => {
  const locale = parseLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  return { locale, messages: messages[locale] };
});
