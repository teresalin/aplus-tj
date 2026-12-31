import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import { Fragment, type ReactNode } from "react";

import { DRAWER_WIDTH } from "./constants";
import SideNav, { type SideNavUser } from "./SideNav";

/** Permanent side navigation plus the main content area. */
export default function AppShell({
  user,
  children,
}: {
  user: SideNavUser | null;
  children: ReactNode;
}) {
  return (
    <Box sx={{ display: "flex" }}>
      <Drawer
        variant="permanent"
        sx={{ width: DRAWER_WIDTH, flexShrink: 0 }}
        PaperProps={{ sx: { width: DRAWER_WIDTH } }}
      >
        <Box sx={{ overflow: "auto" }}>
          <SideNav user={user} />
        </Box>
      </Drawer>
      <Box component="main" sx={{ flexGrow: 1, overflowX: "hidden", p: 3 }}>
        <Box sx={{ p: 3, overflowX: "hidden" }}>
          {/* The keyed Fragment works around a hydration bug in the React that
              Next.js 15.5 bundles: a DOM element whose direct child is still
              loading fails to hydrate (React error #418). React 19.3 fixes it. */}
          <Fragment key="page">{children}</Fragment>
        </Box>
      </Box>
    </Box>
  );
}
