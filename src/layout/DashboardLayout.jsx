import React, { useMemo } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Button,
  Chip,
  Stack,
} from "@mui/material";

import DashboardIcon from "@mui/icons-material/Dashboard";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import SyncAltIcon from "@mui/icons-material/SyncAlt";
import PeopleIcon from "@mui/icons-material/People";
import BarChartIcon from "@mui/icons-material/BarChart";

const drawerWidth = 240;

function RoleChip({ role }) {
  if (role === "ACCOUNTANT") return <Chip label="Accountant" color="primary" size="small" />;
  return <Chip label="Business" color="primary" size="small" />;
}

export default function DashboardLayout({ me, onLogout }) {
  const nav = useNavigate();
  const location = useLocation();

  const menuItems = useMemo(() => {
    if (me?.role === "ACCOUNTANT") {
      return [
        { key: "dash", label: "Dashboard", to: "/dashboard", icon: <DashboardIcon /> },
        { key: "clients", label: "Clients", to: "/dashboard/clients", icon: <PeopleIcon /> },
        { key: "review", label: "Matching review", to: "/dashboard/matching", icon: <SyncAltIcon /> },
        { key: "reports", label: "Reports (soon)", to: "/dashboard/reports", icon: <BarChartIcon />, disabled: true },
      ];
    }

    return [
      { key: "dash", label: "Dashboard", to: "/dashboard", icon: <DashboardIcon /> },
      { key: "receipts", label: "Receipts", to: "/dashboard/receipts", icon: <ReceiptLongIcon />, disabled: true },
      { key: "matching", label: "Matching", to: "/dashboard/matching", icon: <SyncAltIcon /> },
      { key: "reports", label: "Reports (soon)", to: "/dashboard/reports", icon: <BarChartIcon />, disabled: true },
      { key: "connect", label: "Connect accountant", to: "/dashboard/connect-accountant", icon: <PeopleIcon /> },

    ];
  }, [me?.role]);

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      {/* Topbar */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          bgcolor: "background.paper",
          color: "text.primary",
          borderBottom: "1px solid",
          borderColor: "divider",
          zIndex: (theme) => theme.zIndex.drawer + 1,
        }}
      >
        <Toolbar sx={{ display: "flex", gap: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 900 }}>
            Accounting Platform
          </Typography>

          <Box sx={{ flex: 1 }} />

          <Stack direction="row" spacing={1} alignItems="center">
            <RoleChip role={me?.role} />
            <Typography variant="body2" sx={{ opacity: 0.85 }}>
              {me?.username || "—"}
            </Typography>
            <Button onClick={onLogout} variant="contained" size="small">
              Logout
            </Button>
          </Stack>
        </Toolbar>
      </AppBar>

      {/* Sidebar */}
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: {
            width: drawerWidth,
            boxSizing: "border-box",
            borderRightColor: "divider",
          },
        }}
      >
        <Toolbar />
        <Box sx={{ px: 2, py: 2 }}>
          <Typography variant="caption" sx={{ opacity: 0.7 }}>
            Workspace
          </Typography>
          <Typography sx={{ fontWeight: 900, mt: 0.5 }}>
            {me?.role === "BUSINESS" ? me?.business_name : me?.firm_name}
          </Typography>
        </Box>

        <Divider />

        <List sx={{ pt: 1 }}>
          {menuItems.map((item) => {
            const selected =
              item.to === "/dashboard"
                ? location.pathname === "/dashboard"
                : location.pathname.startsWith(item.to);

            return (
              <ListItemButton
                key={item.key}
                selected={selected}
                disabled={item.disabled}
                onClick={() => nav(item.to)}
                sx={{ mx: 1, my: 0.5, borderRadius: 2 }}
              >
                <ListItemIcon>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            );
          })}
        </List>

        <Box sx={{ flex: 1 }} />
        <Divider />
        <Box sx={{ p: 2 }}>
          <Typography variant="caption" sx={{ opacity: 0.7 }}>
            v0.1 • MVP
          </Typography>
        </Box>
      </Drawer>

      {/* Content */}
      <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}
