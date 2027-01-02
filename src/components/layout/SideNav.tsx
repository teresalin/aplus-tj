"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import AssignmentIcon from "@mui/icons-material/AssignmentOutlined";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonthOutlined";
import EventAvailableIcon from "@mui/icons-material/EventAvailableOutlined";
import GroupIcon from "@mui/icons-material/GroupOutlined";
import HomeIcon from "@mui/icons-material/HomeOutlined";
import IconButton from "@mui/material/IconButton";
import Link from "next/link";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import ListSubheader from "@mui/material/ListSubheader";
import LogoutIcon from "@mui/icons-material/LogoutOutlined";
import PaymentsIcon from "@mui/icons-material/PaymentsOutlined";
import ScheduleIcon from "@mui/icons-material/ScheduleOutlined";
import SchoolIcon from "@mui/icons-material/SchoolOutlined";
import SettingsIcon from "@mui/icons-material/SettingsOutlined";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import type { Messages } from "@/i18n/messages";
import Brand from "./Brand";
import ColorModeButton from "./ColorModeButton";
import LanguageButton from "./LanguageButton";

export interface SideNavUser {
  name?: string | null;
  email?: string | null;
}

type NavLabel = keyof Messages["Navigation"];

interface NavItem {
  href: string;
  label: NavLabel;
  icon: ReactNode;
  /** Path prefix that marks the item as selected (defaults to `href`). */
  activePrefix?: string;
}

const navGroups: { label: NavLabel; items: NavItem[] }[] = [
  {
    label: "teaching",
    items: [
      { href: "/dashboard", label: "dashboard", icon: <HomeIcon /> },
      { href: "/schedules", label: "schedule", icon: <CalendarMonthIcon /> },
      { href: "/sessions", label: "sessions", icon: <ScheduleIcon /> },
      {
        href: "/attendance",
        label: "attendance",
        icon: <EventAvailableIcon />,
      },
      { href: "/assignments", label: "assignments", icon: <AssignmentIcon /> },
    ],
  },
  {
    label: "management",
    items: [
      { href: "/classes", label: "classes", icon: <SchoolIcon /> },
      {
        href: "/persons/students",
        label: "people",
        icon: <GroupIcon />,
        activePrefix: "/persons",
      },
      { href: "/billing", label: "billing", icon: <PaymentsIcon /> },
      {
        href: "/settings/general",
        label: "settings",
        icon: <SettingsIcon />,
        activePrefix: "/settings",
      },
    ],
  },
];

const itemSx = {
  borderRadius: 1,
  minHeight: 44,
  color: "text.secondary",
  "& .MuiListItemIcon-root": { minWidth: 38, color: "inherit" },
  "&.Mui-selected": { color: "primary.main" },
  "& .MuiListItemText-primary": { fontSize: 15, fontWeight: 600 },
};

export default function SideNav({
  user,
  onNavigate,
}: {
  user: SideNavUser;
  onNavigate?: () => void;
}) {
  const t = useTranslations("Navigation");
  const tShell = useTranslations("Shell");
  const pathname = usePathname() ?? "";
  const displayName = user.name ?? user.email ?? tShell("signedIn");

  return (
    <Stack sx={{ height: "100%" }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ pl: 2.5, pr: 1.5, py: 2.5 }}
      >
        <Brand href="/dashboard" onClick={onNavigate} />
        <LanguageButton />
      </Stack>
      <Box
        component="nav"
        aria-label={t("main")}
        sx={{ flexGrow: 1, overflowY: "auto", px: 1.5 }}
      >
        {navGroups.map((group) => (
          <List
            key={group.label}
            subheader={
              <ListSubheader
                component="div"
                sx={{
                  bgcolor: "transparent",
                  position: "static",
                  px: 1.5,
                  lineHeight: "36px",
                }}
              >
                {t(group.label)}
              </ListSubheader>
            }
          >
            {group.items.map((item) => {
              const selected = pathname.startsWith(
                item.activePrefix ?? item.href,
              );
              return (
                <ListItem key={item.href} disablePadding sx={{ mb: 0.25 }}>
                  <ListItemButton
                    component={Link}
                    href={item.href}
                    onClick={onNavigate}
                    selected={selected}
                    aria-current={selected ? "page" : undefined}
                    sx={itemSx}
                  >
                    <ListItemIcon>{item.icon}</ListItemIcon>
                    <ListItemText primary={t(item.label)} />
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        ))}
      </Box>
      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        sx={{ p: 1.5, borderTop: 1, borderColor: "divider" }}
      >
        <Avatar
          sx={{
            width: 34,
            height: 34,
            fontSize: 15,
            bgcolor: "secondary.main",
          }}
        >
          {displayName.charAt(0).toUpperCase()}
        </Avatar>
        <Typography
          variant="body2"
          noWrap
          title={user.email ?? undefined}
          sx={{ flexGrow: 1, fontWeight: 600 }}
        >
          {displayName}
        </Typography>
        <Box sx={{ display: "flex" }}>
          <ColorModeButton />
          <Tooltip title={tShell("signOut")}>
            <IconButton aria-label={tShell("signOut")} href="/api/auth/signout">
              <LogoutIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Stack>
    </Stack>
  );
}
