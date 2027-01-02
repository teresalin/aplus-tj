import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import StatusChip from "@/components/StatusChip";

const DAYS = ["Mon", "Wed", "Fri"];
const STUDENTS = [
  ["Mei Lin", "Present", "Present", "Present"],
  ["Arjun", "Present", "Absent", "Present"],
  ["Haruto", "Absent", "Present", "Present"],
  ["Siti", "Present", "Present", "Absent"],
] as const;

/** A made-up week, drawn like the app's attendance page. In English, like the app. */
export default function SampleAttendance() {
  return (
    <Box lang="en" sx={{ position: "relative" }}>
      <Box
        component="img"
        src="/owl.png"
        alt=""
        sx={{
          position: "absolute",
          right: { xs: 12, sm: 32 },
          bottom: "calc(100% - 14px)",
          width: { xs: 76, md: 116 },
        }}
      />
      <Box
        sx={{
          position: "relative",
          p: { xs: 1.5, sm: 3 },
          borderRadius: "18px",
          bgcolor: "background.paper",
          color: "text.primary",
          "& table": { width: "100%", borderCollapse: "collapse", mt: 1 },
          "& th, & td": {
            py: 1.25,
            px: 0.5,
            textAlign: "left",
            borderBottom: 1,
            borderColor: "divider",
          },
          "& tr:last-of-type > *": { borderBottom: 0 },
          // Three days don't fit on a phone.
          "& tr > :last-child": { display: { xs: "none", sm: "table-cell" } },
          "& thead th": { color: "text.secondary", fontSize: "0.8125rem" },
        }}
      >
        <Typography sx={{ fontWeight: 700 }}>Math, Grade 5</Typography>
        <table>
          <thead>
            <tr>
              <th scope="col">Name</th>
              {DAYS.map((day) => (
                <th key={day} scope="col">
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {STUDENTS.map(([name, ...statuses]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                {statuses.map((status, index) => (
                  <td key={DAYS[index]}>
                    <StatusChip status={status} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Box>
    </Box>
  );
}
