"use client";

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

import Brand from "./Brand";
import ColorModeButton from "./ColorModeButton";

export interface SideNavUser {
  name?: string | null;
  email?: string | null;
}

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  /** Path prefix that marks the item as selected (defaults to `href`). */
  activePrefix?: string;
}

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Teaching",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: <HomeIcon /> },
      { href: "/schedules", label: "Schedule", icon: <CalendarMonthIcon /> },
      { href: "/sessions", label: "Sessions", icon: <ScheduleIcon /> },
      {
        href: "/attendance",
        label: "Attendance",
        icon: <EventAvailableIcon />,
      },
      { href: "/assignments", label: "Assignments", icon: <AssignmentIcon /> },
    ],
  },
  {
    label: "Management",
    items: [
      { href: "/classes", label: "Classes", icon: <SchoolIcon /> },
      {
        href: "/persons/students",
        label: "People",
        icon: <GroupIcon />,
        activePrefix: "/persons",
      },
      { href: "/billing", label: "Billing", icon: <PaymentsIcon /> },
      {
        href: "/settings/general",
        label: "Settings",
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
  const pathname = usePathname() ?? "";
  const displayName = user.name ?? user.email ?? "Signed in";

  return (
    <Stack sx={{ height: "100%" }}>
      <Box sx={{ px: 2.5, py: 2.5 }}>
        <Brand href="/dashboard" onClick={onNavigate} />
      </Box>
      <Box
        component="nav"
        aria-label="Main"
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
                {group.label}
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
                    <ListItemText primary={item.label} />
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
          <Tooltip title="Sign out">
            <IconButton aria-label="Sign out" href="/api/auth/signout">
              <LogoutIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Stack>
    </Stack>
  );
}
