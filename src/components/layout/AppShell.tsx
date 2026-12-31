"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import MenuIcon from "@mui/icons-material/Menu";
import type { Theme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { Fragment, useState, type ReactNode } from "react";

import Brand from "./Brand";
import ColorModeButton from "./ColorModeButton";
import { DRAWER_WIDTH } from "./constants";
import SideNav, { type SideNavUser } from "./SideNav";

const topBarSx = {
  position: "sticky",
  top: 0,
  zIndex: "appBar",
  alignItems: "center",
  gap: 1,
  px: 2,
  height: 64,
  bgcolor: "background.paper",
  borderBottom: 1,
  borderColor: "divider",
} as const;

/**
 * Navigation plus the main content area: a fixed sidebar on wide screens, a
 * top bar with a menu on narrow ones. Signed-out visitors only get a top bar.
 */
export default function AppShell({
  user,
  children,
}: {
  user: SideNavUser | null;
  children: ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  // Hiding the open menu with CSS alone would leave the page locked behind it.
  const wide = useMediaQuery<Theme>((theme) => theme.breakpoints.up("md"));
  if (wide && menuOpen) setMenuOpen(false);

  return (
    <Box sx={{ display: { md: "flex" }, minHeight: "100dvh" }}>
      {user && (
        <>
          <Drawer
            variant="permanent"
            sx={{
              display: { xs: "none", md: "block" },
              width: DRAWER_WIDTH,
              flexShrink: 0,
            }}
            PaperProps={{ sx: { width: DRAWER_WIDTH } }}
          >
            <SideNav user={user} />
          </Drawer>
          <Drawer
            open={menuOpen}
            onClose={closeMenu}
            sx={{ display: { md: "none" } }}
            PaperProps={{ sx: { width: DRAWER_WIDTH } }}
          >
            <SideNav user={user} onNavigate={closeMenu} />
          </Drawer>
        </>
      )}
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Box
          component="header"
          sx={{
            ...topBarSx,
            display: { xs: "flex", md: user ? "none" : "flex" },
          }}
        >
          {user && (
            <IconButton
              aria-label="Open menu"
              edge="start"
              onClick={() => setMenuOpen(true)}
            >
              <MenuIcon />
            </IconButton>
          )}
          <Brand href={user ? "/dashboard" : "/"} />
          <Box sx={{ flexGrow: 1 }} />
          <ColorModeButton />
          {!user && <Button href="/api/auth/signin">Sign in</Button>}
        </Box>
        <Box
          component="main"
          sx={{
            maxWidth: 1280,
            mx: "auto",
            px: { xs: 2, md: 4 },
            py: { xs: 3, md: 4 },
          }}
        >
          {/* The keyed Fragment works around a hydration bug in the React that
              Next.js 15.5 bundles: a DOM element whose direct child is still
              loading fails to hydrate (React error #418). React 19.3 fixes it. */}
          <Fragment key="page">{children}</Fragment>
        </Box>
      </Box>
    </Box>
  );
}
