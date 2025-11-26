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

export default function SalesReportPage() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterCustomer, setFilterCustomer] = useState('');

  // Fetch sales orders for report
  const { data, isLoading } = useQuery({
    queryKey: ['sales-report', page, rowsPerPage, searchQuery, dateFrom, dateTo, filterCustomer],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        dateFrom,
        dateTo,
        customerId: filterCustomer,
      });
      const response = await axios.get(`/sales?${params}`);
      return response.data.data || { salesOrders: [], total: 0, stats: {} };
    },
  });

  // Fetch report data
  const { data: reportData } = useQuery({
    queryKey: ['sales-report-data', dateFrom, dateTo, filterCustomer],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (dateFrom) params.append('startDate', dateFrom);
      if (dateTo) params.append('endDate', dateTo);
      if (filterCustomer) params.append('customerId', filterCustomer);
      const response = await axios.get(`/reports/sales?${params}`);
      return response.data.data || { orders: [], summary: {} };
    },
  });

  // Fetch customers for filter
  const { data: customers } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      const response = await axios.get('/entities?type=CUSTOMER');
      return response.data.data.entities || [];
    },
  });

  const salesOrders = data?.salesOrders || [];
  const total = data?.total || 0;
  const summary = reportData?.summary || {};
  const orders = reportData?.orders || salesOrders;

  const handleExport = () => {
    const csvContent = [
      ['Order No', 'Customer', 'Date', 'Items', 'Total Amount', 'Discount', 'Net Amount', 'Status', 'Payment Status'],
      ...orders.map((order: any) => [
        order.orderNumber,
        order.customer?.name || '',
        new Date(order.orderDate).toLocaleDateString(),
        order.items?.length || 0,
        order.totalAmount || 0,
        order.discountAmount || 0,
        order.netAmount || 0,
        order.status,
        order.paymentStatus
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setFilterCustomer('');
    setPage(0);
  };

  const totalSales = orders.reduce((sum: number, o: any) => 
    sum + parseFloat(o.netAmount?.toString() || '0'), 0);
  const totalOrders = orders.length;
  const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;
  const pendingOrders = orders.filter((o: any) => 
    o.status === 'PENDING' || o.status === 'CONFIRMED').length;

  return (
    <DashboardLayout>
      <Box>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Sales Report
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Comprehensive sales analysis and trends
            </Typography>
          </Box>
          <Button
            variant="outlined"
            startIcon={<ExportIcon />}
            onClick={handleExport}
            disabled={orders.length === 0}
          >
            Export CSV
          </Button>
        </Box>

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Orders</Typography>
                <Typography variant="h4" color="primary">{summary.totalOrders || totalOrders}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Sales</Typography>
                <Typography variant="h4" color="success.main">Rs {summary.totalSales || totalSales.toFixed(2)}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Avg Order Value</Typography>
                <Typography variant="h4" color="info.main">Rs {avgOrderValue.toFixed(2)}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Pending Orders</Typography>
                <Typography variant="h4" color="warning.main">{summary.pendingOrders || pendingOrders}</Typography>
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
                  placeholder="Search order number, customer..."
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
                  <InputLabel>Customer</InputLabel>
                  <Select
                    value={filterCustomer}
                    label="Customer"
                    onChange={(e) => setFilterCustomer(e.target.value)}
                  >
                    <MenuItem value="">All Customers</MenuItem>
                    {customers?.map((c: any) => (
                      <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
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
            {(searchQuery || dateFrom || dateTo || filterCustomer) && (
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
                {filterCustomer && (
                  <Chip 
                    label={`Customer: ${customers?.find((c: any) => c.id === filterCustomer)?.name || filterCustomer}`} 
                    size="small" 
                    onDelete={() => setFilterCustomer('')} 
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
        ) : orders.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Order No</strong></TableCell>
                    <TableCell><strong>Customer</strong></TableCell>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell align="center"><strong>Items</strong></TableCell>
                    <TableCell align="right"><strong>Total Amount</strong></TableCell>
                    <TableCell align="right"><strong>Discount</strong></TableCell>
                    <TableCell align="right"><strong>Net Amount</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Payment</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {orders.map((order: any) => (
                    <TableRow key={order.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {order.orderNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>{order.customer?.name || '-'}</TableCell>
                      <TableCell>{new Date(order.orderDate).toLocaleDateString()}</TableCell>
                      <TableCell align="center">{order.items?.length || 0}</TableCell>
                      <TableCell align="right">Rs {parseFloat(order.totalAmount?.toString() || '0').toFixed(2)}</TableCell>
                      <TableCell align="right">Rs {parseFloat(order.discountAmount?.toString() || '0').toFixed(2)}</TableCell>
                      <TableCell align="right">
                        <Typography fontWeight="bold" color="success.main">
                          Rs {parseFloat(order.netAmount?.toString() || '0').toFixed(2)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={order.status || 'PENDING'} 
                          size="small" 
                          color={
                            order.status === 'COMPLETED' ? 'success' :
                            order.status === 'CONFIRMED' ? 'info' :
                            order.status === 'CANCELLED' ? 'error' :
                            'default'
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={order.paymentStatus || 'PENDING'} 
                          size="small" 
                          color={order.paymentStatus === 'PAID' ? 'success' : 'warning'}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              component="div"
              count={total || orders.length}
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
                  No sales orders found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery || dateFrom || dateTo || filterCustomer
                    ? 'Try adjusting your filters'
                    : 'No data available for the selected period'}
                </Typography>
                {(searchQuery || dateFrom || dateTo || filterCustomer) && (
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
