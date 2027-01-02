"use client";

import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Tooltip from "@mui/material/Tooltip";
import TranslateIcon from "@mui/icons-material/Translate";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import {
  LANGUAGE_NAMES,
  LOCALE_COOKIE,
  LOCALES,
  type Locale,
} from "@/i18n/locale";

function rememberLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export default function LanguageButton() {
  const t = useTranslations("Shell");
  const current = useLocale();
  const router = useRouter();
  const menuId = useId();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const choose = (locale: Locale) => {
    setAnchorEl(null);
    rememberLocale(locale);
    // Unlike a reload, this keeps open dialogs and unsaved input.
    router.refresh();
  };

  return (
    <>
      <Tooltip title={t("changeLanguage")}>
        <IconButton
          aria-label={t("changeLanguage")}
          aria-controls={anchorEl ? menuId : undefined}
          aria-expanded={Boolean(anchorEl)}
          aria-haspopup="menu"
          onClick={(event) => setAnchorEl(event.currentTarget)}
        >
          <TranslateIcon />
        </IconButton>
      </Tooltip>
      <Menu
        id={menuId}
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        MenuListProps={{ "aria-label": t("changeLanguage") }}
      >
        {LOCALES.map((locale) => (
          <MenuItem
            key={locale}
            lang={locale}
            role="menuitemradio"
            aria-checked={locale === current}
            selected={locale === current}
            onClick={() => choose(locale)}
          >
            {LANGUAGE_NAMES[locale]}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
