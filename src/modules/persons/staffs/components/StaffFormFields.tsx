"use client";

import type { Gender } from "@prisma/client";
import { DatePicker } from "@mui/x-date-pickers";
import type { Dayjs } from "dayjs";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";

import FormSection, { fullRowSx } from "@/components/FormSection";
import { fromPickerDate, toPickerDate } from "@/lib/dates";
import type { Staff } from "@/modules/persons/staffs";
import type { Role } from "@/modules/roles";

export interface StaffFormValues {
  name: string;
  gender: Gender | "";
  dateOfBirth: Dayjs | null;
  notes: string;
  email: string;
  phone: string;
  roleId: string;
  hireDate: Dayjs | null;
  leaveDate: Dayjs | null;
  /** Shown only when editing; new people start active. */
  active: boolean;
}

export const emptyStaffFormValues: StaffFormValues = {
  name: "",
  gender: "",
  dateOfBirth: null,
  notes: "",
  email: "",
  phone: "",
  roleId: "",
  hireDate: null,
  leaveDate: null,
  active: true,
};

export function toStaffFormValues(staff: Staff): StaffFormValues {
  return {
    name: staff.person.name,
    gender: staff.person.gender ?? "",
    dateOfBirth: toPickerDate(staff.person.dateOfBirth),
    notes: staff.person.notes ?? "",
    email: staff.person.email ?? "",
    phone: staff.person.phone ?? "",
    roleId: staff.roleId,
    hireDate: toPickerDate(staff.hireDate),
    leaveDate: toPickerDate(staff.leaveDate),
    active: staff.person.active,
  };
}

/** Request body for creating or updating a staff member. */
export function toStaffPayload(values: StaffFormValues) {
  return {
    ...values,
    dateOfBirth: fromPickerDate(values.dateOfBirth),
    hireDate: fromPickerDate(values.hireDate),
    leaveDate: fromPickerDate(values.leaveDate),
  };
}

export interface IStaffFormFieldsProps {
  staff: StaffFormValues;
  setFormData: React.Dispatch<React.SetStateAction<StaffFormValues>>;
  roles: Role[];
}

const StaffFormFields = ({
  staff,
  setFormData,
  roles,
}: IStaffFormFieldsProps) => {
  const {
    name,
    gender,
    dateOfBirth,
    notes,
    phone,
    email,
    roleId,
    hireDate,
    leaveDate,
  } = staff;

  const handleInputChange = <K extends keyof StaffFormValues>(
    field: K,
    value: StaffFormValues[K],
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
          sx={fullRowSx}
          id="name"
          name="name"
          label="Full name"
          value={name}
          onChange={(e) => handleInputChange("name", e.target.value)}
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
          required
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
      <FormSection title="Employment">
        <TextField
          select
          required
          sx={fullRowSx}
          id="role"
          name="role"
          label="Role"
          value={roleId}
          onChange={(e) => handleInputChange("roleId", e.target.value)}
        >
          {roles.map((role) => (
            <MenuItem key={role.id} value={role.id}>
              {role.name}
            </MenuItem>
          ))}
        </TextField>
        <DatePicker
          label="Hire date"
          format="YYYY-MM-DD"
          value={hireDate}
          onChange={(date) => handleInputChange("hireDate", date)}
          slotProps={{ textField: { required: true } }}
        />
        <DatePicker
          label="Leave date"
          format="YYYY-MM-DD"
          value={leaveDate}
          onChange={(date) => handleInputChange("leaveDate", date)}
        />
      </FormSection>
    </>
  );
};

export default StaffFormFields;
