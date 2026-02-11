import React, { useEffect, useState } from "react";
import api from "../api";
import { Box, Grid, Typography, Card, CardContent, Chip, Stack } from "@mui/material";

function statusChip(status) {
  if (status === "GREEN") return <Chip label="All good" color="success" size="small" />;
  if (status === "YELLOW") return <Chip label="Needs attention" color="warning" size="small" />;
  return <Chip label="Action required" color="error" size="small" />;
}

function StatCard({ title, value }) {
  return (
    <Card variant="outlined" sx={{ height: "100%", boxShadow: "0 1px 8px rgba(0,0,0,0.04)" }}>
      <CardContent>
        <Typography variant="body2" sx={{ opacity: 0.7 }}>
          {title}
        </Typography>
        <Typography variant="h4" sx={{ mt: 1, fontWeight: 900 }}>
          {value}
        </Typography>
      </CardContent>
    </Card>
  );
}

export default function BusinessHome({ me }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/business/dashboard/").then((res) => setData(res.data));
  }, []);

  if (!data) return <Typography>Loading...</Typography>;

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>
        {me.business_name}
      </Typography>

      <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1, mb: 2 }}>
        <Chip label={`Month: ${data.month}`} variant="outlined" size="small" />
        {statusChip(data.status)}
      </Stack>

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Missing documents" value={data.missing_documents} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Unmatched transactions" value={data.unmatched_transactions} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Flagged" value={data.flagged} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Status" value={data.status} />
        </Grid>
      </Grid>

        <Card sx={{ mt: 3 }} variant="outlined">
  <CardContent>
    <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
      Next actions
    </Typography>

    <Stack direction="row" spacing={2}>
      {data.missing_documents > 0 && (
        <Chip label="Upload missing receipts" color="primary" />
      )}

      {data.unmatched_transactions > 0 && (
        <Chip
          label="Review unmatched transactions"
          color="warning"
          clickable
        />
      )}
    </Stack>
  </CardContent>
</Card>

    </Box>
  );
}
