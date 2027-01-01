"use client";

import type { Gender } from "@prisma/client";
import { DatePicker } from "@mui/x-date-pickers";
import type { Dayjs } from "dayjs";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";

import FormSection, { fullRowSx } from "@/components/FormSection";
import { fromPickerDate, toPickerDate } from "@/lib/dates";
import type { Grade } from "@/modules/grades";
import type { Student } from "@/modules/persons/students";

export interface StudentFormValues {
  name: string;
  preferredName: string;
  gender: Gender | "";
  dateOfBirth: Dayjs | null;
  notes: string;
  email: string;
  phone: string;
  currentSchool: string;
  gradeId: string;
  textbookPublisher: string;
  admissionDate: Dayjs | null;
  departureDate: Dayjs | null;
  /** Shown only when editing; new people start active. */
  active: boolean;
}

export const emptyStudentFormValues: StudentFormValues = {
  name: "",
  preferredName: "",
  gender: "",
  dateOfBirth: null,
  notes: "",
  email: "",
  phone: "",
  currentSchool: "",
  gradeId: "",
  textbookPublisher: "",
  admissionDate: null,
  departureDate: null,
  active: true,
};

export function toStudentFormValues(student: Student): StudentFormValues {
  return {
    name: student.person.name,
    preferredName: student.person.preferredName ?? "",
    gender: student.person.gender ?? "",
    dateOfBirth: toPickerDate(student.person.dateOfBirth),
    notes: student.person.notes ?? "",
    email: student.person.email ?? "",
    phone: student.person.phone ?? "",
    currentSchool: student.currentSchool ?? "",
    gradeId: student.grade.id,
    textbookPublisher: student.textbookPublisher ?? "",
    admissionDate: toPickerDate(student.admissionDate),
    departureDate: toPickerDate(student.departureDate),
    active: student.person.active,
  };
}

/** Request body for creating or updating a student. */
export function toStudentPayload(values: StudentFormValues) {
  return {
    ...values,
    dateOfBirth: fromPickerDate(values.dateOfBirth),
    admissionDate: fromPickerDate(values.admissionDate),
    departureDate: fromPickerDate(values.departureDate),
  };
}

export interface IStudentFormFieldsProps {
  student: StudentFormValues;
  setFormData: React.Dispatch<React.SetStateAction<StudentFormValues>>;
  grades: Grade[];
}

const StudentFormFields = ({
  student,
  setFormData,
  grades,
}: IStudentFormFieldsProps) => {
  const {
    name,
    preferredName,
    gender,
    dateOfBirth,
    notes,
    phone,
    email,
    currentSchool,
    gradeId,
    textbookPublisher,
    admissionDate,
    departureDate,
  } = student;

  const handleInputChange = <K extends keyof StudentFormValues>(
    field: K,
    value: StudentFormValues[K],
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
          value={name}
          onChange={(e) => handleInputChange("name", e.target.value)}
        />
        <TextField
          id="englishName"
          name="englishName"
          label="English name"
          value={preferredName}
          onChange={(e) => handleInputChange("preferredName", e.target.value)}
        />
        <DatePicker
          label="Date of birth"
          format="YYYY-MM-DD"
          value={dateOfBirth}
          onChange={(date) => handleInputChange("dateOfBirth", date)}
          slotProps={{ textField: { required: true } }}
        />
        <TextField
          select
          required
          id="gender"
          name="gender"
          label="Gender"
          value={gender}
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
          value={notes}
          onChange={(e) => handleInputChange("notes", e.target.value)}
        />
      </FormSection>
      <FormSection title="Contact">
        <TextField
          type="email"
          id="email"
          name="email"
          label="Email"
          value={email}
          onChange={(e) => handleInputChange("email", e.target.value)}
        />
        <TextField
          required
          type="tel"
          id="phone"
          name="phone"
          label="Phone"
          value={phone}
          onChange={(e) => handleInputChange("phone", e.target.value)}
        />
      </FormSection>
      <FormSection title="School">
        <TextField
          required
          id="currentSchool"
          name="currentSchool"
          label="Current school"
          value={currentSchool}
          onChange={(e) => handleInputChange("currentSchool", e.target.value)}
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
          required
          sx={fullRowSx}
          id="textbookPublisher"
          name="textbookPublisher"
          label="Textbook publisher"
          value={textbookPublisher}
          onChange={(e) =>
            handleInputChange("textbookPublisher", e.target.value)
          }
        />
      </FormSection>
      <FormSection title="Enrollment">
        <DatePicker
          label="Admission date"
          format="YYYY-MM-DD"
          value={admissionDate}
          onChange={(date) => handleInputChange("admissionDate", date)}
          slotProps={{ textField: { required: true } }}
        />
        <DatePicker
          label="Departure date"
          format="YYYY-MM-DD"
          value={departureDate}
          onChange={(date) => handleInputChange("departureDate", date)}
        />
      </FormSection>
    </>
  );
};

export default StudentFormFields;
