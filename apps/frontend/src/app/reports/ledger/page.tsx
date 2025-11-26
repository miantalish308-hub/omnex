'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, TextField, Grid, Card, CardContent, Chip, 
  CircularProgress, IconButton, InputAdornment, TablePagination, Tooltip, 
  FormControl, InputLabel, Select, MenuItem
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { 
  Search as SearchIcon,
  GetApp as ExportIcon,
  Clear as ClearIcon,
  CalendarToday as CalendarIcon
} from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import axios from '@/lib/axios';

export default function LedgerReportPage() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterEntity, setFilterEntity] = useState('');
  const [filterType, setFilterType] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['ledger-report', page, rowsPerPage, searchQuery, dateFrom, dateTo, filterEntity, filterType],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        startDate: dateFrom,
        endDate: dateTo,
        entityId: filterEntity,
        entryType: filterType,
      });
      const response = await axios.get(`/ledger?${params}`);
      return response.data.data || { ledgerEntries: [], total: 0, stats: {} };
    },
  });

  const { data: reportData } = useQuery({
    queryKey: ['ledger-report-data', dateFrom, dateTo, filterEntity],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (dateFrom) params.append('startDate', dateFrom);
      if (dateTo) params.append('endDate', dateTo);
      if (filterEntity) params.append('entityId', filterEntity);
      const response = await axios.get(`/reports/ledger?${params}`);
      return response.data.data || { entries: [], summary: {} };
    },
  });

  const { data: entities } = useQuery({
    queryKey: ['entities'],
    queryFn: async () => {
      const response = await axios.get('/entities');
      return response.data.data.entities || [];
    },
  });

  const ledgerEntries = data?.ledgerEntries || [];
  const total = data?.total || 0;
  const summary = reportData?.summary || {};
  const entries = reportData?.entries || ledgerEntries;

  const handleExport = () => {
    const csvContent = [
      ['Date', 'Entity', 'Type', 'Description', 'Amount', 'Payment Mode', 'Balance'],
      ...entries.map((entry: any) => [
        new Date(entry.date).toLocaleDateString(),
        entry.entity?.name || '',
        entry.entryType || '',
        entry.description || '',
        entry.amount || 0,
        entry.paymentMode || '',
        entry.balance || 0
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledger-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setFilterEntity('');
    setFilterType('');
    setPage(0);
  };

  const totalDebit = entries
    .filter((e: any) => e.entryType === 'PAYMENT' || e.entryType === 'EXPENSE')
    .reduce((sum: number, e: any) => sum + parseFloat(e.amount?.toString() || '0'), 0);
  const totalCredit = entries
    .filter((e: any) => e.entryType === 'RECEIPT' || e.entryType === 'INCOME')
    .reduce((sum: number, e: any) => sum + parseFloat(e.amount?.toString() || '0'), 0);
  const netBalance = totalCredit - totalDebit;

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Ledger Report
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Financial statements and account reports
            </Typography>
          </Box>
          <Button
            variant="outlined"
            startIcon={<ExportIcon />}
            onClick={handleExport}
            disabled={entries.length === 0}
          >
            Export CSV
          </Button>
        </Box>

        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Entries</Typography>
                <Typography variant="h4" color="primary">{summary.totalEntries || entries.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Credit</Typography>
                <Typography variant="h4" color="success.main">Rs {totalCredit.toFixed(2)}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Debit</Typography>
                <Typography variant="h4" color="error.main">Rs {totalDebit.toFixed(2)}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Net Balance</Typography>
                <Typography variant="h4" color={netBalance >= 0 ? 'success.main' : 'error.main'}>
                  Rs {netBalance.toFixed(2)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon />
                      </InputAdornment>
                    ),
                    endAdornment: searchQuery && (
                      <InputAdornment position="end">
                        <IconButton size="small" onClick={() => setSearchQuery('')}>
                          <ClearIcon fontSize="small" />
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="From Date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <CalendarIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="To Date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <CalendarIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Entity</InputLabel>
                  <Select
                    value={filterEntity}
                    label="Entity"
                    onChange={(e) => setFilterEntity(e.target.value)}
                  >
                    <MenuItem value="">All Entities</MenuItem>
                    {entities?.map((e: any) => (
                      <MenuItem key={e.id} value={e.id}>{e.name}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Type</InputLabel>
                  <Select
                    value={filterType}
                    label="Type"
                    onChange={(e) => setFilterType(e.target.value)}
                  >
                    <MenuItem value="">All Types</MenuItem>
                    <MenuItem value="PAYMENT">Payment</MenuItem>
                    <MenuItem value="RECEIPT">Receipt</MenuItem>
                    <MenuItem value="JOURNAL">Journal</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={1}>
                <Tooltip title="Clear all filters">
                  <IconButton onClick={handleClearFilters} color="error">
                    <ClearIcon />
                  </IconButton>
                </Tooltip>
              </Grid>
            </Grid>

            {(searchQuery || dateFrom || dateTo || filterEntity || filterType) && (
              <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>
                  Active Filters:
                </Typography>
                {searchQuery && (
                  <Chip label={`Search: ${searchQuery}`} size="small" onDelete={() => setSearchQuery('')} />
                )}
                {dateFrom && (
                  <Chip label={`From: ${dateFrom}`} size="small" onDelete={() => setDateFrom('')} />
                )}
                {dateTo && (
                  <Chip label={`To: ${dateTo}`} size="small" onDelete={() => setDateTo('')} />
                )}
                {filterEntity && (
                  <Chip 
                    label={`Entity: ${entities?.find((e: any) => e.id === filterEntity)?.name || filterEntity}`} 
                    size="small" 
                    onDelete={() => setFilterEntity('')} 
                  />
                )}
                {filterType && (
                  <Chip label={`Type: ${filterType}`} size="small" onDelete={() => setFilterType('')} />
                )}
              </Box>
            )}
          </CardContent>
        </Card>

        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : entries.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell><strong>Entity</strong></TableCell>
                    <TableCell><strong>Type</strong></TableCell>
                    <TableCell><strong>Description</strong></TableCell>
                    <TableCell align="right"><strong>Amount</strong></TableCell>
                    <TableCell><strong>Payment Mode</strong></TableCell>
                    <TableCell align="right"><strong>Balance</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {entries.map((entry: any) => (
                    <TableRow key={entry.id} hover>
                      <TableCell>{new Date(entry.date).toLocaleDateString()}</TableCell>
                      <TableCell>{entry.entity?.name || '-'}</TableCell>
                      <TableCell>
                        <Chip 
                          label={entry.entryType || 'JOURNAL'} 
                          size="small" 
                          color={
                            entry.entryType === 'RECEIPT' ? 'success' :
                            entry.entryType === 'PAYMENT' ? 'error' :
                            'default'
                          }
                        />
                      </TableCell>
                      <TableCell>{entry.description || '-'}</TableCell>
                      <TableCell align="right">
                        <Typography 
                          fontWeight="bold" 
                          color={entry.entryType === 'RECEIPT' ? 'success.main' : 'error.main'}
                        >
                          {entry.entryType === 'PAYMENT' ? '-' : '+'}Rs {parseFloat(entry.amount?.toString() || '0').toFixed(2)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip label={entry.paymentMode || '-'} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell align="right">
                        <Typography fontWeight="bold">
                          Rs {parseFloat(entry.balance?.toString() || '0').toFixed(2)}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              component="div"
              count={total || entries.length}
              page={page}
              onPageChange={(_, newPage) => setPage(newPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[10, 25, 50, 100]}
            />
          </Paper>
        ) : (
          <Card>
            <CardContent>
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <Typography variant="h6" gutterBottom color="text.secondary">
                  No ledger entries found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery || dateFrom || dateTo || filterEntity || filterType
                    ? 'Try adjusting your filters'
                    : 'No data available for the selected period'}
                </Typography>
                {(searchQuery || dateFrom || dateTo || filterEntity || filterType) && (
                  <Button variant="outlined" startIcon={<ClearIcon />} onClick={handleClearFilters}>
                    Clear Filters
                  </Button>
                )}
              </Box>
            </CardContent>
          </Card>
        )}
      </Box>
    </DashboardLayout>
  );
}
