"use client";

import type { ParentRelationship } from "@prisma/client";
import Checkbox from "@mui/material/Checkbox";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";

import { fullRowSx } from "@/components/FormSection";
import { parentRelationships } from "@/modules/persons/student-parents";

export interface LinkValues {
  relationship: ParentRelationship | "";
  billingContact: boolean;
}

/** The fields of a link itself, whoever it connects. */
export default function LinkFields({
  values,
  onChange,
}: {
  values: LinkValues;
  onChange: (changes: Partial<LinkValues>) => void;
}) {
  return (
    <>
      <TextField
        select
        required
        sx={fullRowSx}
        id="relationship"
        name="relationship"
        label="Parent's relationship to the student"
        value={values.relationship}
        onChange={(e) =>
          onChange({ relationship: e.target.value as ParentRelationship })
        }
      >
        {parentRelationships.map((relationship) => (
          <MenuItem key={relationship} value={relationship}>
            {relationship}
          </MenuItem>
        ))}
      </TextField>
      <FormControl sx={fullRowSx}>
        <FormControlLabel
          control={
            <Checkbox
              checked={values.billingContact}
              onChange={(e) => onChange({ billingContact: e.target.checked })}
              inputProps={{ "aria-describedby": "billingContactHelp" }}
            />
          }
          label="Billing contact"
        />
        <FormHelperText id="billingContactHelp">
          A student has one billing contact. Marking this parent replaces any
          other.
        </FormHelperText>
      </FormControl>
    </>
  );
}
