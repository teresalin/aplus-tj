import type { Person } from "@prisma/client";
import type { GridColDef, GridColumnVisibilityModel } from "@mui/x-data-grid";

import StatusChip from "@/components/StatusChip";
import { formatDate } from "@/lib/dates";

/** The fields every person list (students, staff, parents) shows. */
export interface PersonRow {
  id: string;
  createdAt: Date;
  person: Pick<
    Person,
    "name" | "gender" | "phone" | "email" | "dateOfBirth" | "active"
  >;
}

/** Grid columns for a person list. */
export function personColumns<R extends PersonRow>(): GridColDef<R>[] {
  return [
    { field: "id", headerName: "ID", minWidth: 50, flex: 1 },
    {
      field: "name",
      headerName: "Name",
      minWidth: 150,
      flex: 1,
      valueGetter: (_value, row) => row.person.name,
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
    {
      field: "active",
      headerName: "Status",
      minWidth: 100,
      flex: 1,
      display: "flex",
      valueGetter: (_value, row) => row.person.active,
      renderCell: ({ value }) => (
        <StatusChip status={value ? "Active" : "Inactive"} />
      ),
    },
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
