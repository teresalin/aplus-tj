"use client";

import React from "react";
import DownloadForOfflineIcon from "@mui/icons-material/DownloadForOffline";
import FilterListIcon from "@mui/icons-material/FilterList";
import Grid from "@mui/material/Grid";
import TableRowsIcon from "@mui/icons-material/TableRows";
import ViewColumnIcon from "@mui/icons-material/ViewColumn";
import {
  GridToolbarContainer,
  GridToolbarFilterButton,
  GridToolbarColumnsButton,
  GridToolbarDensitySelector,
  GridToolbarExport,
  GridToolbarQuickFilter,
} from "@mui/x-data-grid";

export interface CustomToolbarProps {
  children?: React.ReactNode;
  setButtonEl: React.Dispatch<React.SetStateAction<HTMLButtonElement | null>>;
}

// Lets DataGrid's slotProps.toolbar accept this toolbar's own prop.
declare module "@mui/x-data-grid" {
  interface ToolbarPropsOverrides {
    setButtonEl: CustomToolbarProps["setButtonEl"];
  }
}

const buttonSx = {
  padding: 0,
  minHeight: 0,
  minWidth: 0,
  borderRadius: 5,
  "& .MuiButton-startIcon": {
    "& > *:first-of-type": { fontSize: 24 },
    margin: 0,
    padding: "4px",
  },
};

function CustomToolBar({ children, setButtonEl }: CustomToolbarProps) {
  return (
    <GridToolbarContainer
      sx={{ direction: "row", justifyContent: "space-between" }}
    >
      <Grid item>
        <GridToolbarQuickFilter sx={{ marginLeft: 1 }} />
      </Grid>
      <Grid item>
        {children}
        <GridToolbarColumnsButton
          ref={setButtonEl}
          slotProps={{
            button: { startIcon: <ViewColumnIcon />, sx: buttonSx },
            tooltip: { title: "Column visibility" },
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
            tooltip: { title: "Density" },
          }}
        />
        <GridToolbarExport
          slotProps={{
            button: { startIcon: <DownloadForOfflineIcon />, sx: buttonSx },
            tooltip: { title: "Export" },
          }}
        />
      </Grid>
    </GridToolbarContainer>
  );
}

export default CustomToolBar;
