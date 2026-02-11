import React, { useEffect, useMemo, useState } from "react";
import api from "../api";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Chip,
  Stack,
  TextField,
  Button,
  Divider,
} from "@mui/material";

function StatusBadge({ status }) {
  if (status === "GREEN") return <Chip label="Green" color="success" size="small" />;
  if (status === "YELLOW") return <Chip label="Yellow" color="warning" size="small" />;
  return <Chip label="Red" color="error" size="small" />;
}

function KpiCard({ label, value, hint }) {
  return (
    <Card variant="outlined" sx={{ borderRadius: 3 }}>
      <CardContent>
        <Typography variant="body2" sx={{ opacity: 0.75 }}>
          {label}
        </Typography>
        <Typography variant="h5" sx={{ fontWeight: 900, mt: 0.5 }}>
          {value}
        </Typography>
        {hint && (
          <Typography variant="caption" sx={{ opacity: 0.7 }}>
            {hint}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

export default function AccountantDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");

  // Pending requests
  const [requests, setRequests] = useState([]);
  const [reqErr, setReqErr] = useState("");
  const [reqBusy, setReqBusy] = useState(false);
  const [reqMsg, setReqMsg] = useState("");

  const loadDashboard = async () => {
    setErr("");
    try {
      const res = await api.get("/accountant/dashboard/");
      setData(res.data);
    } catch {
      setErr("Failed to load accountant dashboard");
    }
  };

  const loadRequests = async () => {
    setReqErr("");
    try {
      const res = await api.get("/accountant/link-requests/");
      setRequests(res.data || []);
    } catch {
      setReqErr("Failed to load pending requests");
    }
  };

  const reloadAll = async () => {
    setLoading(true);
    setReqMsg("");
    try {
      await Promise.all([loadDashboard(), loadRequests()]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reloadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const approve = async (request_id) => {
    setReqBusy(true);
    setReqErr("");
    setReqMsg("");
    try {
      await api.post(`/accountant/link-requests/${request_id}/approve/`);
      setReqMsg("Approved ✅");
      await Promise.all([loadRequests(), loadDashboard()]);
    } catch {
      setReqErr("Approve failed");
    } finally {
      setReqBusy(false);
    }
  };

  const reject = async (request_id) => {
    setReqBusy(true);
    setReqErr("");
    setReqMsg("");
    try {
      await api.post(`/accountant/link-requests/${request_id}/reject/`);
      setReqMsg("Rejected");
      await loadRequests();
    } catch {
      setReqErr("Reject failed");
    } finally {
      setReqBusy(false);
    }
  };

  const clients = data?.clients || [];

  // KPI calculations
  const kpis = useMemo(() => {
    const totalClients = clients.length;
    const totalUnmatched = clients.reduce((sum, c) => sum + Number(c.unmatched_transactions || 0), 0);
    const totalMissingDocs = clients.reduce((sum, c) => sum + Number(c.missing_documents || 0), 0);
    const red = clients.filter((c) => c.status === "RED").length;
    const yellow = clients.filter((c) => c.status === "YELLOW").length;
    const green = clients.filter((c) => c.status === "GREEN").length;

    return { totalClients, totalUnmatched, totalMissingDocs, red, yellow, green };
  }, [clients]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const scoreStatus = (s) => (s === "RED" ? 2 : s === "YELLOW" ? 1 : 0);

    const list = clients
      .filter((c) => {
        if (!query) return true;
        return (c.business_name || "").toLowerCase().includes(query);
      })
      .slice()
      .sort((a, b) => {
        const ra = scoreStatus(a.status);
        const rb = scoreStatus(b.status);
        if (rb !== ra) return rb - ra;

        const ua = Number(a.unmatched_transactions || 0);
        const ub = Number(b.unmatched_transactions || 0);
        if (ub !== ua) return ub - ua;

        const ma = Number(a.missing_documents || 0);
        const mb = Number(b.missing_documents || 0);
        return mb - ma;
      });

    return list;
  }, [clients, q]);

  const nextActions = useMemo(() => {
    return filtered.slice(0, 5).map((c) => {
      const parts = [];
      const u = Number(c.unmatched_transactions || 0);
      const m = Number(c.missing_documents || 0);
      if (c.status === "RED") parts.push("High risk");
      if (u > 0) parts.push(`${u} unmatched`);
      if (m > 0) parts.push(`${m} missing docs`);
      return { ...c, summary: parts.join(" • ") || "OK" };
    });
  }, [filtered]);

  if (loading) return <Typography>Loading...</Typography>;

  if (err) {
    return (
      <Card variant="outlined">
        <CardContent>
          <Typography color="error" sx={{ fontWeight: 800 }}>
            {err}
          </Typography>
          <Button sx={{ mt: 2 }} variant="contained" onClick={reloadAll}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="flex-end" sx={{ mb: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900 }}>
            Accountant Dashboard
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.7 }}>
            Clients overview and next actions.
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

      {/* KPI Strip */}
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: { xs: "1fr", sm: "repeat(4, 1fr)" },
          mb: 2,
        }}
      >
        <KpiCard label="Clients" value={kpis.totalClients} />
        <KpiCard label="Total unmatched" value={kpis.totalUnmatched} hint="Across all clients" />
        <KpiCard label="Missing docs" value={kpis.totalMissingDocs} hint="Across all clients" />
        <KpiCard label="Risk" value={`${kpis.red}R / ${kpis.yellow}Y`} hint={`${kpis.green} Green`} />
      </Box>

      {/* Pending Requests */}
      <Card variant="outlined" sx={{ mb: 2, borderRadius: 3 }}>
        <CardContent>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 900 }}>
                Pending requests
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.7 }}>
                Businesses requesting to connect to you.
              </Typography>
            </Box>

            <Button variant="outlined" onClick={loadRequests} disabled={reqBusy}>
              Refresh
            </Button>
          </Stack>

          {reqErr && (
            <Typography color="error" sx={{ mb: 1 }}>
              {reqErr}
            </Typography>
          )}

          {reqMsg && (
            <Chip label={reqMsg} color="success" size="small" sx={{ mb: 1 }} />
          )}

          <Divider sx={{ mb: 2 }} />

          {requests.length === 0 ? (
            <Typography sx={{ opacity: 0.7 }}>No pending requests.</Typography>
          ) : (
            <Stack spacing={1}>
              {requests.map((r) => (
                <Box
                  key={r.request_id}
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
                    <Typography sx={{ fontWeight: 800 }}>{r.business_name}</Typography>
                    <Typography variant="caption" sx={{ opacity: 0.75 }}>
                      Request #{r.request_id}
                    </Typography>
                  </Box>

                  <Stack direction="row" spacing={1}>
                    <Button
                      variant="contained"
                      disabled={reqBusy}
                      onClick={() => approve(r.request_id)}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="outlined"
                      color="error"
                      disabled={reqBusy}
                      onClick={() => reject(r.request_id)}
                    >
                      Reject
                    </Button>
                  </Stack>
                </Box>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Next Actions */}
      <Card variant="outlined" sx={{ mb: 2, borderRadius: 3 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 900 }}>
            Next actions
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.7, mb: 1 }}>
            Focus on the top-risk clients first.
          </Typography>
          <Divider sx={{ mb: 2 }} />

          {nextActions.length === 0 ? (
            <Typography sx={{ opacity: 0.7 }}>No clients yet.</Typography>
          ) : (
            <Stack spacing={1}>
              {nextActions.map((c) => (
                <Box
                  key={c.business_id}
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
                    <Typography sx={{ fontWeight: 800 }}>{c.business_name}</Typography>
                    <Typography variant="caption" sx={{ opacity: 0.75 }}>
                      {c.summary}
                    </Typography>
                  </Box>
                  <StatusBadge status={c.status} />
                </Box>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Clients Table */}
      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 900, mb: 1 }}>
            Clients
          </Typography>

          {clients.length === 0 ? (
            <Typography sx={{ opacity: 0.7 }}>No clients linked yet.</Typography>
          ) : filtered.length === 0 ? (
            <Typography sx={{ opacity: 0.7 }}>No results for this search.</Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell><strong>Business</strong></TableCell>
                  <TableCell><strong>Status</strong></TableCell>
                  <TableCell><strong>Unmatched</strong></TableCell>
                  <TableCell><strong>Missing docs</strong></TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {filtered.map((c) => (
                  <TableRow key={c.business_id} hover>
                    <TableCell sx={{ fontWeight: 800 }}>{c.business_name}</TableCell>
                    <TableCell><StatusBadge status={c.status} /></TableCell>
                    <TableCell>{c.unmatched_transactions}</TableCell>
                    <TableCell>{c.missing_documents}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
