"use client";

import { GridColDef, GridColumnVisibilityModel } from "@mui/x-data-grid";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import IconButton from "@mui/material/IconButton";
import Link from "next/link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import StatusChip from "@/components/StatusChip";
import { formatDate } from "@/lib/dates";
import BaseDataGrid from "@/components/DataGrid";
import { addWeeks, type AttendanceRow } from "@/modules/attendance";

const initialColumnVisibilityModel: GridColumnVisibilityModel = {
  id: false,
};

export default function WeeklyAttendanceGrid({
  classId,
  dates,
  rows,
}: {
  classId: string;
  dates: string[];
  rows: AttendanceRow[];
}) {
  const columns: GridColDef<AttendanceRow>[] = [
    { field: "id", headerName: "ID", width: 70 },
    { field: "name", headerName: "Name", width: 130 },
    ...dates.map(
      (date): GridColDef<AttendanceRow> => ({
        field: date,
        headerName: formatDate(date, "ddd, MMM D"),
        width: 130,
        valueGetter: (_value, row) => row.attendance[date],
        renderCell: ({ row }) => {
          const status = row.attendance[date];
          return status && <StatusChip status={status} />;
        },
      }),
    ),
  ];

  const weekHref = (weeks: number) =>
    `/attendance/${classId}?week=${addWeeks(dates[0], weeks)}`;

  return (
    <>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
        <IconButton
          aria-label="Previous week"
          component={Link}
          href={weekHref(-1)}
        >
          <ChevronLeftIcon />
        </IconButton>
        <Typography sx={{ fontWeight: 600 }}>
          {formatDate(dates[0], "MMM D")} –{" "}
          {formatDate(dates[6], "MMM D, YYYY")}
        </Typography>
        <IconButton aria-label="Next week" component={Link} href={weekHref(1)}>
          <ChevronRightIcon />
        </IconButton>
      </Stack>
      <BaseDataGrid
        data={rows}
        columns={columns}
        initialColumnVisibilityModel={initialColumnVisibilityModel}
      />
    </>
  );
}
