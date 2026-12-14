import { Chip } from "@mui/material";

import { BRAND } from "../../theme/dashboardTheme";
import { formatLabel } from "../analytics/analyticsUtils";

/** A super admin is black, an admin is yellow, anyone else is outlined. */
export function RoleChip({ role }: { role: string | null }) {
  if (!role) return <>—</>;

  const sx =
    role === "super_admin"
      ? { bgcolor: BRAND.black, color: BRAND.white, borderColor: BRAND.black }
      : role === "admin"
        ? {
            bgcolor: BRAND.lightYellow,
            color: BRAND.black,
            borderColor: BRAND.lightYellow,
          }
        : {
            bgcolor: BRAND.white,
            color: BRAND.black,
            borderColor: BRAND.black,
          };

  return (
    <Chip
      size="small"
      label={formatLabel(role)}
      sx={{ fontWeight: 700, border: "2px solid", ...sx }}
    />
  );
}
