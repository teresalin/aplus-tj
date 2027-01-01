import type { Person } from "@prisma/client";
import Link from "@mui/material/Link";
import NextLink from "next/link";
import type { GridColDef, GridColumnVisibilityModel } from "@mui/x-data-grid";

import StatusChip, { type Status } from "@/components/StatusChip";
import { formatDate } from "@/lib/dates";

/** The fields every person list (students, staff, parents) shows. */
export interface PersonRow {
  id: string;
  createdAt: Date;
  person: Pick<Person, "name" | "gender" | "phone" | "email" | "dateOfBirth">;
}

/** Grid columns for the person list at `listPath`, with a status column if it has one. */
export function personColumns<R extends PersonRow>(
  listPath: string,
  statusOf?: (row: R) => Status,
): GridColDef<R>[] {
  const statusColumn: GridColDef<R, Status> | undefined = statusOf && {
    field: "status",
    headerName: "Status",
    minWidth: 120,
    flex: 1,
    display: "flex",
    valueGetter: (_value, row) => statusOf(row),
    renderCell: ({ value }) => value && <StatusChip status={value} />,
  };
  return [
    { field: "id", headerName: "ID", minWidth: 50, flex: 1 },
    {
      field: "name",
      headerName: "Name",
      minWidth: 150,
      flex: 1,
      valueGetter: (_value, row) => row.person.name,
      // Row clicks need a pointer; the link also works from the keyboard.
      renderCell: ({ row, value }) => (
        <Link
          component={NextLink}
          href={`${listPath}/${row.id}/details`}
          onClick={(event) => event.stopPropagation()}
        >
          {value}
        </Link>
      ),
    },
    {
      field: "gender",
      headerName: "Gender",
      minWidth: 100,
      flex: 1,
      valueGetter: (_value, row) => row.person.gender,
    },
    {
      field: "phone",
      headerName: "Phone",
      minWidth: 120,
      flex: 1,
      valueGetter: (_value, row) => row.person.phone,
    },
    {
      field: "email",
      headerName: "Email",
      minWidth: 200,
      flex: 1,
      valueGetter: (_value, row) => row.person.email,
    },
    {
      field: "dateOfBirth",
      headerName: "Date of birth",
      minWidth: 120,
      flex: 1,
      valueGetter: (_value, row) => row.person.dateOfBirth,
      valueFormatter: (value) => formatDate(value),
    },
    ...(statusColumn ? [statusColumn] : []),
    {
      field: "createdAt",
      headerName: "Created on",
      minWidth: 120,
      flex: 1,
      valueFormatter: (value) => formatDate(value),
    },
  ];
}

export const personColumnVisibility: GridColumnVisibilityModel = {
  id: false,
  gender: false,
  createdAt: false,
};

/** Columns users may show or hide (ids and audit fields stay hidden). */
export const getTogglablePersonColumns = (columns: GridColDef[]) =>
  columns
    .filter((column) => column.field !== "id" && column.field !== "createdAt")
    .map((column) => column.field);
