import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ClassFormFields, {
  emptyClassFormValues,
  isClassFormValid,
  type ClassFormValues,
} from "./ClassFormFields";

const withMonday = (startTime: string, endTime: string): ClassFormValues => ({
  ...emptyClassFormValues,
  schedules: [{ dayOfWeek: "Monday", startTime, endTime }],
});

const count = (classData: ClassFormValues, label: string) =>
  render(
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <ClassFormFields
        classData={classData}
        setFormData={() => {}}
        grades={[]}
        teachers={[]}
      />
    </LocalizationProvider>,
  ).split(`<span>${label}`).length - 1;

describe("ClassFormFields", () => {
  it("shows time pickers only for the chosen days", () => {
    expect(count(emptyClassFormValues, "Starts")).toBe(0);
    expect(count(withMonday("", ""), "Starts")).toBe(1);
    expect(count(withMonday("", ""), "Ends")).toBe(1);
  });

  it("can't be saved until a chosen day has both times", () => {
    expect(isClassFormValid(withMonday("", ""))).toBe(false);
    expect(isClassFormValid(withMonday("16:00:00", ""))).toBe(false);
    expect(isClassFormValid(withMonday("16:00:00", "17:00:00"))).toBe(true);
  });
});
