"use client";

import Box from "@mui/material/Box";
import dayjs from "dayjs";
import Link from "next/link";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import StatusChip from "@/components/StatusChip";
import { useHydrated } from "@/hooks/use-hydrated";
import type { Session } from "@/modules/sessions";
import { groupByDay } from "../agenda";

type AgendaSession = Pick<
  Session,
  "id" | "startTime" | "endTime" | "status"
> & {
  className: string;
  teacherName: string;
};

/** The next week's sessions by day, starting with today, in the viewer's timezone. */
export default function SessionAgenda({
  sessions,
}: {
  sessions: AgendaSession[];
}) {
  if (!useHydrated()) return <Skeleton variant="rounded" height={240} />;

  return (
    <Stack spacing={3}>
      {groupByDay(sessions).map(({ day, label, sessions: daySessions }) => (
        <Box key={day}>
          <Typography
            component="h3"
            variant="body2"
            color="text.secondary"
            sx={{ fontWeight: 700, mb: 1 }}
          >
            {label}
          </Typography>
          {daySessions.length === 0 && (
            <Typography>No sessions today.</Typography>
          )}
          <Stack
            component="ul"
            spacing={1}
            sx={{ m: 0, p: 0, listStyle: "none" }}
          >
            {daySessions.map((session) => (
              <li key={session.id}>
                <Stack
                  component={Link}
                  href={`/sessions/${session.id}`}
                  direction="row"
                  alignItems="center"
                  spacing={2}
                  sx={{
                    p: 1.5,
                    borderRadius: 1,
                    bgcolor: "background.default",
                    "&:hover": { bgcolor: "action.selected" },
                  }}
                >
                  <Box sx={{ width: 52, flexShrink: 0 }}>
                    <Typography sx={{ fontWeight: 700 }}>
                      {dayjs(session.startTime).format("HH:mm")}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {dayjs(session.endTime).format("HH:mm")}
                    </Typography>
                  </Box>
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography noWrap sx={{ fontWeight: 600 }}>
                      {session.className}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {session.teacherName}
                    </Typography>
                  </Box>
                  {session.status === "Cancelled" && (
                    <StatusChip status="Cancelled" />
                  )}
                </Stack>
              </li>
            ))}
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}
