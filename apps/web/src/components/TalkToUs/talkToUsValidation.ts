import {
  emptyRegistration,
  validateRegistration,
} from "../GetQuickWins/ownershipAudit/registration";

export const MESSAGE_MIN_LENGTH = 10;
export const MESSAGE_MAX_LENGTH = 1000;
export const SUBJECT_MIN_LENGTH = 3;
export const SUBJECT_MAX_LENGTH = 150;

export const SENDER_TYPES = ["individual", "business"] as const;

export type SenderType = (typeof SENDER_TYPES)[number];

export interface TalkToUsValues {
  name: string;
  email: string;
  message: string;
  subject: string;
  senderType: SenderType | "";
  website: string;
}

export interface TalkToUsErrors {
  name?: string;
  email?: string;
  message?: string;
  subject?: string;
  senderType?: string;
}

export const emptyTalkToUs: TalkToUsValues = {
  name: "",
  email: "",
  message: "",
  subject: "",
  senderType: "",
  website: "",
};

function validateMessageText(message: string): string | undefined {
  const length = message.trim().length;

  if (length < MESSAGE_MIN_LENGTH) {
    return `Please write at least ${MESSAGE_MIN_LENGTH} characters so we know how to help.`;
  }

  if (length > MESSAGE_MAX_LENGTH) {
    return `Please keep your message under ${MESSAGE_MAX_LENGTH} characters.`;
  }

  return undefined;
}

export function validateDetails(
  values: TalkToUsValues,
): Pick<TalkToUsErrors, "name" | "email"> {
  const registration = validateRegistration({
    ...emptyRegistration,
    name: values.name,
    email: values.email,
  });

  const errors: Pick<TalkToUsErrors, "name" | "email"> = {};

  if (registration.name) errors.name = registration.name;
  if (registration.email) errors.email = registration.email;

  return errors;
}

export function validateAbout(
  values: TalkToUsValues,
): Pick<TalkToUsErrors, "senderType"> {
  return values.senderType
    ? {}
    : { senderType: "Please choose the option that describes you best." };
}

export function validateRequest(
  values: TalkToUsValues,
): Pick<TalkToUsErrors, "subject" | "message"> {
  const errors: Pick<TalkToUsErrors, "subject" | "message"> = {};

  const subjectLength = values.subject.trim().length;

  if (subjectLength < SUBJECT_MIN_LENGTH) {
    errors.subject = `Please enter a subject of at least ${SUBJECT_MIN_LENGTH} characters.`;
  } else if (subjectLength > SUBJECT_MAX_LENGTH) {
    errors.subject = `Please keep the subject under ${SUBJECT_MAX_LENGTH} characters.`;
  }

  const messageError = validateMessageText(values.message);

  if (messageError) errors.message = messageError;

  return errors;
}
export function validateTalkToUs(values: TalkToUsValues): TalkToUsErrors {
  const errors: TalkToUsErrors = { ...validateDetails(values) };

  const messageError = validateMessageText(values.message);

  if (messageError) errors.message = messageError;

  return errors;
}