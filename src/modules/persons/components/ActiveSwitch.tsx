import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import Switch from "@mui/material/Switch";

import FormSection, { fullRowSx } from "@/components/FormSection";

/** Marks a person as active or inactive, and says what that doesn't change. */
export default function ActiveSwitch({
  active,
  onChange,
  helperText,
}: {
  active: boolean;
  onChange: (active: boolean) => void;
  helperText: string;
}) {
  return (
    <FormSection title="Status">
      <FormControl sx={fullRowSx}>
        <FormControlLabel
          control={
            <Switch
              checked={active}
              onChange={(e) => onChange(e.target.checked)}
              inputProps={{ "aria-describedby": "active-helper-text" }}
            />
          }
          label="Active"
        />
        <FormHelperText id="active-helper-text">{helperText}</FormHelperText>
      </FormControl>
    </FormSection>
  );
}
