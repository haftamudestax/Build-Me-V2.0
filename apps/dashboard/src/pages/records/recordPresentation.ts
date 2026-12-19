import { formatDateTime } from "../analytics/analyticsUtils";
import { EMAIL_FIELDS, NAME_FIELDS, emailOf, isEmpty, isStructured } from "./recordFields";

export interface DetailField {
  key: string;
  label: string;
  value: string;
  /** A mailto: or tel: link, when the value is an email or a phone number. */
  href?: string;
  wide?: boolean;
  mono?: boolean;
}

export interface DetailSection {
  id: string;
  title: string;
  fields: DetailField[];
}

export interface RecordSummary {
  title: string;
  status: string | null;
  service: string | null;
  receivedAt: string | null;
  reference: string | null;
  email: string | null;
  phone: string | null;
  sections: DetailSection[];
  technical: DetailField[];
}

export interface DescribeOptions {
  /** Fields tried in order for the heading. */
  titleFields: readonly string[];
  /** "booking" or "lead" */
  noun: string;
}

export interface PresentContext {
  /** Found anywhere in the record, such as "USD". Used for budgets and prices. */
  currency: string | null;
}

type SectionId = "contact" | "project" | "meeting" | "message" | "technical" | "other";

const PHONE_KEYS = ["phone", "phone_number", "mobile", "whatsapp"] as const;

const CONTACT_KEYS: ReadonlySet<string> = new Set([
  ...NAME_FIELDS,
  ...EMAIL_FIELDS,
  ...PHONE_KEYS,
  "organisation",
  "organization",
  "company",
  "company_name",
  "job_title",
  "country",
  "city",
]);

const MEETING_KEYS: ReadonlySet<string> = new Set([
  "scheduled_at",
  "meeting_at",
  "starts_at",
  "start_time",
  "end_time",
  "meeting_date",
  "preferred_date",
  "preferred_time",
  "date",
  "time",
  "duration",
  "duration_minutes",
  "format",
  "meeting_format",
  "meeting_type",
  "timezone",
  "time_zone",
  "location",
  "meeting_link",
  "link",
]);

const PROJECT_KEYS: ReadonlySet<string> = new Set([
  "budget",
  "timeline",
  "deadline",
  "package",
  "package_name",
  "selected_package",
  "tier",
  "platform",
  "goals",
  "features",
  "tech_stack",
]);

const MESSAGE_KEYS: ReadonlySet<string> = new Set([
  "message",
  "notes",
  "note",
  "comments",
  "additional_info",
  "additional_notes",
  "topic",
  "subject",
  "goal",
  "description",
]);

const TECHNICAL_KEYS: ReadonlySet<string> = new Set([
  "id",
  "visitor_id",
  "session_id",
  "updated_at",
  "idempotency_key",
]);

/** Shown in the header, so not repeated in a section. */
const SERVICE_KEYS = ["type", "path", "booking_type", "service", "kind"] as const;
const REFERENCE_KEYS = ["reference", "reference_code", "booking_reference"] as const;

const CONTACT_ORDER = [...NAME_FIELDS, ...EMAIL_FIELDS, ...PHONE_KEYS, "organisation", "organization", "company", "company_name"];
const PROJECT_ORDER = ["project_type", "project_description", "budget", "timeline", "deadline", "package", "tier"];
const MEETING_ORDER = ["scheduled_at", "meeting_at", "starts_at", "meeting_date", "preferred_date", "date", "time", "duration", "format", "timezone", "time_zone", "location"];

const LABEL_PREFIXES = ["project_", "meeting_", "contact_", "customer_", "requester_", "booking_"];

const LABEL_OVERRIDES: Record<string, string> = {
  time_zone: "Time zone",
  timezone: "Time zone",
  phone_number: "Phone",
  full_name: "Name",
  nps_score: "NPS score",
};

const ENUM_VALUE = /^[a-z0-9]+(?:[_-][a-z0-9]+)*$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const BUDGET_KEY = /(^|_)budget$/;
const MONEY_KEY = /(^|_)(price|amount|cost|fee|total|salary)$/;
const WIDE_LENGTH = 80;
const MAX_CURRENCY_DEPTH = 4;

/** "web_application" becomes "Web application". */
export function sentenceCase(text: string): string {
  const spaced = text.replace(/[_-]+/g, " ").trim();

  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** "project_type" becomes "Type". The section already says "Project". */
export function fieldLabel(key: string): string {
  if (LABEL_OVERRIDES[key]) return LABEL_OVERRIDES[key];

  const stripped = LABEL_PREFIXES.reduce(
    (current, prefix) =>
      current.startsWith(prefix) && current.length > prefix.length
        ? current.slice(prefix.length)
        : current,
    key,
  );

  return sentenceCase(stripped);
}

function formatDateOnly(text: string): string {
  const date = new Date(`${text}T00:00:00Z`);

  return Number.isNaN(date.getTime())
    ? text
    : date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
}

/** "1000_5000" becomes "USD 1,000 – 5,000", and "5000_plus" becomes "USD 5,000+". */
export function formatBudget(value: string, currency: string | null): string {
  if (!ENUM_VALUE.test(value)) return value;

  const tokens = value.split(/[_-]/).filter(Boolean);
  const numeric = (token: string): boolean => /^\d+$/.test(token);
  const number = (token: string): string => Number(token).toLocaleString("en-US");
  const prefix = currency ? `${currency} ` : "";

  if (tokens.length === 2 && tokens.every(numeric)) {
    return `${prefix}${number(tokens[0])} – ${number(tokens[1])}`;
  }

  if (tokens.length === 2 && numeric(tokens[0]) && tokens[1] === "plus") {
    return `${prefix}${number(tokens[0])}+`;
  }

  return (
    prefix +
    sentenceCase(tokens.map((token) => (numeric(token) ? number(token) : token)).join(" "))
  );
}

/** A value as a person would say it. */
export function presentValue(
  key: string,
  value: unknown,
  context: PresentContext,
  humanize = true,
): string {
  if (typeof value === "boolean") return value ? "Yes" : "No";

  if (typeof value === "number") {
    const text = value.toLocaleString("en-US");

    return MONEY_KEY.test(key) && context.currency
      ? `${context.currency} ${text}`
      : text;
  }

  if (Array.isArray(value)) {
    return value.map((item) => presentValue(key, item, context, humanize)).join(", ");
  }

  if (typeof value !== "string") return String(value);

  const text = value.trim();

  if (ISO_DATE_TIME.test(text) && !Number.isNaN(Date.parse(text))) {
    return formatDateTime(text);
  }

  if (ISO_DATE.test(text)) return formatDateOnly(text);

  if (humanize && BUDGET_KEY.test(key)) return formatBudget(text, context.currency);

  if (humanize && !UUID.test(text) && ENUM_VALUE.test(text) && text.length <= 60) {
    return sentenceCase(text);
  }

  return text;
}

function technicalValue(value: unknown): string {
  if (typeof value === "string" && ISO_DATE_TIME.test(value) && !Number.isNaN(Date.parse(value))) {
    return formatDateTime(value);
  }

  return isStructured(value) ? JSON.stringify(value) : String(value);
}

/** Looks for a currency such as "USD" anywhere in the record. */
export function findCurrency(value: unknown, depth = 0): string | null {
  if (!isStructured(value) || depth > MAX_CURRENCY_DEPTH) return null;

  if (!Array.isArray(value)) {
    const direct = (value as Record<string, unknown>).currency;

    if (typeof direct === "string" && direct.trim()) return direct.trim();
  }

  for (const child of Object.values(value)) {
    const found = findCurrency(child, depth + 1);

    if (found) return found;
  }

  return null;
}

function sectionOf(key: string): SectionId {
  if (TECHNICAL_KEYS.has(key) || /_id$/.test(key)) return "technical";
  if (CONTACT_KEYS.has(key) || /^(contact|customer|requester)_/.test(key)) return "contact";
  if (MEETING_KEYS.has(key) || /^meeting_/.test(key)) return "meeting";
  if (PROJECT_KEYS.has(key) || /^project_/.test(key)) return "project";
  if (MESSAGE_KEYS.has(key)) return "message";

  return "other";
}

function hrefFor(key: string, text: string): string | undefined {
  if ((EMAIL_FIELDS as readonly string[]).includes(key) && text.includes("@")) {
    return `mailto:${text}`;
  }

  if ((PHONE_KEYS as readonly string[]).includes(key)) {
    const digits = text.replace(/[^\d+]/g, "");

    return digits.replace(/\D/g, "").length >= 5 ? `tel:${digits}` : undefined;
  }

  return undefined;
}

function isWide(text: string, section: SectionId): boolean {
  return section === "message" || text.length > WIDE_LENGTH || text.includes("\n");
}

function toField(
  key: string,
  value: unknown,
  section: SectionId,
  context: PresentContext,
): DetailField {
  if (section === "technical") {
    return { key, label: fieldLabel(key), value: technicalValue(value), mono: true };
  }

  // Names, emails and free text are shown exactly as the visitor wrote them.
  const humanize = section !== "contact" && section !== "message";
  const text = presentValue(key, value, context, humanize);

  return {
    key,
    label: fieldLabel(key),
    value: text,
    href: hrefFor(key, text),
    wide: isWide(text, section),
  };
}

function orderBy(fields: DetailField[], order: readonly string[]): DetailField[] {
  const rank = (key: string): number => {
    const index = order.indexOf(key);

    return index === -1 ? order.length : index;
  };

  return [...fields].sort((a, b) => rank(a.key) - rank(b.key));
}

interface Leaf {
  path: string[];
  value: unknown;
}

function collectLeaves(value: unknown, path: string[], out: Leaf[]): void {
  if (Array.isArray(value)) {
    if (value.every((item) => !isStructured(item))) {
      out.push({ path, value });
    } else {
      value.forEach((item, index) => collectLeaves(item, [...path, String(index + 1)], out));
    }

    return;
  }

  if (isStructured(value)) {
    for (const [key, child] of Object.entries(value)) {
      if (!isEmpty(child)) collectLeaves(child, [...path, key], out);
    }

    return;
  }

  out.push({ path, value });
}

function groupTitle(rootKey: string, groupPath: string[]): string {
  if (groupPath.length === 0) return sentenceCase(rootKey);

  const last = groupPath[groupPath.length - 1];

  // An item of a list: "Package 2".
  if (/^\d+$/.test(last) && groupPath.length >= 2) {
    return `${sentenceCase(groupPath[groupPath.length - 2])} ${last}`;
  }

  return sentenceCase(last);
}

/** A nested value becomes readable sections, not a block of raw JSON. */
function flattenSections(
  rootKey: string,
  value: object,
  context: PresentContext,
): DetailSection[] {
  const leaves: Leaf[] = [];

  collectLeaves(value, [], leaves);

  const groups = new Map<string, DetailSection>();

  for (const leaf of leaves) {
    const groupPath = leaf.path.slice(0, -1);
    const id = [rootKey, ...groupPath].join("/");
    const leafKey = leaf.path[leaf.path.length - 1] ?? rootKey;
    const text = presentValue(leafKey, leaf.value, context);
    const group =
      groups.get(id) ?? { id, title: groupTitle(rootKey, groupPath), fields: [] };

    group.fields.push({
      key: `${id}/${leafKey}`,
      label: fieldLabel(leafKey),
      value: text,
      wide: isWide(text, "other"),
    });
    groups.set(id, group);
  }

  return [...groups.values()];
}

/**
 * Turns a record into what a person wants to read: a heading, then who,
 * what, when and what they said, with the technical details kept apart.
 */
export function describeRecord(
  record: Record<string, unknown>,
  columns: readonly string[],
  options: DescribeOptions,
): RecordSummary {
  const keys = columns.length > 0 ? columns : Object.keys(record);
  const context: PresentContext = { currency: findCurrency(record) };
  const used = new Set<string>();

  const present = (key: string): boolean => !isEmpty(record[key]);

  const take = (candidates: readonly string[]): unknown => {
    const key = candidates.find(present);

    if (!key) return null;

    used.add(key);

    return record[key];
  };

  const title = take(options.titleFields);
  const status = take(["status"]);
  const service = take(SERVICE_KEYS);
  const receivedAt = take(["created_at", "submitted_at"]);
  const reference = take(REFERENCE_KEYS);

  const buckets: Record<SectionId, DetailField[]> = {
    contact: [],
    project: [],
    meeting: [],
    message: [],
    technical: [],
    other: [],
  };

  const nested: DetailSection[] = [];

  for (const key of keys) {
    if (used.has(key) || !present(key)) continue;

    const value = record[key];

    if (isStructured(value)) {
      nested.push(...flattenSections(key, value, context));
      continue;
    }

    const section = sectionOf(key);

    buckets[section].push(toField(key, value, section, context));
  }

  const sections: DetailSection[] = [
    { id: "contact", title: "Contact", fields: orderBy(buckets.contact, CONTACT_ORDER) },
    { id: "project", title: "Project", fields: orderBy(buckets.project, PROJECT_ORDER) },
    { id: "meeting", title: "Meeting", fields: orderBy(buckets.meeting, MEETING_ORDER) },
    { id: "message", title: "Message", fields: buckets.message },
    ...nested,
    { id: "other", title: "Other details", fields: buckets.other },
  ].filter((section) => section.fields.length > 0);

  const phoneKey = PHONE_KEYS.find(present);
  const phoneText = phoneKey ? String(record[phoneKey]) : null;

  return {
    title: title === null ? `${sentenceCase(options.noun)} details` : String(title),
    status: status === null ? null : String(status),
    service:
      service === null ? null : presentValue("type", service, context),
    receivedAt:
      receivedAt === null ? null : presentValue("created_at", receivedAt, context),
    reference: reference === null ? null : String(reference),
    email: emailOf(record),
    phone: phoneText && hrefFor("phone", phoneText) ? phoneText : null,
    sections,
    technical: orderBy(buckets.technical, ["id", "visitor_id", "session_id", "updated_at"]),
  };
}

/** The plain-text version that "Copy details" puts on the clipboard. */
export function summaryToText(summary: RecordSummary): string {
  const header = [
    summary.title,
    [summary.service, summary.status ? sentenceCase(summary.status) : null]
      .filter(Boolean)
      .join(" · "),
    summary.receivedAt ? `Received ${summary.receivedAt}` : null,
    summary.reference ? `Reference ${summary.reference}` : null,
  ].filter((line): line is string => Boolean(line));

  const body = summary.sections.map((section) =>
    [
      `${section.title}:`,
      ...section.fields.map((field) => `${field.label}: ${field.value}`),
    ].join("\n"),
  );

  return [header.join("\n"), ...body].join("\n\n");
}