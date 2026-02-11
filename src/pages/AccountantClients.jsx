import React, { useEffect, useMemo, useState } from "react";
import api from "../api";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  TextField,
  Chip,
} from "@mui/material";
import { useNavigate } from "react-router-dom";

function StatusDot({ status }) {
  const color =
    status === "RED" ? "#d32f2f" : status === "YELLOW" ? "#ed6c02" : "#2e7d32";
  return (
    <Box
      sx={{
        width: 10,
        height: 10,
        borderRadius: "50%",
        bgcolor: color,
        boxShadow: `0 0 0 3px rgba(0,0,0,0.04)`,
      }}
    />
  );
}

function statusLabel(status) {
  if (status === "RED") return "Needs attention";
  if (status === "YELLOW") return "In progress";
  return "All good";
}

export default function AccountantClients() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");

  const nav = useNavigate();

  useEffect(() => {
    (async () => {
      setLoading(true);
      setErr("");
      try {
        const res = await api.get("/accountant/dashboard/");
        setData(res.data);
      } catch {
        setErr("Failed to load clients");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const clients = data?.clients || [];

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const score = (s) => (s === "RED" ? 2 : s === "YELLOW" ? 1 : 0);

    return clients
      .filter((c) => (!query ? true : (c.business_name || "").toLowerCase().includes(query)))
      .slice()
      .sort((a, b) => {
        const ra = score(a.status);
        const rb = score(b.status);
        if (rb !== ra) return rb - ra;

        const ua = Number(a.unmatched_transactions || 0);
        const ub = Number(b.unmatched_transactions || 0);
        if (ub !== ua) return ub - ua;

        const ma = Number(a.missing_documents || 0);
        const mb = Number(b.missing_documents || 0);
        return mb - ma;
      });
  }, [clients, q]);

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-end" sx={{ mb: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900 }}>
            Clients
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.7 }}>
            Pick a client to review matching and outstanding work.
          </Typography>
        </Box>

        <TextField
          size="small"
          label="Search business"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          sx={{ minWidth: { xs: "100%", sm: 260 } }}
        />
      </Stack>

      {err && <Typography color="error" sx={{ mb: 2 }}>{err}</Typography>}

      {loading ? (
        <Typography>Loading...</Typography>
      ) : filtered.length === 0 ? (
        <Typography sx={{ opacity: 0.7 }}>
          No clients yet.
        </Typography>
      ) : (
        <Box
          sx={{
            display: "grid",
            gap: 2,
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              md: "repeat(3, 1fr)",
            },
          }}
        >
          {filtered.map((c) => {
            const u = Number(c.unmatched_transactions || 0);
            const m = Number(c.missing_documents || 0);

            return (
              <Card
                key={c.business_id}
                variant="outlined"
                sx={{
                  borderRadius: 3,
                  cursor: "pointer",
                  transition: "0.15s",
                  "&:hover": { transform: "translateY(-2px)" },
                }}
                onClick={() =>
                  nav(`/dashboard/review?business_id=${c.business_id}&name=${encodeURIComponent(c.business_name || "")}`)
                }
              >
                <CardContent>
                  <Stack direction="row" alignItems="center" justifyContent="space-between">
                    <Stack direction="row" spacing={1} alignItems="center">
                      <StatusDot status={c.status} />
                      <Typography variant="caption" sx={{ opacity: 0.75, fontWeight: 700 }}>
                        {statusLabel(c.status)}
                      </Typography>
                    </Stack>

                    <Chip
                      size="small"
                      label={c.status}
                      color={c.status === "RED" ? "error" : c.status === "YELLOW" ? "warning" : "success"}
                    />
                  </Stack>

                  <Typography variant="h6" sx={{ fontWeight: 900, mt: 1 }}>
                    {c.business_name}
                  </Typography>

                  <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: "wrap" }}>
                    <Chip size="small" label={`${c.flagged || 0} flagged`} variant="outlined" />
                    <Chip size="small" label={`${c.flagged || 0} flagged`} variant="outlined" />
                  </Stack>

                  <Typography variant="body2" sx={{ mt: 1.2, opacity: 0.75 }}>
                    Click to open the work panel for this client.
                  </Typography>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
