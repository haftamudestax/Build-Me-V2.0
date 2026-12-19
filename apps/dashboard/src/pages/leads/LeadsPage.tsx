import { useCallback, useState, type FormEvent } from "react";
import {
  Alert,
  Box,
  Button,
  FormControl,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  TablePagination,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";

import { useApiData } from "../../hooks/useApiData/useApiData";
import { BRAND } from "../../theme/dashboardTheme";
import { StatusChip } from "../feedback/StatusChip";
import {
  PageHeader,
  QueryError,
  SimpleTable,
} from "../analytics/AnalyticsParts";
import {
  formatDateTime,
  formatLabel,
  formatNumber,
} from "../analytics/analyticsUtils";
import { LeadDetailsDialog } from "./LeadDetailsDialog";
import {
  aboutText,
  sourceLabel,
  sumTotals,
  type LeadSource,
} from "./leadLabels";
import { fetchLeads, type LeadItem } from "./leadsApi";
import { SourceChip } from "./SourceChip";

interface NumberedLead extends LeadItem {
  serial: number;
}

const PERIOD_OPTIONS = [7, 30, 90, 180, 365] as const;

export function LeadsPage() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [source, setSource] = useState<LeadSource | "">("");
  const [status, setStatus] = useState("");
  const [origin, setOrigin] = useState("");
  const [days, setDays] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<LeadItem | null>(null);

  const load = useCallback(
    (signal: AbortSignal) =>
      fetchLeads(
        {
          limit: rowsPerPage,
          offset: page * rowsPerPage,
          source,
          status,
          origin,
          search,
          days,
        },
        signal,
      ),
    [days, origin, page, rowsPerPage, search, source, status],
  );

  const leads = useApiData(load);
  const data = leads.data;

  const rows: NumberedLead[] = (data?.items ?? []).map((lead, index) => ({
    ...lead,
    serial: page * rowsPerPage + index + 1,
  }));

  const filtering = Boolean(source || status || origin || days || search);

  function resetPage(): void {
    setPage(0);
  }

  function clearFilters(): void {
    setSource("");
    setStatus("");
    setOrigin("");
    setDays("");
    setSearchInput("");
    setSearch("");
    resetPage();
  }

  function handleSearch(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const value = searchInput.trim();

    // The API needs at least two characters.
    setSearch(value.length >= 2 ? value : "");
    resetPage();
  }

  return (
    <Box component="main">
      <PageHeader
        title={
          <Box
            component="span"
            sx={{
              display: "inline-block",
              color: "var(--color-light-yellow)",
              backgroundColor: "rgba(255, 215, 0, 0.08)",
              border: "1px solid var(--color-dark-yellow)",
              borderRadius: "999px",
              fontStyle: "normal",
              fontSize: { xs: "1.25rem", sm: "1.65rem", md: "2rem" },
              fontWeight: 700,
              lineHeight: 1.25,
              letterSpacing: "-0.02em",
              px: 2.5,
              py: 1,
              mt: 0.75,
            }}
          >
            Leads
          </Box>
        }
        description={
          <Box
            component="span"
            sx={{
              color: "var(--color-dark-yellow)",
              fontStyle: "italic",
              fontSize: "1rem",
            }}
          >
            People who got in touch:{" "}
            <Box
              component="span"
              sx={{
                color: "var(--color-light-yellow)",
                fontWeight: 700,
              }}
            >
              Get Quick Wins registrations
            </Box>
            ,{" "}
            <Box
              component="span"
              sx={{ color: "var(--color-black)", fontWeight: 700 }}
            >
              referrals
            </Box>{" "}
            and{" "}
            <Box
              component="span"
              sx={{ color: "var(--color-slate-400)", fontWeight: 700 }}
            >
              Talk To Us messages
            </Box>
            .
          </Box>
        }
        actions={
          <Button
            type="button"
            variant="contained"
            onClick={leads.reload}
            disabled={leads.loading}
          >
            {leads.loading ? "Loading…" : "Refresh"}
          </Button>
        }
      />

      {leads.loading && (
        <LinearProgress aria-label="Loading leads" sx={{ mb: 2 }} />
      )}

      {leads.error && (
        <QueryError message={leads.error} onRetry={leads.reload} />
      )}

      {data && data.unavailable.length > 0 && (
        <Alert severity="info" sx={{ mb: 2 }}>
          No data for {data.unavailable.map(sourceLabel).join(", ")}: the table
          could not be found.
        </Alert>
      )}

      {data && (
        <ToggleButtonGroup
          exclusive
          value={source}
          onChange={(_event, value: LeadSource | "" | null) => {
            // Pressing the chosen button again would give null. Keep the choice.
            if (value !== null) {
              setSource(value);
              resetPage();
            }
          }}
          aria-label="Filter by source"
          size="small"
          sx={{
            mb: 2,
            flexWrap: "wrap",
            "& .MuiToggleButton-root": {
              textTransform: "none",
              fontWeight: 700,
              color: BRAND.black,
            },
            // Black with white text, so the chosen one is easy to see.
            "& .MuiToggleButton-root.Mui-selected, & .MuiToggleButton-root.Mui-selected:hover":
              { bgcolor: BRAND.black, color: BRAND.white },
          }}
        >
          <ToggleButton value="">
            All ({formatNumber(sumTotals(data.sources))})
          </ToggleButton>

          {data.sources.map((item) => (
            <ToggleButton key={item.source} value={item.source}>
              {sourceLabel(item.source)} ({formatNumber(item.total)})
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      )}

      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 2,
          mb: 2,
        }}
      >
        <FormControl size="small" sx={{ minWidth: 170 }}>
          <InputLabel id="leads-status-label">Status</InputLabel>
          <Select
            labelId="leads-status-label"
            label="Status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              resetPage();
            }}
          >
            <MenuItem value="">All statuses</MenuItem>
            {(data?.statuses ?? []).map((item) => (
              <MenuItem key={item.value} value={item.value}>
                {formatLabel(item.value)} ({formatNumber(item.total)})
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {(data?.origins.length ?? 0) > 0 && (
          <FormControl size="small" sx={{ minWidth: 210 }}>
            <InputLabel id="leads-origin-label">Quick Wins type</InputLabel>
            <Select
              labelId="leads-origin-label"
              label="Quick Wins type"
              value={origin}
              onChange={(event) => {
                setOrigin(event.target.value);
                resetPage();
              }}
            >
              <MenuItem value="">All types</MenuItem>
              {(data?.origins ?? []).map((item) => (
                <MenuItem key={item.value} value={item.value}>
                  {formatLabel(item.value)} ({formatNumber(item.total)})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}

        <FormControl size="small" sx={{ minWidth: 170 }}>
          <InputLabel id="leads-period-label">Period</InputLabel>
          <Select
            labelId="leads-period-label"
            label="Period"
            value={days}
            onChange={(event) => {
              setDays(event.target.value);
              resetPage();
            }}
          >
            <MenuItem value="">All time</MenuItem>
            {PERIOD_OPTIONS.map((value) => (
              <MenuItem key={value} value={String(value)}>
                Last {value} days
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Box
          component="form"
          onSubmit={handleSearch}
          role="search"
          sx={{ display: "flex", gap: 1 }}
        >
          <TextField
            size="small"
            label="Search name, email or message"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            sx={{ minWidth: 260 }}
          />
          <Button type="submit" variant="outlined">
            Search
          </Button>
        </Box>

        {filtering && (
          <Button type="button" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </Box>

      <SimpleTable
        label="Leads list"
        rows={rows}
        getKey={(row) => row.key}
        empty={
          filtering
            ? "No leads match these filters."
            : "No leads yet. They appear here when someone registers through Get Quick Wins, refers a friend or sends a Talk To Us message."
        }
        columns={[
          {
            key: "serial",
            header: "#",
            align: "right",
            render: (row) => row.serial,
          },
          {
            key: "source",
            header: "Source",
            render: (row) => (
              <SourceChip source={row.source} origin={row.origin} />
            ),
          },
          { key: "name", header: "Name", render: (row) => row.name ?? "—" },
          {
            key: "email",
            header: "Email",
            render: (row) => (
              <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
                {row.email ?? "—"}
              </Typography>
            ),
          },
          {
            key: "status",
            header: "Status",
            render: (row) =>
              row.status ? <StatusChip status={row.status} /> : "—",
          },
          {
            key: "about",
            header: "About",
            render: (row) => (
              <Typography
                variant="body2"
                sx={{
                  maxWidth: 320,
                  overflowWrap: "anywhere",
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {aboutText(row)}
              </Typography>
            ),
          },
          {
            key: "reference",
            header: "Reference",
            render: (row) => (
              <Typography variant="body2" sx={{ fontFamily: "monospace" }}>
                {row.reference ?? "—"}
              </Typography>
            ),
          },
          {
            key: "received",
            header: "Received",
            render: (row) => (
              <Typography variant="body2" sx={{ whiteSpace: "nowrap" }}>
                {row.createdAt ? formatDateTime(row.createdAt) : "—"}
              </Typography>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            render: (row) => (
              <Button
                type="button"
                size="small"
                onClick={() => setSelected(row)}
                aria-label={`View lead ${row.serial}`}
              >
                View
              </Button>
            ),
          },
        ]}
      />

      <TablePagination
        component="div"
        count={data?.total ?? 0}
        page={page}
        rowsPerPage={rowsPerPage}
        rowsPerPageOptions={[10, 25, 50, 100]}
        onPageChange={(_event, value) => setPage(value)}
        onRowsPerPageChange={(event) => {
          setRowsPerPage(Number(event.target.value));
          resetPage();
        }}
      />

      <LeadDetailsDialog lead={selected} onClose={() => setSelected(null)} />
    </Box>
  );
}
