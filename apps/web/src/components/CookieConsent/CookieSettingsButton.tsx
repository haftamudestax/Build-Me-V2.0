import { Button, type ButtonProps } from "@mui/material";

import type { PreferencesOpenedFrom } from "./consentModel";
import { openCookiePreferences } from "./consentStore";

interface CookieSettingsButtonProps extends Omit<ButtonProps, "onClick"> {
  from?: PreferencesOpenedFrom;
}

export function CookieSettingsButton({
  from = "footer",
  children,
  ...props
}: CookieSettingsButtonProps) {
  return (
    <Button
      type="button"
      variant="text"
      onClick={() => openCookiePreferences(from)}
      sx={{
        textTransform: "none",
        fontWeight: 600,
        color: "var(--color-light-yellow)",
      }}
      {...props}
    >
      {children ?? "Cookie settings"}
    </Button>
  );
}
