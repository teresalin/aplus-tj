"use client";

import React from "react";
import Box from "@mui/material/Box";
import DownloadIcon from "@mui/icons-material/FileDownloadOutlined";
import FilterListIcon from "@mui/icons-material/FilterList";
import TableRowsIcon from "@mui/icons-material/TableRowsOutlined";
import ViewColumnIcon from "@mui/icons-material/ViewColumnOutlined";
import { useTranslations } from "next-intl";
import {
  GridToolbarColumnsButton,
  GridToolbarContainer,
  GridToolbarDensitySelector,
  GridToolbarExport,
  GridToolbarFilterButton,
  GridToolbarQuickFilter,
} from "@mui/x-data-grid";

export interface CustomToolbarProps {
  setButtonEl: React.Dispatch<React.SetStateAction<HTMLButtonElement | null>>;
}

// Lets DataGrid's slotProps.toolbar accept this toolbar's own prop.
declare module "@mui/x-data-grid" {
  interface ToolbarPropsOverrides {
    setButtonEl: CustomToolbarProps["setButtonEl"];
  }
}

const buttonSx = { color: "text.secondary", minHeight: 36, px: 1.25 };

export default function CustomToolBar({ setButtonEl }: CustomToolbarProps) {
  const t = useTranslations("Grid");

  return (
    <GridToolbarContainer
      sx={{ justifyContent: "space-between", gap: 1, p: 1.5 }}
    >
      <GridToolbarQuickFilter
        variant="outlined"
        size="small"
        sx={{ p: 0, width: { xs: "100%", sm: 260 } }}
      />
      <Box sx={{ display: "flex", flexWrap: "wrap" }}>
        <GridToolbarColumnsButton
          ref={setButtonEl}
          slotProps={{
            button: { startIcon: <ViewColumnIcon />, sx: buttonSx },
            tooltip: { title: t("chooseColumns") },
          }}
        />
        <GridToolbarFilterButton
          ref={setButtonEl}
          slotProps={{
            button: { startIcon: <FilterListIcon />, sx: buttonSx },
          }}
        />
        <GridToolbarDensitySelector
          slotProps={{
            button: { startIcon: <TableRowsIcon />, sx: buttonSx },
            tooltip: { title: t("rowHeight") },
          }}
        />
        <GridToolbarExport
          slotProps={{
            button: { startIcon: <DownloadIcon />, sx: buttonSx },
          }}
        />
      </Box>
    </GridToolbarContainer>
  );
}
