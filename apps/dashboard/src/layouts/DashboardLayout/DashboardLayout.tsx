import { useState, type ReactNode } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  AppBar,
  Box,
  Button,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ThemeProvider,
  Toolbar,
  Typography,
} from "@mui/material";

import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import ChatBubbleOutlinedIcon from "@mui/icons-material/ChatBubbleOutlined";
import CloseIcon from "@mui/icons-material/Close";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import PeopleOutlinedIcon from "@mui/icons-material/PeopleOutlined";
import TrackChangesIcon from "@mui/icons-material/TrackChanges";

import { useAuth } from "../../hooks/useAuth/useAuth";
import { BRAND, SURFACE, dashboardTheme } from "../../theme/dashboardTheme";
import { DashboardLogo } from "./DashboardLogo";

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
  roles?: readonly string[];
}

interface SidebarProps {
  items: readonly NavItem[];
  onClose?: () => void;
}

const DRAWER_WIDTH = 260;

const ON_BLACK = "rgba(255, 255, 255, 0.85)";
const ON_BLACK_HOVER = "rgba(255, 255, 255, 0.1)";
const ON_BLACK_ACTIVE = "rgba(255, 255, 255, 0.16)";
const ON_BLACK_BORDER = "rgba(255, 255, 255, 0.18)";

const ADMIN_ROLES = ["admin", "super_admin"] as const;

const NAV_ITEMS: readonly NavItem[] = [
  {
    to: "/dashboard",
    label: "Overview",
    icon: <DashboardOutlinedIcon />,
    end: true,
  },
  {
    to: "/dashboard/leads",
    label: "Leads",
    icon: <TrackChangesIcon />,
    roles: ADMIN_ROLES,
  },
  {
    to: "/dashboard/bookings",
    label: "Bookings",
    icon: <CalendarMonthOutlinedIcon />,
    roles: ADMIN_ROLES,
  },
  {
    to: "/dashboard/feedback",
    label: "Feedbacks",
    icon: <ChatBubbleOutlinedIcon />,
    roles: ADMIN_ROLES,
  },
  {
    to: "/dashboard/analytics",
    label: "Analytics",
    icon: <InsightsOutlinedIcon />,
    roles: ADMIN_ROLES,
  },
  {
    to: "/dashboard/users",
    label: "Admin Management",
    icon: <PeopleOutlinedIcon />,
    roles: ADMIN_ROLES,
  },
];

function Sidebar({ items, onClose }: SidebarProps) {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        bgcolor: BRAND.black,
        color: BRAND.white,
      }}
    >
      {onClose ? (
        // Mobile drawer: covers the navbar, so it brings its own header.
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: 2.5,
            py: 1.5,
            borderBottom: 1,
            borderColor: ON_BLACK_BORDER,
          }}
        >
          <Typography sx={{ color: BRAND.white, fontWeight: 800 }}>
            Menu
          </Typography>

          <IconButton
            aria-label="Close navigation"
            onClick={onClose}
            size="small"
            sx={{ color: BRAND.white }}
          >
            <CloseIcon />
          </IconButton>
        </Box>
      ) : (
        // Desktop: leave room for the navbar above the list.
        <Toolbar />
      )}

      <Box
        component="nav"
        aria-label="Dashboard navigation"
        sx={{ flex: 1, overflowY: "auto", px: 1.5, py: 2 }}
      >
        <List
          disablePadding
          sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}
        >
          {items.map((item) => (
            <ListItem key={item.to} disablePadding>
              <ListItemButton
                component={NavLink}
                to={item.to}
                end={item.end}
                onClick={onClose}
                sx={{
                  borderLeft: "4px solid transparent",
                  borderRadius: 1,
                  color: ON_BLACK,
                  py: 1.1,
                  "& .MuiListItemIcon-root": {
                    minWidth: 40,
                    color: "inherit",
                  },
                  "&:hover": {
                    bgcolor: ON_BLACK_HOVER,
                    color: BRAND.white,
                  },
                  // React Router adds the "active" class to the current page.
                  "&.active": {
                    bgcolor: ON_BLACK_ACTIVE,
                    color: BRAND.white,
                    borderLeftColor: BRAND.lightYellow,
                    "& .MuiListItemIcon-root": { color: BRAND.lightYellow },
                  },
                  "&.Mui-focusVisible": {
                    outline: `2px solid ${BRAND.lightYellow}`,
                    outlineOffset: -2,
                  },
                }}
              >
                <ListItemIcon>{item.icon}</ListItemIcon>
                <ListItemText
                  primary={item.label}
                  slotProps={{
                    primary: { sx: { fontSize: "0.875rem", fontWeight: 600 } },
                  }}
                />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Box>
    </Box>
  );
}

export default function DashboardLayout() {
  const { user, role, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || (role ? item.roles.includes(role) : false),
  );

  async function handleSignOut() {
    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("[Auth] Sign-out failed:", error);
    }
  }

  const paperSx = {
    width: DRAWER_WIDTH,
    boxSizing: "border-box",
    border: 0,
    bgcolor: BRAND.black,
  } as const;

  return (
    <ThemeProvider theme={dashboardTheme}>
      <Box
        sx={{
          display: "flex",
          minHeight: "100vh",
          bgcolor: "background.default",
          color: "text.primary",
        }}
      >
        <Box
          component="a"
          href="#dashboard-content"
          sx={{
            position: "absolute",
            left: -9999,
            top: 8,
            zIndex: (theme) => theme.zIndex.tooltip,
            px: 2,
            py: 1,
            borderRadius: 1,
            bgcolor: BRAND.white,
            color: BRAND.black,
            border: `2px solid ${BRAND.black}`,
            fontSize: "0.875rem",
            fontWeight: 700,
            "&:focus": { left: 16 },
          }}
        >
          Skip to content
        </Box>

        {/* Top: the navbar. Logo on the left, user and Sign out on the right. */}
        <AppBar
          position="fixed"
          color="inherit"
          elevation={0}
          sx={{
            borderBottom: `1px solid ${SURFACE.border}`,
            bgcolor: BRAND.white,
            color: BRAND.black,
          }}
        >
          <Toolbar sx={{ gap: 1 }}>
            <IconButton
              edge="start"
              aria-label="Open navigation"
              aria-expanded={menuOpen}
              aria-controls="dashboard-sidebar"
              onClick={() => setMenuOpen(true)}
              sx={{ display: { md: "none" } }}
            >
              <MenuIcon />
            </IconButton>

            <DashboardLogo />

            <Box sx={{ flexGrow: 1 }} />

            <Box
              sx={{
                display: { xs: "none", sm: "block" },
                minWidth: 0,
                textAlign: "right",
              }}
            >
              <Typography
                noWrap
                sx={{ maxWidth: 240, fontSize: "0.875rem", fontWeight: 700 }}
              >
                {user?.email ?? "Authenticated user"}
              </Typography>
              <Typography
                sx={{
                  color: SURFACE.mutedText,
                  fontSize: "0.75rem",
                  textTransform: "capitalize",
                }}
              >
                {role?.replace("_", " ") ?? "Role unavailable"}
              </Typography>
            </Box>

            <Button
              type="button"
              variant="outlined"
              startIcon={<LogoutIcon />}
              onClick={handleSignOut}
              sx={{ flexShrink: 0, ml: { sm: 1 } }}
            >
              Sign out
            </Button>
          </Toolbar>
        </AppBar>

        {/* Left: the menu, under the navbar on large screens */}
        <Drawer
          variant="permanent"
          open
          sx={{
            display: { xs: "none", md: "block" },
            width: DRAWER_WIDTH,
            flexShrink: 0,
            "& .MuiDrawer-paper": {
              ...paperSx,
              // Sit beneath the navbar.
              zIndex: (theme) => theme.zIndex.appBar - 1,
            },
          }}
        >
          <Sidebar items={visibleItems} />
        </Drawer>

        {/* Left: the same menu as a slide-in drawer on small screens */}
        <Drawer
          id="dashboard-sidebar"
          variant="temporary"
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          slotProps={{ root: { keepMounted: true } }}
          sx={{
            display: { xs: "block", md: "none" },
            "& .MuiDrawer-paper": paperSx,
          }}
        >
          <Sidebar items={visibleItems} onClose={() => setMenuOpen(false)} />
        </Drawer>

        {/* Right: the results */}
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Pushes the page below the fixed navbar. */}
          <Toolbar />

          <Box
            component="main"
            id="dashboard-content"
            sx={{ flex: 1, p: { xs: 2, sm: 3, lg: 4 } }}
          >
            <Outlet />
          </Box>
        </Box>
      </Box>
    </ThemeProvider>
  );
}
