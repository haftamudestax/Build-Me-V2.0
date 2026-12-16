import { Button, type ButtonProps } from "@mui/material";

import type { PreferencesOpenedFrom } from "./consentModel";
import { openCookiePreferences } from "./consentStore";

interface CookieSettingsLinkProps extends Omit<ButtonProps, "onClick"> {
  from?: PreferencesOpenedFrom;
}

export function CookieSettingsLink({
  from = "footer",
  children,
  ...props
}: CookieSettingsLinkProps) {
  return (
    <Button
      type="button"
      variant="text"
      onClick={() => openCookiePreferences(from)}
      sx={{ textTransform: "none", fontWeight: 600 }}
      {...props}
    >
      {children ?? "Cookie settings"}
    </Button>
  );
}
