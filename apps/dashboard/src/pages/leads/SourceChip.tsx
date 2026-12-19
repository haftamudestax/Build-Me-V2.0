import { Chip, type SxProps, type Theme } from "@mui/material";

import { BRAND } from "../../theme/dashboardTheme";
import { sourceWithOrigin } from "./leadLabels";

// A different look for each source. The words say the same thing, so colour is
// never the only clue.
const SOURCE_SX: Record<string, SxProps<Theme>> = {
  quick_wins: {
    bgcolor: BRAND.lightYellow,
    color: BRAND.black,
    borderColor: BRAND.lightYellow,
  },
  referral: {
    bgcolor: BRAND.black,
    color: BRAND.white,
    borderColor: BRAND.black,
  },
  talk_to_us: {
    bgcolor: BRAND.white,
    color: BRAND.black,
    borderColor: BRAND.darkYellow,
  },
};

const FALLBACK_SX: SxProps<Theme> = {
  bgcolor: BRAND.white,
  color: BRAND.black,
  borderColor: BRAND.black,
};

export function SourceChip({
  source,
  origin,
}: {
  source: string;
  origin: string | null;
}) {
  return (
    <Chip
      size="small"
      label={sourceWithOrigin(source, origin)}
      sx={
        [
          { fontWeight: 700, border: "2px solid" },
          SOURCE_SX[source] ?? FALLBACK_SX,
        ] as SxProps<Theme>
      }
    />
  );
}
