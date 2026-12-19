import { Link as RouterLink, Outlet, useLocation } from "react-router-dom";
import { Box, Tab, Tabs } from "@mui/material";

import { BRAND, SURFACE } from "../../theme/dashboardTheme";
import { EVENTS_PATH } from "../events/eventPaths";
import { ANALYTICS_PATH, activeAnalyticsTab } from "./analyticsTabs";
import { PRODUCTS_PATH } from "./products/productPaths";

export function AnalyticsLayout() {
  const { pathname } = useLocation();
  const active = activeAnalyticsTab(pathname);

  return (
    <Box>
      <Tabs
        value={active}
        role="navigation"
        aria-label="Analytics sections"
        variant="scrollable"
        scrollButtons="auto"
        sx={{
          mb: 3,
          borderBottom: `1px solid ${SURFACE.border}`,
          "& .MuiTabs-indicator": { height: 3, backgroundColor: BRAND.black },
          "& .MuiTab-root": {
            textTransform: "none",
            fontWeight: 700,
            fontSize: "0.9375rem",
            color: BRAND.black,
            minWidth: 120,
          },
          "& .MuiTab-root.Mui-selected": {
            color: BRAND.black,
            backgroundColor: SURFACE.tint,
          },
        }}
      >
        <Tab
          component={RouterLink}
          to={ANALYTICS_PATH}
          value="analytics"
          label="Analytics"
          aria-current={active === "analytics" ? "page" : undefined}
        />
        <Tab
          component={RouterLink}
          to={PRODUCTS_PATH}
          value="products"
          label="Products"
          aria-current={active === "products" ? "page" : undefined}
        />
        <Tab
          component={RouterLink}
          to={EVENTS_PATH}
          value="events"
          label="Events"
          aria-current={active === "events" ? "page" : undefined}
        />
      </Tabs>

      <Outlet />
    </Box>
  );
}
