"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Calendar,
  dayjsLocalizer,
  type EventProps,
  type View,
} from "react-big-calendar";
import "react-big-calendar/lib/css/react-big-calendar.css";
import Box from "@mui/material/Box";
import dayjs from "dayjs";
import Skeleton from "@mui/material/Skeleton";
import { alpha, type Theme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
// Registers the locale; the calendar opts into it via its `culture` prop.
import "dayjs/locale/zh-tw";

import { useHydrated } from "@/hooks/use-hydrated";
import { calendarView, calendarViews } from "../calendar-view";

const localizer = dayjsLocalizer(dayjs);
const CALENDAR_HEIGHT = 700;
const dayStart = new Date(1970, 0, 1, 8);

interface CalendarSession {
  id: string;
  title: string;
  start: Date;
  end: Date;
  cancelled: boolean;
}

/** The month and agenda views give their events no keyboard focus. */
function SessionLink({ event }: EventProps<CalendarSession>) {
  return (
    <Link
      href={`/sessions/${event.id}`}
      style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis" }}
      // The calendar's own click handler would navigate a second time.
      onClick={(e) => e.stopPropagation()}
    >
      {event.title}
    </Link>
  );
}

const components = {
  month: { event: SessionLink },
  agenda: { event: SessionLink },
};

/** Replaces the library's fixed light colours with the theme's. */
const calendarSx = (theme: Theme) => {
  const { palette } = theme;
  const line = `1px solid ${palette.divider}`;
  return {
    height: CALENDAR_HEIGHT,
    p: { xs: 1.5, sm: 2.5 },
    border: line,
    borderRadius: 1.4,
    bgcolor: "background.paper",
    "& .rbc-toolbar": { gap: 1.5, mb: 2, fontSize: 15 },
    "& .rbc-toolbar .rbc-toolbar-label": { fontSize: 18, fontWeight: 700 },
    "& .rbc-toolbar button": {
      minHeight: 38,
      px: { xs: 1, sm: 1.5 },
      font: "inherit",
      fontWeight: 600,
      cursor: "pointer",
      color: palette.text.primary,
      borderColor: palette.divider,
      "&:hover, &:focus": {
        color: palette.text.primary,
        backgroundColor: palette.action.hover,
        borderColor: palette.divider,
      },
      "&:focus-visible": { outline: `2px solid ${palette.primary.main}` },
      "&.rbc-active, &.rbc-active:hover, &.rbc-active:focus": {
        color: palette.primary.contrastText,
        backgroundColor: palette.primary.main,
        borderColor: palette.primary.main,
        boxShadow: "none",
      },
    },
    [[
      "& .rbc-month-view",
      "& .rbc-time-view",
      "& .rbc-agenda-view table.rbc-agenda-table",
      "& .rbc-header",
      "& .rbc-header + .rbc-header",
      "& .rbc-month-row + .rbc-month-row",
      "& .rbc-day-bg + .rbc-day-bg",
      "& .rbc-time-content",
      "& .rbc-time-content > * + * > *",
      "& .rbc-time-header-content",
      "& .rbc-time-header.rbc-overflowing",
      "& .rbc-timeslot-group",
      "& .rbc-day-slot .rbc-time-slot",
      "& .rbc-agenda-view table.rbc-agenda-table tbody > tr + tr",
      "& .rbc-agenda-view table.rbc-agenda-table tbody > tr > td + td",
      "& .rbc-agenda-view table.rbc-agenda-table thead > tr > th",
    ].join(", ")]: { borderColor: palette.divider },
    "& .rbc-header": {
      py: 1,
      fontSize: 13,
      fontWeight: 600,
      color: palette.text.secondary,
    },
    "& .rbc-date-cell": { p: 0.75, fontSize: 13 },
    "& .rbc-off-range": { color: palette.text.disabled },
    "& .rbc-off-range-bg": { backgroundColor: palette.action.hover },
    "& .rbc-today": { backgroundColor: alpha(palette.primary.main, 0.1) },
    "& .rbc-event, & .rbc-day-slot .rbc-background-event": {
      border: "none",
      borderRadius: 0.6,
      fontSize: 13,
      fontWeight: 600,
      color: palette.primary.contrastText,
      backgroundColor: palette.primary.main,
    },
    "& .rbc-agenda-view .rbc-event": {
      color: palette.text.primary,
      backgroundColor: "transparent",
    },
    "& .rbc-event.cancelled, & .rbc-agenda-view .cancelled": {
      color: palette.text.secondary,
      backgroundColor: palette.action.selected,
      textDecoration: "line-through",
    },
    "& .rbc-show-more": {
      color: palette.primary.main,
      backgroundColor: "transparent",
    },
    "& .rbc-overlay": {
      color: palette.text.primary,
      backgroundColor: palette.background.paper,
      borderColor: palette.divider,
    },
    "& .rbc-overlay-header": { borderColor: palette.divider },
    "& .rbc-current-time-indicator": {
      backgroundColor: palette.secondary.main,
    },
  };
};

export default function ScheduleCalendar({
  sessions,
}: {
  sessions: CalendarSession[];
}) {
  const router = useRouter();
  const hydrated = useHydrated();
  const narrow = useMediaQuery<Theme>((theme) => theme.breakpoints.down("sm"), {
    noSsr: true,
  });

  const [pickedView, setPickedView] = useState<View | null>(null);
  const openSession = ({ id }: CalendarSession) =>
    router.push(`/sessions/${id}`);

  if (!hydrated) {
    return <Skeleton variant="rounded" height={CALENDAR_HEIGHT} />;
  }

  return (
    <Box sx={calendarSx}>
      <Calendar<CalendarSession>
        culture="zh-tw"
        components={components}
        eventPropGetter={({ cancelled }) => ({
          className: cancelled ? "cancelled" : undefined,
        })}
        events={sessions}
        localizer={localizer}
        onKeyPressEvent={(session, e) => {
          const key = e as React.KeyboardEvent<HTMLElement>;
          // Links inside an event handle Enter themselves.
          if (key.key === "Enter" && key.target === key.currentTarget) {
            openSession(session);
          }
        }}
        onSelectEvent={openSession}
        onView={setPickedView}
        popup
        scrollToTime={dayStart}
        view={calendarView(pickedView, narrow)}
        views={calendarViews(narrow)}
      />
    </Box>
  );
}
