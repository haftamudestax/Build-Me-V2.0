import { eventLabel } from "../../events/eventLabels";

export const STAGE_LABELS: Record<string, string> = {
  viewed: "Viewed",
  clicked: "Clicked",
  started: "Started",
  completed: "Completed",
};

/** What the last event of an abandoning visitor means, in plain words. */
const LEFT_AT_LABELS: Record<string, string> = {
  opened: "Opened it, then stopped",
  selected: "Chose it, then stopped",
  started: "Started, then stopped",
  step_completed: "Stopped after finishing a step",
  answer_selected: "Stopped while answering",
  validation_failed: "Stopped at a form error",
  submission_failed: "Left after sending failed",
  message_failed: "Left after sending failed",
  message_blocked: "Left after being blocked",
  back_to_paths: "Went back to the options",
  closed: "Closed the window",
  type_selected: "Picked a type, then stopped",
  message_selected: "Chose to write, then stopped",
  explanation_viewed: "Read the explanation, then left",
  content_viewed: "Read the content, then left",
  results_viewed: "Saw the results, then left",
  next_steps_viewed: "Saw the next steps, then left",
  registration_completed: "Registered, then stopped",
  tool_opened: "Opened a tool, then left",
  pdf_downloaded: "Downloaded the PDF, then left",
  confirmation_viewed: "Saw the confirmation",
  restarted: "Started over",
  path_selected: "Chose a next step",
  telegram_opened: "Opened Telegram",
};

/** "delivery_project.validation_failed" becomes "Stopped at a form error". */
export function leftAtLabel(eventName: string): string {
  const dot = eventName.indexOf(".");
  const action = dot >= 0 ? eventName.slice(dot + 1) : eventName;

  return LEFT_AT_LABELS[action] ?? eventLabel(eventName);
}

/** 45 becomes "45 s", 125 becomes "2 min 5 s", 3900 becomes "1 h 5 min". */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) {
    return "—";
  }

  const total = Math.max(0, Math.round(seconds));

  if (total < 60) return `${total} s`;

  const minutes = Math.floor(total / 60);

  if (total < 3600) {
    const rest = total % 60;

    return rest ? `${minutes} min ${rest} s` : `${minutes} min`;
  }

  const hours = Math.floor(total / 3600);
  const restMinutes = Math.floor((total % 3600) / 60);

  return restMinutes ? `${hours} h ${restMinutes} min` : `${hours} h`;
}