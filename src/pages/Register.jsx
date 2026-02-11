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
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";

export default function Register() {
  const nav = useNavigate();

  const [role, setRole] = useState("BUSINESS");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [firmName, setFirmName] = useState("");

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setOk("");
    setLoading(true);

    try {
      const payload =
        role === "BUSINESS"
          ? { username, password, role, business_name: businessName }
          : { username, password, role, firm_name: firmName };

      await api.post("/auth/register/", payload);

      setOk("Account created. You can sign in now.");
      setTimeout(() => nav("/login"), 700);
    } catch {
      setErr("Registration failed. Try a different username.");
    } finally {
      setLoading(false);
    }
  };

  const isValid =
    username &&
    password &&
    (role === "BUSINESS" ? businessName : firmName);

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
          maxWidth: 520,
          borderRadius: 4,
          boxShadow: "0 14px 45px rgba(0,0,0,0.08)",
        }}
      >
        <CardContent sx={{ p: 4 }}>
          <Stack spacing={2.2}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 900, lineHeight: 1.1 }}>
                Create account
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.5 }}>
                Choose your role and create your workspace.
              </Typography>
            </Box>

            <ToggleButtonGroup
              value={role}
              exclusive
              onChange={(_, v) => v && setRole(v)}
              fullWidth
            >
              <ToggleButton value="BUSINESS" sx={{ fontWeight: 900 }}>
                Business
              </ToggleButton>
              <ToggleButton value="ACCOUNTANT" sx={{ fontWeight: 900 }}>
                Accountant
              </ToggleButton>
            </ToggleButtonGroup>

            {err && <Alert severity="error">{err}</Alert>}
            {ok && <Alert severity="success">{ok}</Alert>}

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
                  autoComplete="new-password"
                  fullWidth
                />

                {role === "BUSINESS" ? (
                  <TextField
                    label="Business name"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    fullWidth
                  />
                ) : (
                  <TextField
                    label="Firm name"
                    value={firmName}
                    onChange={(e) => setFirmName(e.target.value)}
                    fullWidth
                  />
                )}

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={loading || !isValid}
                  sx={{ py: 1.3, fontWeight: 900 }}
                >
                  {loading ? "Creating..." : "Create account"}
                </Button>
              </Stack>
            </Box>

            <Divider />

            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" sx={{ opacity: 0.75 }}>
                Already have an account?
              </Typography>
              <Button component={Link} to="/login" variant="text" sx={{ fontWeight: 900 }}>
                Sign in
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
