"use client";

import type { Gender } from "@prisma/client";
import type React from "react";
import { DatePicker } from "@mui/x-date-pickers";
import type { Dayjs } from "dayjs";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";

import FormSection, { fullRowSx } from "@/components/FormSection";
import { fromPickerDate, toPickerDate } from "@/lib/dates";
import type { Parent } from "@/modules/persons/parents";

export interface ParentFormValues {
  name: string;
  preferredName: string;
  gender: Gender | "";
  dateOfBirth: Dayjs | null;
  notes: string;
  email: string;
  phone: string;
}

export const emptyParentFormValues: ParentFormValues = {
  name: "",
  preferredName: "",
  gender: "",
  dateOfBirth: null,
  notes: "",
  email: "",
  phone: "",
};

export function toParentFormValues({ person }: Parent): ParentFormValues {
  return {
    name: person.name,
    preferredName: person.preferredName ?? "",
    gender: person.gender ?? "",
    dateOfBirth: toPickerDate(person.dateOfBirth),
    notes: person.notes ?? "",
    email: person.email ?? "",
    phone: person.phone ?? "",
  };
}

/** Request body for creating or updating a parent. */
export function toParentPayload(values: ParentFormValues) {
  return { ...values, dateOfBirth: fromPickerDate(values.dateOfBirth) };
}

export interface IParentFormFieldsProps {
  parent: ParentFormValues;
  setFormData: React.Dispatch<React.SetStateAction<ParentFormValues>>;
}

export default function ParentFormFields({
  parent,
  setFormData,
}: IParentFormFieldsProps) {
  const handleInputChange = <K extends keyof ParentFormValues>(
    field: K,
    value: ParentFormValues[K],
  ) => {
    setFormData((prevData) => ({
      ...prevData,
      [field]: value,
    }));
  };

  return (
    <>
      <FormSection title="Basic information">
        <TextField
          required
          id="name"
          name="name"
          label="Full name"
          value={parent.name}
          onChange={(e) => handleInputChange("name", e.target.value)}
        />
        <TextField
          id="englishName"
          name="englishName"
          label="English name"
          value={parent.preferredName}
          onChange={(e) => handleInputChange("preferredName", e.target.value)}
        />
        <DatePicker
          label="Date of birth"
          format="YYYY-MM-DD"
          value={parent.dateOfBirth}
          onChange={(date) => handleInputChange("dateOfBirth", date)}
          slotProps={{ textField: { required: true } }}
        />
        <TextField
          select
          required
          id="gender"
          name="gender"
          label="Gender"
          value={parent.gender}
          onChange={(e) =>
            handleInputChange("gender", e.target.value as Gender)
          }
        >
          <MenuItem value="Male">Male</MenuItem>
          <MenuItem value="Female">Female</MenuItem>
          <MenuItem value="Other">Other</MenuItem>
        </TextField>
        <TextField
          multiline
          minRows={2}
          maxRows={4}
          placeholder="Hobbies, nicknames, etc."
          InputLabelProps={{ shrink: true }}
          sx={fullRowSx}
          id="notes"
          name="notes"
          label="Notes"
          value={parent.notes}
          onChange={(e) => handleInputChange("notes", e.target.value)}
        />
      </FormSection>
      <FormSection title="Contact">
        <TextField
          required
          type="email"
          id="email"
          name="email"
          label="Email"
          value={parent.email}
          onChange={(e) => handleInputChange("email", e.target.value)}
        />
        <TextField
          required
          type="tel"
          id="phone"
          name="phone"
          label="Phone"
          value={parent.phone}
          onChange={(e) => handleInputChange("phone", e.target.value)}
        />
      </FormSection>
    </>
  );
}
