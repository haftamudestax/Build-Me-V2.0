import {
  EMAIL_FIELDS,
  NAME_FIELDS,
  type ColumnSpec,
} from "../records/recordFields";
import { RecordsPage, type RecordsPageConfig } from "../records/RecordsPage";

const PROJECT_FIELDS = [
  "project_title",
  "title",
  "project_name",
  "package",
  "selected_package",
  "package_name",
  "subject",
] as const;

const COLUMNS: readonly ColumnSpec[] = [
  { id: "status", header: "Status", candidates: ["status"], kind: "status" },
  {
    id: "service",
    header: "Service",
    candidates: ["type", "path", "booking_type", "service", "kind"],
    kind: "badge",
  },
  { id: "name", header: "Name", candidates: NAME_FIELDS },
  { id: "email", header: "Email", candidates: EMAIL_FIELDS },
  { id: "project", header: "Project / package", candidates: PROJECT_FIELDS },
  {
    id: "when",
    header: "Meeting time",
    candidates: [
      "scheduled_at",
      "meeting_at",
      "starts_at",
      "start_time",
      "meeting_date",
      "preferred_date",
      "date",
    ],
    kind: "date",
  },
  {
    id: "reference",
    header: "Reference",
    candidates: ["reference", "reference_code", "booking_reference"],
  },
  {
    id: "received",
    header: "Received",
    candidates: ["created_at", "submitted_at"],
    kind: "date",
  },
];

const CONFIG: RecordsPageConfig = {
  title: "Bookings",
  description:
    "Requests sent through Work With Me: delivery projects, mentoring and coffee meetings.",
  endpoint: "/api/admin/bookings",
  noun: "booking",
  typeLabel: "Service",
  searchLabel: "Search name, email or project",
  columns: COLUMNS,
  titleFields: [...PROJECT_FIELDS, ...NAME_FIELDS],
  emptyMessage:
    "No bookings yet. They appear here when someone submits a Work With Me request.",
};

export function BookingsPage() {
  return <RecordsPage config={CONFIG} />;
}
