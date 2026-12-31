"use client";

import AddIcon from "@mui/icons-material/Add";
import dayjs from "dayjs";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import NextLink from "next/link";
import React from "react";
import { GridColDef, GridColumnVisibilityModel } from "@mui/x-data-grid";

import BaseDataGrid from "@/components/DataGrid";
import ConfirmDialog from "@/components/ConfirmDialog";
import PageHeader from "@/components/layout/PageHeader";
import FormDialog from "@/components/FormDialog";
import LinkTabs from "@/components/navigation/LinkTabs";
import StatusChip from "@/components/StatusChip";
import RenderMenu from "@/components/grid/RenderMenu";
import { useApiMutation } from "@/hooks/use-api-mutation";
import type { ClassOption } from "@/modules/classes";
import type { StaffOption } from "@/modules/persons/staffs";
import type { Session, SessionRange } from "@/modules/sessions";
import SessionFormFields, {
  emptySessionFormValues,
  hasSessionTimes,
  toCreateSessionPayload,
  toSessionFormValues,
  toUpdateSessionPayload,
  type SessionFormValues,
} from "./SessionFormFields";

const formatLocalTime = (value: Date) =>
  dayjs(value).format("MMM D, YYYY · HH:mm");

const rangeHref = (range: SessionRange) => `/sessions?range=${range}`;

const rangeTabs = [
  { label: "This month", href: rangeHref("thisMonth") },
  { label: "Last 7 days", href: rangeHref("last7Days") },
  { label: "Year to date", href: rangeHref("yearToDate") },
  { label: "All", href: rangeHref("all") },
];

const initialColumnVisibilityModel: GridColumnVisibilityModel = {
  id: false,
};

// Hide the `id` column from the list of togglable columns.
const getTogglableColumns = (columns: GridColDef[]) =>
  columns.filter((column) => column.field !== "id").map((c) => c.field);

/** The dialog being shown; edit and delete always carry the session they act on. */
type DialogState =
  | { type: "create" }
  | { type: "edit"; session: Session }
  | { type: "delete"; session: Session };

interface SessionsDashboardProps {
  sessions: Session[];
  classes: ClassOption[];
  teachers: StaffOption[];
  range: SessionRange;
}

export default function SessionsDashboard({
  sessions,
  classes,
  teachers,
  range,
}: SessionsDashboardProps) {
  const mutate = useApiMutation();
  // `dialog` outlives `open` so a closing dialog keeps its content while it animates out.
  const [dialog, setDialog] = React.useState<DialogState | null>(null);
  const [open, setOpen] = React.useState(false);
  const showDialog = (next: DialogState) => {
    setDialog(next);
    setOpen(true);
  };
  const closeDialog = () => setOpen(false);

  const handleCreateSession = async (values: SessionFormValues) => {
    const created = await mutate({
      method: "POST",
      url: "/api/sessions",
      body: toCreateSessionPayload(values),
      successMessage: "Session created successfully",
    });
    if (created) closeDialog();
  };

  const handleUpdateSession = async (
    session: Session,
    values: SessionFormValues,
  ) => {
    const updated = await mutate({
      method: "PUT",
      url: `/api/sessions/${session.id}`,
      body: toUpdateSessionPayload(values),
      successMessage: "Session updated successfully",
    });
    if (updated) closeDialog();
  };

  const handleDeleteSession = async (session: Session) => {
    const deleted = await mutate({
      method: "DELETE",
      url: `/api/sessions/${session.id}`,
      successMessage: "Session deleted successfully",
    });
    if (deleted) closeDialog();
  };

  const columns: GridColDef<Session>[] = [
    {
      field: "id",
      headerName: "id",
      minWidth: 50,
      flex: 1,
    },
    {
      field: "class",
      headerName: "Class",
      minWidth: 200,
      flex: 1,
      valueGetter: (_value, row) => row.class.name,
      renderCell: ({ row, value }) => (
        <Link component={NextLink} href={`/sessions/${row.id}`}>
          {value}
        </Link>
      ),
    },
    {
      field: "teacher",
      headerName: "Teacher",
      minWidth: 150,
      flex: 1,
      valueGetter: (_value, row) => row.teacher.person.name,
    },
    {
      field: "startTime",
      headerName: "Starts",
      minWidth: 180,
      flex: 1,
      valueFormatter: (value) => (value ? formatLocalTime(value) : ""),
    },
    {
      field: "endTime",
      headerName: "Ends",
      minWidth: 180,
      flex: 1,
      valueFormatter: (value) => (value ? formatLocalTime(value) : ""),
    },
    {
      field: "status",
      headerName: "Status",
      minWidth: 110,
      flex: 1,
      renderCell: ({ row }) => <StatusChip status={row.status} />,
    },
    {
      field: "action",
      headerName: "",
      minWidth: 70,
      maxWidth: 70,
      flex: 1,
      sortable: false,
      renderCell: ({ row }) => (
        <RenderMenu
          onEditClick={() => showDialog({ type: "edit", session: row })}
          onDeleteClick={() => showDialog({ type: "delete", session: row })}
        />
      ),
    },
  ];

  const renderFields = (
    mode: "create" | "edit",
    values: SessionFormValues,
    setValues: React.Dispatch<React.SetStateAction<SessionFormValues>>,
  ) => (
    <SessionFormFields
      mode={mode}
      session={values}
      setFormData={setValues}
      classes={classes}
      teachers={teachers}
    />
  );

  return (
    <>
      <PageHeader
        title="Sessions"
        description="Every lesson, its teacher, and whether it went ahead."
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => showDialog({ type: "create" })}
          >
            Add session
          </Button>
        }
      />
      <LinkTabs
        tabs={rangeTabs}
        value={rangeHref(range)}
        ariaLabel="Date range"
      />
      <BaseDataGrid
        data={sessions}
        columns={columns}
        getTogglableColumns={getTogglableColumns}
        initialColumnVisibilityModel={initialColumnVisibilityModel}
      />
      {dialog?.type === "create" && (
        <FormDialog
          open={open}
          title="New session"
          initialValues={emptySessionFormValues}
          canSubmit={hasSessionTimes}
          onClose={closeDialog}
          onSubmit={handleCreateSession}
        >
          {(values, setValues) => renderFields("create", values, setValues)}
        </FormDialog>
      )}
      {dialog?.type === "edit" && (
        <FormDialog
          key={dialog.session.id}
          open={open}
          title="Edit session"
          initialValues={toSessionFormValues(dialog.session)}
          canSubmit={hasSessionTimes}
          onClose={closeDialog}
          onSubmit={(values) => handleUpdateSession(dialog.session, values)}
        >
          {(values, setValues) => renderFields("edit", values, setValues)}
        </FormDialog>
      )}
      {dialog?.type === "delete" && (
        <ConfirmDialog
          open={open}
          title="Delete session"
          message="Permanently delete this session? Only delete a session created by mistake; you cannot undo this. A session with attendance can't be deleted: edit it and set its status to Cancelled instead."
          confirmLabel="Delete"
          onClose={closeDialog}
          onConfirm={() => handleDeleteSession(dialog.session)}
        />
      )}
    </>
  );
}
