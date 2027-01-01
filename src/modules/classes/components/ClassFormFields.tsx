"use client";

import { TimePicker } from "@mui/x-date-pickers";
import Box from "@mui/material/Box";
import customParseFormat from "dayjs/plugin/customParseFormat";
import dayjs, { Dayjs } from "dayjs";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import React from "react";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import FormSection, { fullRowSx } from "@/components/FormSection";
import { daysOfWeek, type DayOfWeek } from "@/constants";
import type { Grade } from "@/modules/grades";
import { selectableTeachers, type StaffOption } from "@/modules/persons/staffs";
import type { ClassDetail, ScheduleInput } from "@/modules/classes";

dayjs.extend(customParseFormat);

const TIME_FORMAT = "HH:mm:ss";

export interface ClassFormValues {
  name: string;
  gradeId: string;
  teacherId: string;
  capacity: string;
  schedules: ScheduleInput[];
}

export const emptyClassFormValues: ClassFormValues = {
  name: "",
  gradeId: "",
  teacherId: "",
  capacity: "",
  schedules: [],
};

export function toClassFormValues(cls: ClassDetail): ClassFormValues {
  return {
    name: cls.name,
    gradeId: cls.grade.id,
    teacherId: cls.teacher.id,
    capacity: cls.capacity == null ? "" : String(cls.capacity),
    schedules: cls.schedules.map(({ dayOfWeek, startTime, endTime }) => ({
      dayOfWeek,
      startTime,
      endTime,
    })),
  };
}

function validateClassForm(values: ClassFormValues): Record<string, string> {
  const errors: Record<string, string> = {};

  if (values.capacity && isNaN(Number(values.capacity))) {
    errors.capacity = "Capacity must be a number";
  }

  // Custom validation since forms can't detect the built-in required field in TimePicker
  // https://github.com/mui/mui-x/issues/7633
  const hasEmptyTimes = values.schedules.some(
    (schedule) =>
      !schedule.startTime ||
      !schedule.endTime ||
      schedule.startTime === "Invalid Date" ||
      schedule.endTime === "Invalid Date",
  );
  if (hasEmptyTimes) {
    errors.schedules = "All schedule times must be filled";
  }

  return errors;
}

export function isClassFormValid(values: ClassFormValues): boolean {
  return Object.keys(validateClassForm(values)).length === 0;
}

export interface IClassFormFieldsProps {
  classData: ClassFormValues;
  setFormData: React.Dispatch<React.SetStateAction<ClassFormValues>>;
  grades: Grade[];
  teachers: StaffOption[];
}

const ClassFormFields = ({
  classData,
  setFormData,
  grades,
  teachers,
}: IClassFormFieldsProps) => {
  const { name, gradeId, teacherId, capacity, schedules } = classData;

  const errors = validateClassForm(classData);

  const handleInputChange = <K extends keyof ClassFormValues>(
    field: K,
    value: ClassFormValues[K],
  ) => {
    setFormData((prevData) => ({
      ...prevData,
      [field]: value,
    }));
  };

  const findSchedule = (day: DayOfWeek) =>
    schedules.find((schedule) => schedule.dayOfWeek === day);

  const handleSwitchChange = (day: DayOfWeek) => {
    if (findSchedule(day)) {
      handleInputChange(
        "schedules",
        schedules.filter((schedule) => schedule.dayOfWeek !== day),
      );
    } else {
      handleInputChange("schedules", [
        ...schedules,
        { dayOfWeek: day, startTime: "", endTime: "" },
      ]);
    }
  };

  const handleTimeChange = (
    field: "startTime" | "endTime",
    day: DayOfWeek,
    newValue: Dayjs | null,
  ) => {
    handleInputChange(
      "schedules",
      schedules.map((schedule) =>
        schedule.dayOfWeek === day
          ? {
              ...schedule,
              [field]: newValue ? newValue.format(TIME_FORMAT) : "00:00:00",
            }
          : schedule,
      ),
    );
  };

  const toPickerTime = (time: string | undefined) =>
    time ? dayjs(time, TIME_FORMAT) : null;

  return (
    <>
      <FormSection title="Class">
        <TextField
          required
          sx={fullRowSx}
          id="name"
          name="name"
          label="Name"
          value={name}
          onChange={(e) => handleInputChange("name", e.target.value)}
        />
        <TextField
          select
          required
          id="grade"
          name="grade"
          label="Grade"
          value={gradeId}
          onChange={(e) => handleInputChange("gradeId", e.target.value)}
        >
          {grades.map((grade) => (
            <MenuItem key={grade.id} value={grade.id}>
              {grade.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          required
          id="teacher"
          name="teacher"
          label="Teacher"
          value={teacherId}
          onChange={(e) => handleInputChange("teacherId", e.target.value)}
        >
          {selectableTeachers(teachers, teacherId).map((teacher) => (
            <MenuItem key={teacher.id} value={teacher.id}>
              {teacher.name}
            </MenuItem>
          ))}
        </TextField>
        {/* Not type="number": MUI advises against it, as scrolling can change the value unnoticed. */}
        <TextField
          required
          inputProps={{ inputMode: "numeric" }}
          error={!!errors.capacity}
          helperText={errors.capacity}
          id="capacity"
          name="capacity"
          label="Student capacity"
          value={capacity}
          onChange={(e) => handleInputChange("capacity", e.target.value)}
        />
      </FormSection>
      <FormSection title="Weekly schedule">
        <Box sx={fullRowSx}>
          {daysOfWeek.map((day) => {
            const schedule = findSchedule(day);
            return (
              <Box
                key={day}
                sx={{
                  display: "grid",
                  alignItems: "center",
                  gap: 1.5,
                  minHeight: 56,
                  py: 0.75,
                  gridTemplateColumns: { xs: "1fr 1fr", sm: "150px 1fr 1fr" },
                }}
              >
                <FormControlLabel
                  sx={{ gridColumn: { xs: "1 / -1", sm: "auto" } }}
                  control={
                    <Switch
                      required={schedules.length === 0}
                      checked={!!schedule}
                      onChange={() => handleSwitchChange(day)}
                    />
                  }
                  label={day}
                />
                {schedule && (
                  <>
                    {/* TODO store these times as timestamptz */}
                    <TimePicker
                      label="Starts"
                      value={toPickerTime(schedule.startTime)}
                      onChange={(newValue) =>
                        handleTimeChange("startTime", day, newValue)
                      }
                      slotProps={{
                        textField: { size: "small", required: true },
                      }}
                    />
                    <TimePicker
                      label="Ends"
                      value={toPickerTime(schedule.endTime)}
                      onChange={(newValue) =>
                        handleTimeChange("endTime", day, newValue)
                      }
                      slotProps={{
                        textField: { size: "small", required: true },
                      }}
                    />
                  </>
                )}
              </Box>
            );
          })}
          {errors.schedules && (
            <Typography variant="body2" color="error">
              {errors.schedules}
            </Typography>
          )}
        </Box>
      </FormSection>
    </>
  );
};

export default ClassFormFields;
