import React, { useEffect, useMemo, useState } from "react";
import api from "../api";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Stack,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Tooltip,
  Tabs,
  Tab,
  TextField,
  Checkbox,
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import { useLocation, useNavigate } from "react-router-dom";


function MatchStatusChip({ status }) {
  const s = status || "UNMATCHED";
  if (s === "MATCHED") return <Chip label="Matched" color="success" size="small" />;
  if (s === "FLAGGED") return <Chip label="Flagged" color="warning" size="small" />;
  return <Chip label="Unmatched" color="error" size="small" />;
}

export default function Matching({ me }) {
  // ---------------- BUSINESS state ----------------
  const [txns, setTxns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [uploading, setUploading] = useState(false);

  const [tab, setTab] = useState("ALL"); // ALL | UNMATCHED | FLAGGED | MATCHED
  const [q, setQ] = useState("");

  const [selected, setSelected] = useState([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  const [anchorEl, setAnchorEl] = useState(null);
  const [activeTxn, setActiveTxn] = useState(null);

  // ---------------- ACCOUNTANT state ----------------
  const [accTxns, setAccTxns] = useState([]);
  const [accLoading, setAccLoading] = useState(false);
  const [accErr, setAccErr] = useState("");
  const [accStatusFilter, setAccStatusFilter] = useState("ALL");
  const [accQ, setAccQ] = useState("");

  const [accAnchorEl, setAccAnchorEl] = useState(null);
  const [accActiveTxn, setAccActiveTxn] = useState(null);

  const location = useLocation();
  const nav = useNavigate();
  const params = new URLSearchParams(location.search);
  const businessId = params.get("business_id");
  const businessName = params.get("name");


  const normStatus = (t) => (t.match_status ? t.match_status : "UNMATCHED");

  // ---------------- BUSINESS loaders ----------------
  const loadBusiness = async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await api.get("/business/transactions/");
      setTxns(res.data);
    } catch {
      setErr("Failed to load transactions");
    } finally {
      setLoading(false);
    }
  };

  // ---------------- ACCOUNTANT loaders ----------------
  const loadAccountant = async () => {
    setAccLoading(true);
    setAccErr("");
    try {
const res = await api.get("/accountant/transactions/", {
  params: {
    status: accStatusFilter,
    q: accQ,
    business_id: businessId || undefined,
  },
});

      setAccTxns(res.data);
    } catch {
      setAccErr("Failed to load accountant transactions");
    } finally {
      setAccLoading(false);
    }
  };

  // ---------------- Effects (חובה להיות לפני כל return!) ----------------
  useEffect(() => {
    if (!me) return;
    if (me.role === "BUSINESS") {
      loadBusiness();
    }
  }, [me?.role]); // רק כש-role משתנה/נכנס

  useEffect(() => {
    if (!me) return;
    if (me.role === "ACCOUNTANT") {
      loadAccountant();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.role, accStatusFilter, accQ]);

  // ---------------- BUSINESS derived ----------------
  const filteredTxns = useMemo(() => {
    return txns.filter((t) => {
      const s = normStatus(t);
      const statusOk = tab === "ALL" ? true : s === tab;
      const qOk = !q ? true : (t.description || "").toLowerCase().includes(q.toLowerCase());
      return statusOk && qOk;
    });
  }, [txns, tab, q]);

  const counts = useMemo(() => {
    return {
      ALL: txns.length,
      UNMATCHED: txns.filter((t) => normStatus(t) === "UNMATCHED").length,
      FLAGGED: txns.filter((t) => normStatus(t) === "FLAGGED").length,
      MATCHED: txns.filter((t) => normStatus(t) === "MATCHED").length,
    };
  }, [txns]);

  // ---------------- ACCOUNTANT derived ----------------
  const accCounts = useMemo(() => {
    const norm = (t) => (t.match_status ? t.match_status : "UNMATCHED");
    return {
      ALL: accTxns.length,
      UNMATCHED: accTxns.filter((t) => norm(t) === "UNMATCHED").length,
      FLAGGED: accTxns.filter((t) => norm(t) === "FLAGGED").length,
      MATCHED: accTxns.filter((t) => norm(t) === "MATCHED").length,
    };
  }, [accTxns]);

  // ---------------- BUSINESS upload ----------------
  const onPickFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setErr("");

    try {
      const form = new FormData();
      form.append("file", file);

      await api.post("/business/upload-bank-csv/", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      await loadBusiness();
    } catch {
      setErr("Upload failed. CSV must have columns: date,description,amount");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  // ---------------- BUSINESS menu actions ----------------
  const openMenu = (e, txn) => {
    setAnchorEl(e.currentTarget);
    setActiveTxn(txn);
  };

  const closeMenu = () => {
    setAnchorEl(null);
    setActiveTxn(null);
  };

  const setStatus = async (txnId, status) => {
    setErr("");
    try {
      await api.post(`/business/transactions/${txnId}/set-status/`, {
        match_status: status,
      });

      setTxns((prev) =>
        prev.map((t) => (t.id === txnId ? { ...t, match_status: status } : t))
      );

      await loadBusiness();
    } catch {
      setErr("Failed to update status");
    } finally {
      closeMenu();
    }
  };

  // ---------------- ACCOUNTANT menu actions ----------------
  const openAccMenu = (e, txn) => {
    setAccAnchorEl(e.currentTarget);
    setAccActiveTxn(txn);
  };

  const closeAccMenu = () => {
    setAccAnchorEl(null);
    setAccActiveTxn(null);
  };

  const accountantSetStatus = async (txnId, status) => {
    setAccErr("");
    try {
      await api.post(`/accountant/transactions/${txnId}/set-status/`, {
        match_status: status,
      });

      setAccTxns((prev) =>
        prev.map((t) => (t.id === txnId ? { ...t, match_status: status } : t))
      );
    } catch {
      setAccErr("Failed to update status");
    } finally {
      closeAccMenu();
    }
  };

  // ---------------- BUSINESS bulk select ----------------
  const toggleOne = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    const ids = filteredTxns.map((t) => t.id);
    setSelected((prev) => (prev.length === ids.length ? [] : ids));
  };

  const allChecked = selected.length > 0 && selected.length === filteredTxns.length;
  const indeterminate = selected.length > 0 && selected.length < filteredTxns.length;

  const bulkSetStatus = async (status) => {
    if (selected.length === 0) return;

    setBulkBusy(true);
    setErr("");

    try {
      const results = await Promise.allSettled(
        selected.map((id) =>
          api.post(`/business/transactions/${id}/set-status/`, {
            match_status: status,
          })
        )
      );

      setTxns((prev) =>
        prev.map((t) => (selected.includes(t.id) ? { ...t, match_status: status } : t))
      );

      const ok = results.filter((r) => r.status === "fulfilled").length;
      const bad = results.length - ok;

      setSelected([]);
      await loadBusiness();

      if (bad > 0) {
        setErr(`Updated ${ok} items, failed ${bad}. Check backend logs / Network tab.`);
      }
    } catch {
      setErr("Bulk update failed (unexpected error)");
    } finally {
      setBulkBusy(false);
    }
  };

  // ---------------- Render guards ----------------
  if (!me) return null;

  // =========================================================
  // ACCOUNTANT UI
  // =========================================================
  if (me.role === "ACCOUNTANT") {
    return (
      <Box>
        {/* Header */}
<Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
  <Box>
    <Typography variant="h4" sx={{ fontWeight: 900 }}>
      Matching Review
      {businessName ? ` • ${decodeURIComponent(businessName)}` : ""}
    </Typography>
    <Typography variant="body2" sx={{ opacity: 0.7 }}>
      {businessId
        ? "Review transactions for the selected client."
        : "Review unmatched / flagged transactions across all clients."}
    </Typography>
  </Box>

  {businessId && (
    <Button variant="outlined" onClick={() => nav("/dashboard/clients")}>
      Back to clients
    </Button>
  )}
</Stack>


        {accErr && (
          <Typography color="error" sx={{ mb: 2 }}>
            {accErr}
          </Typography>
        )}

        {/* Filters + counts */}
        <Card variant="outlined" sx={{ mb: 2 }}>
          <CardContent>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              alignItems={{ sm: "center" }}
            >
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                <Chip label={`Total: ${accCounts.ALL}`} variant="outlined" />
                <Chip label={`Unmatched: ${accCounts.UNMATCHED}`} color="error" />
                <Chip label={`Flagged: ${accCounts.FLAGGED}`} color="warning" />
                <Chip label={`Matched: ${accCounts.MATCHED}`} color="success" />
              </Stack>

              <Box sx={{ flex: 1 }} />

              <TextField
                size="small"
                label="Search description"
                value={accQ}
                onChange={(e) => setAccQ(e.target.value)}
                sx={{ minWidth: { xs: "100%", sm: 260 } }}
              />

              <TextField
                size="small"
                select
                label="Status"
                value={accStatusFilter}
                onChange={(e) => setAccStatusFilter(e.target.value)}
                SelectProps={{ native: true }}
                sx={{ minWidth: { xs: "100%", sm: 180 } }}
              >
                <option value="ALL">All</option>
                <option value="UNMATCHED">Unmatched</option>
                <option value="FLAGGED">Flagged</option>
                <option value="MATCHED">Matched</option>
              </TextField>
            </Stack>
          </CardContent>
        </Card>

        {/* Table */}
        <Card variant="outlined">
          <CardContent>
<Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
  {businessId ? "Transactions (Selected Client)" : "Transactions (All Clients)"}
</Typography>


            {accLoading ? (
              <Typography>Loading...</Typography>
            ) : accTxns.length === 0 ? (
              <Typography sx={{ opacity: 0.7 }}>
                No transactions found for current filter/search.
              </Typography>
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Business</strong></TableCell>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell><strong>Description</strong></TableCell>
                    <TableCell align="right"><strong>Amount</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell align="right"><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {accTxns.map((t) => (
                    <TableRow key={t.id} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{t.business_name}</TableCell>
                      <TableCell>{t.date}</TableCell>
                      <TableCell>{t.description}</TableCell>
                      <TableCell align="right">{Number(t.amount).toFixed(2)}</TableCell>
                      <TableCell>
                        <MatchStatusChip status={t.match_status} />
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title="Actions">
                          <IconButton size="small" onClick={(e) => openAccMenu(e, t)}>
                            <MoreVertIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {/* Accountant menu */}
            <Menu anchorEl={accAnchorEl} open={Boolean(accAnchorEl)} onClose={closeAccMenu}>
              <MenuItem onClick={() => accActiveTxn && accountantSetStatus(accActiveTxn.id, "UNMATCHED")}>
                Set Unmatched
              </MenuItem>
              <MenuItem onClick={() => accActiveTxn && accountantSetStatus(accActiveTxn.id, "MATCHED")}>
                Mark Matched
              </MenuItem>
              <MenuItem onClick={() => accActiveTxn && accountantSetStatus(accActiveTxn.id, "FLAGGED")}>
                Flag
              </MenuItem>
            </Menu>
          </CardContent>
        </Card>
      </Box>
    );
  }

  // =========================================================
  // BUSINESS UI (הקוד שלך, כמעט בלי שינוי)
  // =========================================================
  return (
    <Box>
      {/* Header */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900 }}>
            Matching
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.7 }}>
            Upload bank/credit CSV and review transactions.
          </Typography>
        </Box>

        <Button variant="contained" component="label" disabled={uploading}>
          {uploading ? "Uploading..." : "Upload bank CSV"}
          <input hidden type="file" accept=".csv,text/csv" onChange={onPickFile} />
        </Button>
      </Stack>

      {err && (
        <Typography color="error" sx={{ mb: 2 }}>
          {err}
        </Typography>
      )}

      {/* Summary + Search + Tabs */}
      <Card variant="outlined" sx={{ mb: 2 }}>
        <CardContent>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Chip label={`Total: ${counts.ALL}`} variant="outlined" />
              <Chip label={`Unmatched: ${counts.UNMATCHED}`} color="error" />
              <Chip label={`Flagged: ${counts.FLAGGED}`} color="warning" />
              <Chip label={`Matched: ${counts.MATCHED}`} color="success" />
            </Stack>

            <Box sx={{ flex: 1 }} />

            <TextField
              size="small"
              label="Search description"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              sx={{ minWidth: { xs: "100%", sm: 260 } }}
            />
          </Stack>

          <Tabs
            value={tab}
            onChange={(_, v) => {
              setTab(v);
              setSelected([]);
            }}
            sx={{ mt: 2 }}
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab value="ALL" label={`All (${counts.ALL})`} />
            <Tab value="UNMATCHED" label={`Unmatched (${counts.UNMATCHED})`} />
            <Tab value="FLAGGED" label={`Flagged (${counts.FLAGGED})`} />
            <Tab value="MATCHED" label={`Matched (${counts.MATCHED})`} />
          </Tabs>
        </CardContent>
      </Card>

      {/* Bulk bar */}
      {selected.length > 0 && (
        <Card sx={{ mb: 2, borderLeft: "4px solid #1976d2" }}>
          <CardContent>
            <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
              <Typography sx={{ fontWeight: 600 }}>{selected.length} selected</Typography>

              <Button
                variant="contained"
                color="success"
                disabled={bulkBusy}
                onClick={() => bulkSetStatus("MATCHED")}
              >
                {bulkBusy ? "Working..." : "Mark as matched"}
              </Button>

              <Button
                variant="outlined"
                color="warning"
                disabled={bulkBusy}
                onClick={() => bulkSetStatus("FLAGGED")}
              >
                {bulkBusy ? "Working..." : "Flag"}
              </Button>

              <Button variant="text" disabled={bulkBusy} onClick={() => setSelected([])}>
                Clear
              </Button>
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* Transactions table */}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
            Transactions
          </Typography>

          {loading ? (
            <Typography>Loading...</Typography>
          ) : txns.length === 0 ? (
            <Typography sx={{ opacity: 0.7 }}>No transactions yet. Upload a CSV.</Typography>
          ) : filteredTxns.length === 0 ? (
            <Typography sx={{ opacity: 0.7 }}>No results for current filter/search.</Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell padding="checkbox">
                    <Checkbox checked={allChecked} indeterminate={indeterminate} onChange={toggleAll} />
                  </TableCell>
                  <TableCell><strong>Date</strong></TableCell>
                  <TableCell><strong>Description</strong></TableCell>
                  <TableCell align="right"><strong>Amount</strong></TableCell>
                  <TableCell><strong>Status</strong></TableCell>
                  <TableCell align="right"><strong>Actions</strong></TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {filteredTxns.map((t) => (
                  <TableRow key={t.id} hover>
                    <TableCell padding="checkbox">
                      <Checkbox checked={selected.includes(t.id)} onChange={() => toggleOne(t.id)} />
                    </TableCell>

                    <TableCell>{t.date}</TableCell>
                    <TableCell>{t.description}</TableCell>
                    <TableCell align="right">{Number(t.amount).toFixed(2)}</TableCell>

                    <TableCell>
                      <MatchStatusChip status={normStatus(t)} />
                    </TableCell>

                    <TableCell align="right">
                      <Tooltip title="Actions">
                        <IconButton size="small" onClick={(e) => openMenu(e, t)}>
                          <MoreVertIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* Business Menu */}
          <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={closeMenu}>
            <MenuItem onClick={() => activeTxn && setStatus(activeTxn.id, "UNMATCHED")}>
              Set Unmatched
            </MenuItem>
            <MenuItem onClick={() => activeTxn && setStatus(activeTxn.id, "MATCHED")}>
              Mark Matched
            </MenuItem>
            <MenuItem onClick={() => activeTxn && setStatus(activeTxn.id, "FLAGGED")}>
              Flag
            </MenuItem>
          </Menu>
        </CardContent>
      </Card>
    </Box>
  );
}
