import React from "react";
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
} from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import SyncAltIcon from "@mui/icons-material/SyncAlt";
import PeopleIcon from "@mui/icons-material/People";
import { useNavigate } from "react-router-dom";

const drawerWidth = 240;

export default function AppLayout({ me, onLogout, menuItems, children }) {
  const nav = useNavigate();

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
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

          {/* אם me לא נטען מסיבה כלשהי - עדיין נראה אזור משתמש */}
          <Typography variant="body2" sx={{ opacity: 0.8 }}>
            {me?.username || "—"} • {me?.role || "—"}
          </Typography>

          <Button onClick={onLogout} variant="contained" size="small">
            Logout
          </Button>
        </Toolbar>
      </AppBar>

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
            Navigation
          </Typography>
        </Box>
        <Divider />
        <List>
          {menuItems.map((item) => (
            <ListItemButton
              key={item.key}
              selected={item.selected}
              onClick={() => nav(item.to)}
              sx={{ mx: 1, my: 0.5, borderRadius: 2 }}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
        </List>
        <Box sx={{ flex: 1 }} />
        <Divider />
        <Box sx={{ p: 2 }}>
          <Typography variant="caption" sx={{ opacity: 0.7 }}>
            {me?.role === "BUSINESS" ? "Business Workspace" : "Accountant Workspace"}
          </Typography>
        </Box>
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
        <Toolbar />
        {children}
      </Box>
    </Box>
  );
}

export const Icons = {
  Dashboard: <DashboardIcon />,
  Receipts: <ReceiptLongIcon />,
  Matching: <SyncAltIcon />,
  Clients: <PeopleIcon />,
};
