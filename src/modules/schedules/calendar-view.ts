import { Views, type View } from "react-big-calendar";

const allViews = Object.values(Views) as View[];

/** "Work Week" is left out on phones so the buttons fit. */
export function calendarViews(narrow: boolean): View[] {
  return narrow
    ? allViews.filter((view) => view !== Views.WORK_WEEK)
    : allViews;
}

/**
 * The view to show: the one the user picked, if this screen size has it.
 * Otherwise the month, or on phones the agenda, since a month doesn't fit.
 */
export function calendarView(picked: View | null, narrow: boolean): View {
  if (picked && calendarViews(narrow).includes(picked)) return picked;
  return narrow ? Views.AGENDA : Views.MONTH;
}
