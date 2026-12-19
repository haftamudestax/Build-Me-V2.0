import { useCallback, useState, type FormEvent, type ReactNode } from "react";
import {
  Box,
  Button,
  FormControl,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  TablePagination,
  TextField,
  Typography,
} from "@mui/material";

import { useApiData } from "../../hooks/useApiData/useApiData";
import { StatusChip } from "../feedback/StatusChip";
import {
  PageHeader,
  QueryError,
  SimpleTable,
  type Column,
} from "../analytics/AnalyticsParts";
import { formatLabel } from "../analytics/analyticsUtils";
import { RecordDetailsDialog } from "./RecordDetailsDialog";
import {
  formatValue,
  isEmpty,
  resolveColumns,
  type ColumnSpec,
  type ResolvedColumn,
} from "./recordFields";
import { fetchRecords } from "./recordsApi";

export interface RecordsPageConfig {
  title: string;
  description: string;
  /** For example /api/admin/bookings */
  endpoint: string;
  /** "booking" or "lead" */
  noun: string;
  /** Label of the second filter, such as "Service" or "Source". */
  typeLabel: string;
  searchLabel: string;
  /** Preferred columns. Only the ones the table has are shown. */
  columns: readonly ColumnSpec[];
  /** Fields tried in order for the details pop-up's heading. */
  titleFields: readonly string[];
  emptyMessage: string;
}

interface NumberedRecord {
  serial: number;
  record: Record<string, unknown>;
}

function renderCell(
  column: ResolvedColumn,
  record: Record<string, unknown>,
): ReactNode {
  const value = record[column.field];

  if (isEmpty(value)) return "—";

  if (column.kind === "status") return <StatusChip status={String(value)} />;

  if (column.kind === "badge") return formatLabel(String(value));

  if (column.kind === "date") {
    return (
      <Typography variant="body2" sx={{ whiteSpace: "nowrap" }}>
        {formatValue(value)}
      </Typography>
    );
  }

  return (
    <Typography
      variant="body2"
      sx={{
        maxWidth: 280,
        overflowWrap: "anywhere",
        display: "-webkit-box",
        WebkitLineClamp: 2,
        WebkitBoxOrient: "vertical",
        overflow: "hidden",
      }}
    >
      {formatValue(value)}
    </Typography>
  );
}

export function RecordsPage({ config }: { config: RecordsPageConfig }) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Record<string, unknown> | null>(
    null,
  );

  const { endpoint } = config;

  const load = useCallback(
    (signal: AbortSignal) =>
      fetchRecords(
        endpoint,
        {
          limit: rowsPerPage,
          offset: page * rowsPerPage,
          search,
          status,
          type,
        },
        signal,
      ),
    [endpoint, page, rowsPerPage, search, status, type],
  );

  const records = useApiData(load);
  const data = records.data;

  const available = data?.columns ?? [];
  const resolved = resolveColumns(config.columns, available);

  const rows: NumberedRecord[] = (data?.items ?? []).map((record, index) => ({
    serial: page * rowsPerPage + index + 1,
    record,
  }));

  const filtering = Boolean(status || type || search);

  function resetPage(): void {
    setPage(0);
  }

  function handleSearch(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const value = searchInput.trim();

    // The API needs at least two characters.
    setSearch(value.length >= 2 ? value : "");
    resetPage();
  }

  const columns: Column<NumberedRecord>[] = [
    {
      key: "serial",
      header: "#",
      align: "right",
      render: (row) => row.serial,
    },
    ...resolved.map(
      (column): Column<NumberedRecord> => ({
        key: column.id,
        header: column.header,
        render: (row) => renderCell(column, row.record),
      }),
    ),
    {
      key: "actions",
      header: "Actions",
      render: (row) => (
        <Button
          type="button"
          size="small"
          onClick={() => setSelected(row.record)}
          aria-label={`View ${config.noun} ${row.serial}`}
        >
          View
        </Button>
      ),
    },
  ];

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
            {config.title}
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
            {config.description}
          </Box>
        }
        actions={
          <Button
            type="button"
            variant="contained"
            onClick={records.reload}
            disabled={records.loading}
          >
            {records.loading ? "Loading…" : "Refresh"}
          </Button>
        }
      />

      {records.loading && (
        <LinearProgress aria-label={`Loading ${config.title}`} sx={{ mb: 2 }} />
      )}

      {records.error && (
        <QueryError message={records.error} onRetry={records.reload} />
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
        {data?.statusColumn && data.statuses.length > 0 && (
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel id="records-status-label">Status</InputLabel>
            <Select
              labelId="records-status-label"
              label="Status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                resetPage();
              }}
            >
              <MenuItem value="">All statuses</MenuItem>
              {data.statuses.map((value) => (
                <MenuItem key={value} value={value}>
                  {formatLabel(value)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}

        {data?.typeColumn && data.types.length > 0 && (
          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel id="records-type-label">{config.typeLabel}</InputLabel>
            <Select
              labelId="records-type-label"
              label={config.typeLabel}
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                resetPage();
              }}
            >
              <MenuItem value="">All</MenuItem>
              {data.types.map((value) => (
                <MenuItem key={value} value={value}>
                  {formatLabel(value)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}

        <Box
          component="form"
          onSubmit={handleSearch}
          role="search"
          sx={{ display: "flex", gap: 1 }}
        >
          <TextField
            size="small"
            label={config.searchLabel}
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            sx={{ minWidth: 260 }}
          />
          <Button type="submit" variant="outlined">
            Search
          </Button>
          {search && (
            <Button
              type="button"
              onClick={() => {
                setSearchInput("");
                setSearch("");
                resetPage();
              }}
            >
              Clear
            </Button>
          )}
        </Box>
      </Box>

      <SimpleTable
        label={`${config.title} list`}
        rows={rows}
        columns={columns}
        getKey={(row) => String(row.record.id ?? row.serial)}
        empty={
          filtering
            ? `No ${config.noun}s match these filters.`
            : config.emptyMessage
        }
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

      <RecordDetailsDialog
        record={selected}
        columns={available}
        titleFields={config.titleFields}
        noun={config.noun}
        onClose={() => setSelected(null)}
      />
    </Box>
  );
}
