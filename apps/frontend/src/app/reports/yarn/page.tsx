'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, TextField, Grid, Card, CardContent, Chip, 
  CircularProgress, IconButton, InputAdornment, TablePagination, Tooltip, 
  FormControl, InputLabel, Select, MenuItem, Stack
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

export default function YarnReportPage() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterVendor, setFilterVendor] = useState('');

  // Fetch yarn purchases for report
  const { data, isLoading } = useQuery({
    queryKey: ['yarn-report', page, rowsPerPage, searchQuery, dateFrom, dateTo, filterVendor],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        dateFrom,
        dateTo,
        vendorId: filterVendor,
      });
      const response = await axios.get(`/yarn?${params}`);
      return response.data.data || { yarnPurchases: [], total: 0, stats: {} };
    },
  });

  // Fetch report data
  const { data: reportData } = useQuery({
    queryKey: ['yarn-report-data', dateFrom, dateTo],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (dateFrom) params.append('startDate', dateFrom);
      if (dateTo) params.append('endDate', dateTo);
      const response = await axios.get(`/reports/yarn?${params}`);
      return response.data.data || { purchases: [], summary: {} };
    },
  });

  // Fetch vendors for filter
  const { data: vendors } = useQuery({
    queryKey: ['vendors'],
    queryFn: async () => {
      const response = await axios.get('/entities?type=VENDOR');
      return response.data.data.entities || [];
    },
  });

  const yarnPurchases = data?.yarnPurchases || [];
  const total = data?.total || 0;
  const summary = reportData?.summary || {};
  const purchases = reportData?.purchases || yarnPurchases;

  const handleExport = () => {
    const csvContent = [
      ['Bill No', 'Lot No', 'Vendor', 'Yarn Type', 'Weight (kg)', 'Rate/kg', 'Total Amount', 'Purchase Date', 'Status'],
      ...purchases.map((item: any) => [
        item.billNumber || '',
        item.lotNumber || '',
        item.vendor?.name || '',
        item.yarnType || '',
        item.weightKg || 0,
        item.ratePerKg || 0,
        item.totalAmount || 0,
        new Date(item.purchaseDate).toLocaleDateString(),
        item.status || ''
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yarn-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setFilterVendor('');
    setPage(0);
  };

  const totalAmount = purchases.reduce((sum: number, p: any) => 
    sum + parseFloat(p.totalAmount?.toString() || '0'), 0);
  const totalKg = purchases.reduce((sum: number, p: any) => 
    sum + parseFloat(p.weightKg?.toString() || '0'), 0);
  const avgRate = totalKg > 0 ? totalAmount / totalKg : 0;

  return (
    <DashboardLayout>
      <Box>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Yarn Purchase Report
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Comprehensive yarn purchase and consumption analysis
            </Typography>
          </Box>
          <Button
            variant="outlined"
            startIcon={<ExportIcon />}
            onClick={handleExport}
            disabled={purchases.length === 0}
          >
            Export CSV
          </Button>
        </Box>

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Purchases</Typography>
                <Typography variant="h4" color="primary">{summary.totalPurchases || purchases.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Weight</Typography>
                <Typography variant="h4" color="success.main">{summary.totalKg || totalKg.toFixed(2)} kg</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Amount</Typography>
                <Typography variant="h4" color="info.main">Rs {summary.totalAmount || totalAmount.toFixed(2)}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Avg Rate/kg</Typography>
                <Typography variant="h4" color="warning.main">Rs {avgRate.toFixed(2)}</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Filters & Search */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search bill, lot, yarn type..."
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
              <Grid item xs={12} md={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Vendor</InputLabel>
                  <Select
                    value={filterVendor}
                    label="Vendor"
                    onChange={(e) => setFilterVendor(e.target.value)}
                  >
                    <MenuItem value="">All Vendors</MenuItem>
                    {vendors?.map((v: any) => (
                      <MenuItem key={v.id} value={v.id}>{v.name}</MenuItem>
                    ))}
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

            {/* Active Filters Display */}
            {(searchQuery || dateFrom || dateTo || filterVendor) && (
              <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>
                  Active Filters:
                </Typography>
                {searchQuery && (
                  <Chip 
                    label={`Search: ${searchQuery}`} 
                    size="small" 
                    onDelete={() => setSearchQuery('')} 
                  />
                )}
                {dateFrom && (
                  <Chip 
                    label={`From: ${dateFrom}`} 
                    size="small" 
                    onDelete={() => setDateFrom('')} 
                  />
                )}
                {dateTo && (
                  <Chip 
                    label={`To: ${dateTo}`} 
                    size="small" 
                    onDelete={() => setDateTo('')} 
                  />
                )}
                {filterVendor && (
                  <Chip 
                    label={`Vendor: ${vendors?.find((v: any) => v.id === filterVendor)?.name || filterVendor}`} 
                    size="small" 
                    onDelete={() => setFilterVendor('')} 
                  />
                )}
              </Box>
            )}
          </CardContent>
        </Card>

        {/* Data Table */}
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : purchases.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Bill No</strong></TableCell>
                    <TableCell><strong>Lot No</strong></TableCell>
                    <TableCell><strong>Vendor</strong></TableCell>
                    <TableCell><strong>Yarn Type</strong></TableCell>
                    <TableCell align="right"><strong>Weight (kg)</strong></TableCell>
                    <TableCell align="right"><strong>Rate/kg</strong></TableCell>
                    <TableCell align="right"><strong>Total Amount</strong></TableCell>
                    <TableCell><strong>Purchase Date</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {purchases.map((item: any) => (
                    <TableRow key={item.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {item.billNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>{item.lotNumber || '-'}</TableCell>
                      <TableCell>{item.vendor?.name || '-'}</TableCell>
                      <TableCell>{item.yarnType}</TableCell>
                      <TableCell align="right">{parseFloat(item.weightKg?.toString() || '0').toFixed(2)}</TableCell>
                      <TableCell align="right">Rs {parseFloat(item.ratePerKg?.toString() || '0').toFixed(2)}</TableCell>
                      <TableCell align="right">
                        <Typography fontWeight="bold" color="success.main">
                          Rs {parseFloat(item.totalAmount?.toString() || '0').toFixed(2)}
                        </Typography>
                      </TableCell>
                      <TableCell>{new Date(item.purchaseDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Chip 
                          label={item.status || 'RECEIVED'} 
                          size="small" 
                          color={item.status === 'RECEIVED' ? 'success' : 'default'}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              component="div"
              count={total || purchases.length}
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
                  No yarn purchases found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery || dateFrom || dateTo || filterVendor
                    ? 'Try adjusting your filters'
                    : 'No data available for the selected period'}
                </Typography>
                {(searchQuery || dateFrom || dateTo || filterVendor) && (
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
