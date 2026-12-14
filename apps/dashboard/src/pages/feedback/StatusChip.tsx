import { Chip, type SxProps, type Theme } from "@mui/material";

import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";

import { BRAND } from "../../theme/dashboardTheme";
import { formatLabel } from "../analytics/analyticsUtils";

const BASE_SX: SxProps<Theme> = {
  fontWeight: 700,
  border: "2px solid",
  "& .MuiChip-icon": { color: "inherit" },
};

// Black text on every light fill, so each status stays readable.
const STATUS_SX: Record<string, SxProps<Theme>> = {
  submitted: {
    bgcolor: BRAND.lightYellow,
    color: BRAND.black,
    borderColor: BRAND.lightYellow,
  },
  reviewed: {
    bgcolor: BRAND.white,
    color: BRAND.black,
    borderColor: BRAND.darkYellow,
  },
  approved: {
    bgcolor: BRAND.black,
    color: BRAND.white,
    borderColor: BRAND.black,
  },
  rejected: {
    bgcolor: BRAND.white,
    color: BRAND.black,
    borderColor: BRAND.black,
    borderStyle: "dashed",
  },
  resolved: {
    bgcolor: BRAND.darkYellow,
    color: BRAND.black,
    borderColor: BRAND.darkYellow,
  },
};

const FALLBACK_SX: SxProps<Theme> = {
  bgcolor: BRAND.white,
  color: BRAND.black,
  borderColor: BRAND.black,
};

export function StatusChip({ status }: { status: string }) {
  const icon =
    status === "approved" ? (
      <CheckIcon />
    ) : status === "rejected" ? (
      <CloseIcon />
    ) : undefined;

  return (
    <Chip
      size="small"
      icon={icon}
      label={formatLabel(status)}
      sx={[BASE_SX, STATUS_SX[status] ?? FALLBACK_SX] as SxProps<Theme>}
    />
  );
}
