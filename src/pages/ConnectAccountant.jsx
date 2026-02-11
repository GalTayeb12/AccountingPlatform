import React, { useEffect, useState } from "react";
import api from "../api";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  TextField,
  Chip,
} from "@mui/material";

export default function ConnectAccountant() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState("");

  const load = async () => {
    setLoading(true);
    setErr("");
    setMsg("");
    try {
      const res = await api.get("/business/accountants/");
      setItems(res.data || []);
    } catch {
      setErr("Failed to load accountants list");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const sendRequest = async (accountant_user_id) => {
    setBusyId(accountant_user_id);
    setErr("");
    setMsg("");
    try {
      const res = await api.post("/business/link-requests/", { accountant_user_id });
      setMsg(res.data?.message || "Request sent");
    } catch (e) {
      setErr("Failed to send request");
    } finally {
      setBusyId(null);
    }
  };

  const filtered = items.filter((a) => {
    const s = `${a.firm_name || ""} ${a.username || ""}`.toLowerCase();
    return !q.trim() ? true : s.includes(q.trim().toLowerCase());
  });

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-end" sx={{ mb: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900 }}>
            Connect an Accountant
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.7 }}>
            Choose an accountant and send a connection request. The accountant must approve it.
          </Typography>
        </Box>

        <TextField
          size="small"
          label="Search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          sx={{ minWidth: { xs: "100%", sm: 260 } }}
        />
      </Stack>

      {err && <Typography color="error" sx={{ mb: 2 }}>{err}</Typography>}
      {msg && <Chip color="success" label={msg} sx={{ mb: 2 }} />}

      <Card variant="outlined">
        <CardContent>
          {loading ? (
            <Typography>Loading...</Typography>
          ) : filtered.length === 0 ? (
            <Typography sx={{ opacity: 0.7 }}>
              No accountants found.
            </Typography>
          ) : (
            <Stack spacing={1}>
              {filtered.map((a) => (
                <Box
                  key={a.accountant_user_id}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    p: 1.2,
                    borderRadius: 2,
                    bgcolor: "background.default",
                  }}
                >
                  <Box>
                    <Typography sx={{ fontWeight: 800 }}>
                      {a.firm_name || "Firm"}
                    </Typography>
                    <Typography variant="caption" sx={{ opacity: 0.75 }}>
                      {a.username ? `@${a.username}` : ""}
                    </Typography>
                  </Box>

                  <Button
                    variant="contained"
                    disabled={busyId === a.accountant_user_id}
                    onClick={() => sendRequest(a.accountant_user_id)}
                  >
                    {busyId === a.accountant_user_id ? "Sending..." : "Send request"}
                  </Button>
                </Box>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
