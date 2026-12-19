import type { SxProps, Theme } from "@mui/material";

const BLACK = "var(--color-black, #000000)";
const WHITE = "var(--color-white, #ffffff)";
const LIGHT_YELLOW = "var(--color-light-yellow, #F7B733)";
const DARK_YELLOW = "var(--color-dark-yellow, #D99B16)";

const focusRing = { outline: `3px solid ${BLACK}`, outlineOffset: 2 } as const;

/**
 * Accept and Reject share this style on purpose: refusing must be as easy as
 * accepting.
 */
export const choiceButtonSx: SxProps<Theme> = {
  minWidth: 130,
  fontWeight: 800,
  textTransform: "none",
  color: BLACK,
  border: `2px solid ${BLACK}`,
  borderRadius: 1,
  "&:hover": {
    border: `2px solid ${BLACK}`,
    bgcolor: `color-mix(in srgb, ${LIGHT_YELLOW} 30%, ${WHITE})`,
  },
  "&:focus-visible": focusRing,
};

/** For Save preferences and Done: the one confirming action. */
export const primaryButtonSx: SxProps<Theme> = {
  minWidth: 130,
  fontWeight: 800,
  textTransform: "none",
  color: BLACK,
  bgcolor: LIGHT_YELLOW,
  border: `2px solid ${BLACK}`,
  borderRadius: 1,
  boxShadow: "none",
  "&:hover": { bgcolor: DARK_YELLOW, boxShadow: "none" },
  "&:focus-visible": focusRing,
};

export const dialogTitleSx: SxProps<Theme> = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 2,
  px: 3,
  py: 2,
  fontWeight: 800,
  fontSize: "1.15rem",
  letterSpacing: "-0.015em",
  lineHeight: 1.3,
  textTransform: "uppercase",
  bgcolor: "var(--color-amber-50)",
  color: "var(--color-dark-yellow)",
  borderBottom: "1.5px solid var(--color-amber-100)",
  "& .MuiIconButton-root": {
    color: "var(--color-dark-yellow)",
    borderRadius: 1.5,
    transition:
      "background-color 150ms ease, color 150ms ease, transform 150ms ease",
    "&:hover": {
      bgcolor: "var(--color-amber-100)",
      color: "var(--color-black)",
    },
    "&:active": {
      transform: "scale(0.95)",
    },
  },
};
export const dialogTitleTextSx: SxProps<Theme> = {
  fontWeight: 800,
  fontSize: "1.15rem",
};

/** On a phone the buttons fill the row, so each is easy to hit. */
export const dialogActionsSx: SxProps<Theme> = {
  px: 3,
  py: 2,
  gap: 1,
  flexWrap: "wrap",
  "& .MuiButton-root": { flex: { xs: "1 1 100%", sm: "0 0 auto" }, m: 0 },
};