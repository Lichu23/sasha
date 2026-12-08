import { closedLabel, scheduleRuns } from "@/lib/shop";

// Two entries fit side by side on wider screens; longer schedules stay stacked.
const sideBySide = scheduleRuns.length + (closedLabel ? 1 : 0) === 2;

/** Opening hours with one line per group of days, so long schedules stay readable on a phone. */
export function ScheduleLines() {
  return (
    <ul className={`space-y-0.5 ${sideBySide ? "md:flex md:flex-wrap md:gap-x-3 md:space-y-0 md:[&>li+li]:border-l md:[&>li+li]:border-line md:[&>li+li]:pl-3" : ""}`}>
      {scheduleRuns.map((run) => (
        <li key={run.days}>
          <span className="font-semibold">{run.days}</span> · {run.hours}
        </li>
      ))}
      {closedLabel ? <li>{closedLabel}</li> : null}
    </ul>
  );
}
