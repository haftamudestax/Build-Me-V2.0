import { createTheme } from "@mui/material/styles";

export const BRAND = {
  darkYellow: "#D99B16",
  lightYellow: "#F7B733",
  black: "#000000",
  white: "#FFFFFF",
} as const;

/** Black and white mixes, for chart colours that need more than four shades. */
export const GRAY = {
  dark: "#404040",
  mid: "#808080",
  light: "#B3B3B3",
} as const;

/** Tints mixed from the brand colours. */
export const SURFACE = {
  /** White with 6% light yellow. */
  page: "#FFFBF3",
  /** White with 14% light yellow. */
  tint: "#FEF5E2",
  /** Light yellow mixed 40% with white. */
  softYellow: "#FAD485",
  border: "rgba(0, 0, 0, 0.14)",
  mutedText: "rgba(0, 0, 0, 0.65)",
} as const;

// Meaning for error, warning, info and success comes from icons and wording,
// so they all use black.
const blackRole = {
  main: BRAND.black,
  light: GRAY.dark,
  dark: BRAND.black,
  contrastText: BRAND.white,
} as const;

export const dashboardTheme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: BRAND.lightYellow,
      light: SURFACE.softYellow,
      dark: BRAND.darkYellow,
      contrastText: BRAND.black,
    },
    secondary: blackRole,
    error: blackRole,
    warning: blackRole,
    info: blackRole,
    success: blackRole,
    text: {
      primary: BRAND.black,
      secondary: SURFACE.mutedText,
      disabled: "rgba(0, 0, 0, 0.38)",
    },
    background: { default: SURFACE.page, paper: BRAND.white },
    divider: SURFACE.border,
    action: {
      hover: "rgba(247, 183, 51, 0.14)",
      selected: "rgba(247, 183, 51, 0.24)",
      focus: "rgba(247, 183, 51, 0.3)",
    },
  },
  shape: { borderRadius: 8 },
  components: {
    MuiButton: {
  defaultProps: { disableElevation: true },
  styleOverrides: {
    root: { textTransform: "none", fontWeight: 700 },
    text: { color: BRAND.black },
  },
  variants: [
    {
      props: { variant: "outlined", color: "primary" },
      style: {
        color: BRAND.black,
        borderColor: BRAND.black,
        "&:hover": {
          borderColor: BRAND.black,
          backgroundColor: "rgba(247, 183, 51, 0.2)",
        },
      },
    },
  ],
},
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: BRAND.black,
            borderWidth: 2,
          },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: { root: { "&.Mui-focused": { color: BRAND.black } } },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          color: BRAND.black,
          backgroundColor: SURFACE.tint,
          border: `1px solid ${BRAND.black}`,
          "& .MuiAlert-icon": { color: BRAND.black },
        },
        filled: {
          color: BRAND.white,
          backgroundColor: BRAND.black,
          "& .MuiAlert-icon": { color: BRAND.white },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: { fontWeight: 700, backgroundColor: SURFACE.tint },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { backgroundColor: "rgba(247, 183, 51, 0.3)" },
        bar: { backgroundColor: BRAND.darkYellow },
      },
    },
    MuiRating: {
      styleOverrides: {
        iconFilled: { color: BRAND.darkYellow },
        iconEmpty: { color: "rgba(0, 0, 0, 0.26)" },
      },
    },
  },
});