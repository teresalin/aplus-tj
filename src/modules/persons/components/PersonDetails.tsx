import type { Person } from "@prisma/client";
import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import CakeIcon from "@mui/icons-material/CakeOutlined";
import Card from "@mui/material/Card";
import EmailIcon from "@mui/icons-material/EmailOutlined";
import LocalPhoneIcon from "@mui/icons-material/LocalPhoneOutlined";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import IconLabel from "@/components/IconLabel";
import StatusChip from "@/components/StatusChip";
import { formatDate } from "@/lib/dates";

const avatarByGender = {
  Male: "/student-boy.png",
  Female: "/student-girl.png",
  Other: "/student-other.png",
} as const;

/** Avatar, name, and contact details at the top of a person's page. */
export function PersonHeader({
  person,
  subtitle,
  action,
}: {
  person: Pick<
    Person,
    "name" | "gender" | "email" | "phone" | "dateOfBirth" | "active"
  >;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Card sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack
        direction="row"
        useFlexGap
        flexWrap="wrap"
        alignItems="flex-start"
        gap={2.5}
      >
        <Box
          component="img"
          sx={{ height: 76, width: 76 }}
          alt=""
          src={avatarByGender[person.gender ?? "Other"]}
        />
        <Box sx={{ flex: "1 1 240px", minWidth: 0 }}>
          <Stack
            direction="row"
            useFlexGap
            flexWrap="wrap"
            alignItems="center"
            gap={1.25}
          >
            <Typography variant="h1" sx={{ fontSize: "1.5rem" }}>
              {person.name}
            </Typography>
            <StatusChip status={person.active ? "Active" : "Inactive"} />
          </Stack>
          {subtitle && (
            <Typography color="text.secondary">{subtitle}</Typography>
          )}
          <Stack
            direction="row"
            useFlexGap
            flexWrap="wrap"
            columnGap={2.5}
            rowGap={0.5}
            sx={{ mt: 1.25 }}
          >
            {person.email && (
              <IconLabel
                icon={EmailIcon}
                label="Email"
                href={`mailto:${person.email}`}
              >
                {person.email}
              </IconLabel>
            )}
            {person.phone && (
              <IconLabel
                icon={LocalPhoneIcon}
                label="Phone"
                href={`tel:${person.phone}`}
              >
                {person.phone}
              </IconLabel>
            )}
            {person.dateOfBirth && (
              <IconLabel icon={CakeIcon} label="Date of birth">
                {formatDate(person.dateOfBirth)}
              </IconLabel>
            )}
          </Stack>
        </Box>
        {action}
      </Stack>
    </Card>
  );
}
