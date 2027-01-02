import type { LandingContent } from "./types";
import { en } from "./content/en";
import { id } from "./content/id";
import { ja } from "./content/ja";
import { ko } from "./content/ko";
import { ms } from "./content/ms";
import { th } from "./content/th";
import { vi } from "./content/vi";
import { zhCN } from "./content/zh-CN";
import { zhHK } from "./content/zh-HK";
import { zhTW } from "./content/zh-TW";

type Landing = {
  /** The language's own name. */
  name: string;
  content: LandingContent;
  /** Chinese, Japanese and Korean share characters but draw them differently. */
  font?: string;
};

/** One public page per language. English is at "/", the others at "/<code>". */
export const LANDINGS = {
  en: { name: "English", content: en },
  "zh-TW": { name: "繁體中文(台灣)", content: zhTW },
  "zh-HK": {
    name: "繁體中文(香港)",
    content: zhHK,
    font: '"PingFang HK", "Microsoft JhengHei", "Noto Sans HK"',
  },
  "zh-CN": {
    name: "简体中文",
    content: zhCN,
    font: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC"',
  },
  ja: {
    name: "日本語",
    content: ja,
    font: '"Hiragino Sans", "Yu Gothic UI", "Meiryo", "Noto Sans JP"',
  },
  ko: {
    name: "한국어",
    content: ko,
    font: '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR"',
  },
  vi: { name: "Tiếng Việt", content: vi },
  th: {
    name: "ไทย",
    content: th,
    font: '"Sukhumvit Set", "Leelawadee UI", "Noto Sans Thai"',
  },
  id: { name: "Bahasa Indonesia", content: id },
  ms: { name: "Bahasa Melayu", content: ms },
} as const satisfies Record<string, Landing>;

export type Language = keyof typeof LANDINGS;

export const LANGUAGES = Object.keys(LANDINGS) as Language[];

export const landingOf = (language: Language): Landing => LANDINGS[language];

export const landingPath = (language: Language) =>
  language === "en" ? "/" : `/${language}`;

/** The language whose page is at this path, if there is one. */
export const languageAt = (pathname: string) =>
  LANGUAGES.find((language) => landingPath(language) === pathname);

/** Tells the root layout which language a landing page is in. */
export const LANGUAGE_HEADER = "x-landing-language";
