import { Box, IconButton, Tooltip } from "@mui/material";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";

import { OPEN_PUSH_DIALOG_EVENT } from "./consentConfig";

export function FloatingPushNotificationButton() {
  function openDialog(): void {
    window.dispatchEvent(new CustomEvent(OPEN_PUSH_DIALOG_EVENT));
  }

  return (
    <Box
      sx={{
        position: "fixed",
        right: { xs: 0, sm: 0 },
        bottom: { xs: 80, sm: 100 },
        zIndex: 1300,
        width: 64,
        height: 64,
        backgroundColor: "#facc15",
        p: "5px",
        boxSizing: "border-box",
      }}
    >
      <Tooltip title="Push notification settings" placement="left">
        <IconButton
          aria-label="Open push notification settings"
          onClick={openDialog}
          sx={{
            width: "100%",
            height: "100%",
            borderRadius: 0,
            backgroundColor: "#ffffff",
            color: "#171717",
            "&:hover": {
              backgroundColor: "#f5f5f5",
            },
          }}
        >
          <NotificationsNoneIcon sx={{ fontSize: 27 }} />
        </IconButton>
      </Tooltip>
    </Box>
  );
}
