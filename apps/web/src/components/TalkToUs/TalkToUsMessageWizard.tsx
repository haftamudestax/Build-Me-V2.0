import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  Alert,
  Box,
  Button,
  LinearProgress,
  TextField,
  Typography,
} from "@mui/material";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  FileText,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

import { trackTalkToUs } from "./talkToUsAnalytics";
import {
  createIdempotencyKey,
  submitTalkToUsMessage,
  TalkToUsSubmitError,
  type TalkToUsReceipt,
} from "./talkToUsSubmit";
import {
  MESSAGE_MAX_LENGTH,
  validateAbout,
  validateDetails,
  validateRequest,
  type SenderType,
  type TalkToUsErrors,
  type TalkToUsValues,
} from "./talkToUsValidation";

type Step = 1 | 2 | 3;

interface StepInfo {
  label: string;
  name: string;
  icon: LucideIcon;
  heading: string;
  description: string;
}

interface TalkToUsMessageWizardProps {
  values: TalkToUsValues;
  onChange: (values: TalkToUsValues) => void;
  /** Called by Back on the first step. */
  onBack: () => void;
  onSent: (receipt: TalkToUsReceipt) => void;
}

const STEPS: readonly StepInfo[] = [
  {
    label: "Your Details",
    name: "Your Details",
    icon: User,
    heading: "Who are you?",
    description: "So I know who to reply to.",
  },
  {
    label: "About You",
    name: "About You",
    icon: Users,
    heading: "What best describes you?",
    description: "This helps me understand how to help you best.",
  },
  {
    label: "Your Request",
    name: "Your Request",
    icon: FileText,
    heading: "What is your question?",
    description: "Tell me what you need and I will reply.",
  },
];

const TOTAL_STEPS = STEPS.length;

const SENDER_OPTIONS: ReadonlyArray<{
  value: SenderType;
  label: string;
  icon: LucideIcon;
}> = [
  { value: "individual", label: "Individual", icon: User },
  { value: "business", label: "Business", icon: Building2 },
];

const cream =
  "color-mix(in srgb, var(--color-light-yellow) 14%, var(--color-white))";
const creamBorder =
  "color-mix(in srgb, var(--color-light-yellow) 40%, var(--color-white))";
const ink = "#111318";

const hiddenInput: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
};

function validateStep(step: Step, values: TalkToUsValues): TalkToUsErrors {
  if (step === 1) return validateDetails(values);
  if (step === 2) return validateAbout(values);

  return validateRequest(values);
}

function Stepper({ step }: { step: Step }) {
  return (
    <Box aria-hidden="true" sx={{ display: "flex", alignItems: "flex-start" }}>
      {STEPS.map((item, index) => {
        const number = index + 1;
        const reached = number <= step;
        const Icon = item.icon;
        const align =
          index === 0
            ? "flex-start"
            : index === STEPS.length - 1
              ? "flex-end"
              : "center";

        return (
          <Fragment key={item.label}>
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: align,
                gap: 0.75,
                minWidth: 0,
              }}
            >
              <Box
                sx={{
                  display: "grid",
                  placeItems: "center",
                  width: 44,
                  height: 44,
                  flexShrink: 0,
                  border: "2px solid",
                  borderColor: reached ? ink : creamBorder,
                  borderRadius: 0.5,
                  bgcolor: reached
                    ? "var(--color-light-yellow)"
                    : "var(--color-white)",
                  color: ink,
                }}
              >
                <Icon size={20} />
              </Box>

              <Typography
                component="span"
                sx={{
                  fontSize: "0.6875rem",
                  fontWeight: 800,
                  letterSpacing: "0.02em",
                  textTransform: "uppercase",
                  color: ink,
                  whiteSpace: { xs: "normal", sm: "nowrap" },
                  textAlign:
                    index === 0 ? "left" : index === 2 ? "right" : "center",
                }}
              >
                {item.label}
              </Typography>
            </Box>

            {index < STEPS.length - 1 && (
              <Box
                sx={{
                  flex: 1,
                  height: 2,
                  mt: "21px",
                  mx: 1,
                  minWidth: 8,
                  bgcolor:
                    number < step ? "var(--color-light-yellow)" : creamBorder,
                }}
              />
            )}
          </Fragment>
        );
      })}
    </Box>
  );
}

export function TalkToUsMessageWizard({
  values,
  onChange,
  onBack,
  onSent,
}: TalkToUsMessageWizardProps) {
  const [step, setStep] = useState<Step>(1);
  const [touched, setTouched] = useState<
    Partial<Record<keyof TalkToUsErrors, boolean>>
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const idempotencyKey = useRef(createIdempotencyKey());

  const info = STEPS[step - 1];
  const stepErrors = validateStep(step, values);
  const isStepValid = Object.keys(stepErrors).length === 0;

  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  function updateField<K extends keyof TalkToUsValues>(
    field: K,
    value: TalkToUsValues[K],
  ): void {
    onChange({ ...values, [field]: value });
  }

  function markTouched(field: keyof TalkToUsErrors): void {
    setTouched((previous) => ({ ...previous, [field]: true }));
  }

  function errorFor(field: keyof TalkToUsErrors): string | undefined {
    return touched[field] ? stepErrors[field] : undefined;
  }

  function handleNext(): void {
    if (!isStepValid || step === TOTAL_STEPS) return;

    trackTalkToUs("talk_to_us.step_completed", {
      completedStep: step,
      nextStep: step + 1,
    });
    setStep((step + 1) as Step);
  }

  function handleBack(): void {
    if (isSubmitting) return;

    if (step === 1) onBack();
    else setStep((step - 1) as Step);
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    if (step < TOTAL_STEPS) {
      handleNext();
      return;
    }

    if (isSubmitting || !isStepValid) return;

    const firstInvalid = ([1, 2, 3] as const).find(
      (candidate) => Object.keys(validateStep(candidate, values)).length > 0,
    );

    if (firstInvalid && firstInvalid !== step) {
      setStep(firstInvalid);
      return;
    }

    if (values.website.trim() !== "") {
      trackTalkToUs("talk_to_us.message_blocked");
      onSent({ reference: "RECEIVED" });
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    const message = values.message.trim();

    try {
      const receipt = await submitTalkToUsMessage({
        name: values.name.trim(),
        email: values.email.trim(),
        message,
        subject: values.subject.trim(),
        ...(values.senderType ? { senderType: values.senderType } : {}),
        idempotencyKey: idempotencyKey.current,
      });

      trackTalkToUs("talk_to_us.message_sent", {
        messageLength: message.length,
      });
      onSent(receipt);
    } catch (error) {
      const known = error instanceof TalkToUsSubmitError ? error : null;

      setSubmitError(
        known?.message ?? "Something went wrong. Please try again.",
      );
      trackTalkToUs("talk_to_us.message_failed", {
        reason: known?.code ?? "unknown",
      });
      setIsSubmitting(false);
    }
  }

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit}
      sx={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        gap: 2.5,
        minWidth: 0,
      }}
    >
      <Stepper step={step} />

      <Box>
        <LinearProgress
          variant="determinate"
          value={(step / TOTAL_STEPS) * 100}
          aria-label={`Step ${step} of ${TOTAL_STEPS}`}
          sx={{
            height: 8,
            border: "1px solid",
            borderColor: ink,
            borderRadius: 0,
            bgcolor: cream,
            "& .MuiLinearProgress-bar": {
              bgcolor: "var(--color-light-yellow)",
            },
          }}
        />

        <Typography
          aria-live="polite"
          sx={{ mt: 1, fontSize: "0.8125rem", fontWeight: 800, color: ink }}
        >
          Step {step} of {TOTAL_STEPS} — {info.name}
        </Typography>
      </Box>

      <Box>
        <Typography
          ref={headingRef}
          tabIndex={-1}
          component="h3"
          sx={{
            fontSize: "1.375rem",
            fontWeight: 800,
            lineHeight: 1.25,
            color: ink,
            outline: "none",
          }}
        >
          {info.heading}
        </Typography>
        <Typography component="p" sx={{ mt: 0.75, color: "#30343B" }}>
          {info.description}
        </Typography>
      </Box>

      {step === 1 && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
          <TextField
            label="Name"
            name="name"
            value={values.name}
            onChange={(event) => updateField("name", event.target.value)}
            onBlur={() => markTouched("name")}
            error={Boolean(errorFor("name"))}
            helperText={errorFor("name")}
            slotProps={{ htmlInput: { autoComplete: "name" } }}
            required
            fullWidth
          />

          <TextField
            label="Email"
            name="email"
            type="email"
            value={values.email}
            onChange={(event) => updateField("email", event.target.value)}
            onBlur={() => markTouched("email")}
            error={Boolean(errorFor("email"))}
            helperText={errorFor("email")}
            slotProps={{ htmlInput: { autoComplete: "email" } }}
            required
            fullWidth
          />
        </Box>
      )}

      {step === 2 && (
        <Box component="fieldset" sx={{ m: 0, p: 0, border: 0, minWidth: 0 }}>
          <Box component="legend" sx={{ ...hiddenInput }}>
            What best describes you?
          </Box>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: 1.5,
            }}
          >
            {SENDER_OPTIONS.map((option) => {
              const selected = values.senderType === option.value;
              const Icon = option.icon;

              return (
                <Box
                  component="label"
                  key={option.value}
                  sx={{
                    position: "relative",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 2,
                    minHeight: 96,
                    p: 2,
                    cursor: "pointer",
                    border: "2px solid",
                    borderColor: selected ? ink : creamBorder,
                    bgcolor: selected ? cream : "var(--color-white)",
                    transition:
                      "background-color 0.2s ease, border-color 0.2s ease",
                    "&:hover": { borderColor: "var(--color-light-yellow)" },
                    "&:focus-within": {
                      outline: `3px solid ${ink}`,
                      outlineOffset: 2,
                    },
                  }}
                >
                  <input
                    type="radio"
                    name="senderType"
                    value={option.value}
                    checked={selected}
                    onChange={() => updateField("senderType", option.value)}
                    style={hiddenInput}
                  />

                  <Box
                    aria-hidden="true"
                    sx={{ color: "var(--color-dark-yellow)", display: "flex" }}
                  >
                    <Icon size={22} />
                  </Box>

                  <Typography
                    component="span"
                    sx={{ fontWeight: 800, fontSize: "1.0625rem", color: ink }}
                  >
                    {option.label}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </Box>
      )}

      {step === 3 && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
          <TextField
            label="Subject"
            name="subject"
            value={values.subject}
            onChange={(event) => updateField("subject", event.target.value)}
            onBlur={() => markTouched("subject")}
            error={Boolean(errorFor("subject"))}
            helperText={errorFor("subject")}
            required
            fullWidth
          />

          <TextField
            label="Your Question"
            name="message"
            placeholder="Your question..."
            value={values.message}
            onChange={(event) => updateField("message", event.target.value)}
            onBlur={() => markTouched("message")}
            error={Boolean(errorFor("message"))}
            helperText={
              errorFor("message") ??
              `${values.message.trim().length}/${MESSAGE_MAX_LENGTH}`
            }
            multiline
            minRows={4}
            required
            fullWidth
          />
        </Box>
      )}

      <Box
        aria-hidden="true"
        sx={{
          position: "absolute",
          left: "-10000px",
          width: 1,
          height: 1,
          overflow: "hidden",
        }}
      >
        <TextField
          label="Website"
          name="website"
          value={values.website}
          onChange={(event) => updateField("website", event.target.value)}
          slotProps={{ htmlInput: { tabIndex: -1, autoComplete: "off" } }}
        />
      </Box>

      {submitError && <Alert severity="error">{submitError}</Alert>}

      <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
        <Button
          type="button"
          variant="outlined"
          startIcon={<ArrowLeft size={18} aria-hidden="true" />}
          onClick={handleBack}
          disabled={isSubmitting}
          sx={{
            textTransform: "none",
            fontWeight: 800,
            color: ink,
            border: "2px solid",
            borderColor: ink,
            borderRadius: 0.5,
            px: 2.5,
            "&:hover": {
              border: "2px solid",
              borderColor: ink,
              bgcolor: cream,
            },
          }}
        >
          Back
        </Button>

        {step < TOTAL_STEPS ? (
          <Button
            type="button"
            variant="contained"
            endIcon={<ArrowRight size={18} aria-hidden="true" />}
            onClick={handleNext}
            disabled={!isStepValid}
            sx={nextButtonSx}
          >
            Next
          </Button>
        ) : (
          <Button
            type="submit"
            variant="contained"
            endIcon={<ArrowRight size={18} aria-hidden="true" />}
            disabled={!isStepValid || isSubmitting}
            sx={nextButtonSx}
          >
            {isSubmitting ? "Sending..." : "Send Message"}
          </Button>
        )}
      </Box>
    </Box>
  );
}

const nextButtonSx = {
  textTransform: "none",
  fontWeight: 800,
  color: ink,
  bgcolor: "var(--color-light-yellow)",
  borderRadius: 0.5,
  boxShadow: "none",
  px: 2.5,
  "&:hover": { bgcolor: "var(--color-dark-yellow)", boxShadow: "none" },
  "&.Mui-disabled": {
    bgcolor:
      "color-mix(in srgb, var(--color-light-yellow) 45%, var(--color-white))",
    color: "rgba(17, 19, 24, 0.5)",
  },
} as const;
