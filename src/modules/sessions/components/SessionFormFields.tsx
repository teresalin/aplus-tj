"use client";

import type { SessionStatus } from "@prisma/client";
import { DateTimePicker } from "@mui/x-date-pickers";
import React from "react";
import dayjs, { type Dayjs } from "dayjs";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import FormSection, { fullRowSx } from "@/components/FormSection";
import type { ClassOption } from "@/modules/classes";
import { selectableTeachers, type StaffOption } from "@/modules/persons/staffs";
import { SESSION_STATUSES, type Session } from "@/modules/sessions";

export interface SessionFormValues {
  classId: string;
  /** Blank when creating means the class's teacher. */
  teacherId: string;
  startTime: Dayjs | null;
  endTime: Dayjs | null;
  status: SessionStatus;
  cancellationReason: string;
  changeReason: string;
}

export const emptySessionFormValues: SessionFormValues = {
  classId: "",
  teacherId: "",
  startTime: null,
  endTime: null,
  status: "Scheduled",
  cancellationReason: "",
  changeReason: "",
};

export function toSessionFormValues(session: Session): SessionFormValues {
  return {
    classId: session.class.id,
    teacherId: session.teacher.id,
    startTime: dayjs(session.startTime),
    endTime: dayjs(session.endTime),
    status: session.status,
    cancellationReason: session.cancellationReason ?? "",
    changeReason: "",
  };
}

/** Request body for creating a session; a blank teacher means the class's teacher. */
export function toCreateSessionPayload(values: SessionFormValues) {
  return {
    classId: values.classId,
    teacherId: values.teacherId || undefined,
    startTime: values.startTime?.toISOString(),
    endTime: values.endTime?.toISOString(),
  };
}

/** Request body for updating a session; a session's class can't change. */
export function toUpdateSessionPayload(values: SessionFormValues) {
  return {
    teacherId: values.teacherId,
    startTime: values.startTime?.toISOString(),
    endTime: values.endTime?.toISOString(),
    status: values.status,
    cancellationReason: values.cancellationReason,
    changeReason: values.changeReason,
  };
}

/** Pickers can hold partial input, so completeness is checked explicitly. */
export function hasSessionTimes(values: SessionFormValues): boolean {
  return Boolean(values.startTime?.isValid() && values.endTime?.isValid());
}

export interface ISessionFormFieldsProps {
  mode: "create" | "edit";
  session: SessionFormValues;
  setFormData: React.Dispatch<React.SetStateAction<SessionFormValues>>;
  classes: ClassOption[];
  teachers: StaffOption[];
}

const SessionFormFields = ({
  mode,
  session,
  setFormData,
  classes,
  teachers,
}: ISessionFormFieldsProps) => {
  const {
    classId,
    teacherId,
    startTime,
    endTime,
    status,
    cancellationReason,
    changeReason,
  } = session;
  const editing = mode === "edit";

  const handleInputChange = <K extends keyof SessionFormValues>(
    field: K,
    value: SessionFormValues[K],
  ) => {
    setFormData((prevData) => ({
      ...prevData,
      [field]: value,
    }));
  };

  return (
    <>
      <FormSection>
        <TextField
          select
          required
          disabled={editing}
          sx={fullRowSx}
          helperText={
            editing &&
            "A session's class can't change, since its attendance belongs to that class."
          }
          id="class"
          name="class"
          label="Class"
          value={classId}
          onChange={(e) => handleInputChange("classId", e.target.value)}
        >
          {classes.map((item) => (
            <MenuItem key={item.id} value={item.id}>
              {item.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          required={editing}
          sx={fullRowSx}
          helperText={
            editing
              ? "Choose another teacher to record a substitute."
              : "Leave blank to use the class's teacher."
          }
          id="teacher"
          name="teacher"
          label="Teacher"
          value={teacherId}
          onChange={(e) => handleInputChange("teacherId", e.target.value)}
        >
          {!editing && (
            <MenuItem value="">
              <em>Class&apos;s teacher</em>
            </MenuItem>
          )}
          {selectableTeachers(teachers, teacherId).map((teacher) => (
            <MenuItem key={teacher.id} value={teacher.id}>
              {teacher.name}
            </MenuItem>
          ))}
        </TextField>
        <DateTimePicker
          label="Start time"
          value={startTime}
          onChange={(dateTime) => handleInputChange("startTime", dateTime)}
          slotProps={{ textField: { required: true } }}
        />
        <DateTimePicker
          label="End time"
          value={endTime}
          onChange={(dateTime) => handleInputChange("endTime", dateTime)}
          slotProps={{ textField: { required: true } }}
        />
        {!hasSessionTimes(session) && (
          <Typography variant="body2" color="text.secondary" sx={fullRowSx}>
            Choose a start and end time to save.
          </Typography>
        )}
      </FormSection>
      {editing && (
        <FormSection title="Changes">
          <TextField
            sx={fullRowSx}
            helperText="Saved to the session's history if you change its time."
            id="changeReason"
            name="changeReason"
            label="Reason for time change"
            value={changeReason}
            onChange={(e) => handleInputChange("changeReason", e.target.value)}
          />
          <TextField
            select
            required
            id="status"
            name="status"
            label="Status"
            value={status}
            onChange={(e) =>
              handleInputChange("status", e.target.value as SessionStatus)
            }
          >
            {SESSION_STATUSES.map((value) => (
              <MenuItem key={value} value={value}>
                {value}
              </MenuItem>
            ))}
          </TextField>
          {status === "Cancelled" && (
            <TextField
              id="cancellationReason"
              name="cancellationReason"
              label="Cancellation reason"
              value={cancellationReason}
              onChange={(e) =>
                handleInputChange("cancellationReason", e.target.value)
              }
            />
          )}
        </FormSection>
      )}
    </>
  );
};

export default SessionFormFields;
