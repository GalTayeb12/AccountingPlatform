import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Alert,
  Stack,
  Divider,
} from "@mui/material";

export default function Login({ onLogin }) {
  const nav = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);

    try {
      // your backend likely expects: username + password
      const res = await api.post("/auth/login/", { username, password });

      // store tokens (adapt if your response keys differ)
      localStorage.setItem("access_token", res.data.access);
      localStorage.setItem("refresh_token", res.data.refresh);

      // fetch user
      const meRes = await api.get("/me/");
      onLogin?.(meRes.data);

      nav("/dashboard");
    } catch (e2) {
      setErr("Login failed. Check username/password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        px: 2,
        background:
          "radial-gradient(1200px 600px at 20% 10%, rgba(37,99,235,0.12), transparent 60%), radial-gradient(900px 500px at 80% 30%, rgba(16,185,129,0.10), transparent 55%)",
      }}
    >
      <Card
        variant="outlined"
        sx={{
          width: "100%",
          maxWidth: 460,
          borderRadius: 4,
          boxShadow: "0 14px 45px rgba(0,0,0,0.08)",
        }}
      >
        <CardContent sx={{ p: 4 }}>
          <Stack spacing={2.2}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 900, lineHeight: 1.1 }}>
                Accounting Platform
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.5 }}>
                Sign in to your workspace.
              </Typography>
            </Box>

            {err && <Alert severity="error">{err}</Alert>}

            <Box component="form" onSubmit={submit}>
              <Stack spacing={2}>
                <TextField
                  label="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  fullWidth
                />
                <TextField
                  label="Password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  fullWidth
                />

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={loading || !username || !password}
                  sx={{ py: 1.3, fontWeight: 900 }}
                >
                  {loading ? "Signing in..." : "Sign in"}
                </Button>
              </Stack>
            </Box>

            <Divider />

            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" sx={{ opacity: 0.75 }}>
                New here?
              </Typography>
              <Button component={Link} to="/register" variant="text" sx={{ fontWeight: 900 }}>
                Create account
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
