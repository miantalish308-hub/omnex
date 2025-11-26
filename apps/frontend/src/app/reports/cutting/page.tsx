'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, TextField, Grid, Card, CardContent, Chip, 
  CircularProgress, IconButton, InputAdornment, TablePagination, Tooltip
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

export default function CuttingReportPage() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['cutting-report', page, rowsPerPage, searchQuery, dateFrom, dateTo],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        dateFrom,
        dateTo,
      });
      const response = await axios.get(`/cutting?${params}`);
      return response.data.data || { cuttingOrders: [], total: 0, stats: {} };
    },
  });

  const { data: reportData } = useQuery({
    queryKey: ['cutting-report-data', dateFrom, dateTo],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (dateFrom) params.append('startDate', dateFrom);
      if (dateTo) params.append('endDate', dateTo);
      const response = await axios.get(`/reports/cutting?${params}`);
      return response.data.data || { orders: [], summary: {} };
    },
  });

  const cuttingOrders = data?.cuttingOrders || [];
  const total = data?.total || 0;
  const summary = reportData?.summary || {};
  const orders = reportData?.orders || cuttingOrders;

  const handleExport = () => {
    const csvContent = [
      ['Order No', 'Article', 'Fabric Used (kg)', 'Pieces Cut', 'Wastage (kg)', 'Efficiency %', 'Date', 'Status'],
      ...orders.map((item: any) => [
        item.orderNumber,
        item.articleName || '',
        item.fabricUsed || 0,
        item.piecesCut || 0,
        item.wastage || 0,
        item.fabricUsed > 0 ? (((item.piecesCut * 0.1) / item.fabricUsed) * 100).toFixed(2) : 0,
        new Date(item.date).toLocaleDateString(),
        item.status
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cutting-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setPage(0);
  };

  const totalPieces = orders.reduce((sum: number, o: any) => sum + (o.piecesCut || 0), 0);
  const totalFabric = orders.reduce((sum: number, o: any) => sum + parseFloat(o.fabricUsed?.toString() || '0'), 0);
  const totalWastage = orders.reduce((sum: number, o: any) => sum + parseFloat(o.wastage?.toString() || '0'), 0);
  const efficiency = totalFabric > 0 ? (((totalPieces * 0.1) / totalFabric) * 100) : 0;

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Cutting Report
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Cutting department performance and efficiency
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

        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Orders</Typography>
                <Typography variant="h4" color="primary">{summary.totalOrders || orders.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Pieces Cut</Typography>
                <Typography variant="h4" color="success.main">{summary.totalPiecesCut || totalPieces}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Fabric Used</Typography>
                <Typography variant="h4" color="info.main">{totalFabric.toFixed(2)} kg</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Wastage</Typography>
                <Typography variant="h4" color="error.main">{totalWastage.toFixed(2)} kg</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search order, article..."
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
              <Grid item xs={12} md={3}>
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
              <Grid item xs={12} md={3}>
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
              <Grid item xs={12} md={2}>
                <Tooltip title="Clear all filters">
                  <IconButton onClick={handleClearFilters} color="error">
                    <ClearIcon />
                  </IconButton>
                </Tooltip>
              </Grid>
            </Grid>

            {(searchQuery || dateFrom || dateTo) && (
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
              </Box>
            )}
          </CardContent>
        </Card>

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
                    <TableCell><strong>Article</strong></TableCell>
                    <TableCell align="right"><strong>Fabric Used (kg)</strong></TableCell>
                    <TableCell align="right"><strong>Pieces Cut</strong></TableCell>
                    <TableCell align="right"><strong>Wastage (kg)</strong></TableCell>
                    <TableCell align="right"><strong>Efficiency %</strong></TableCell>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {orders.map((item: any) => {
                    const efficiency = item.fabricUsed > 0 
                      ? (((item.piecesCut * 0.1) / item.fabricUsed) * 100).toFixed(2)
                      : 0;
                    return (
                      <TableRow key={item.id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight="bold">
                            {item.orderNumber}
                          </Typography>
                        </TableCell>
                        <TableCell>{item.articleName || '-'}</TableCell>
                        <TableCell align="right">{parseFloat(item.fabricUsed?.toString() || '0').toFixed(2)}</TableCell>
                        <TableCell align="right">
                          <Typography fontWeight="bold" color="success.main">
                            {item.piecesCut || 0}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography color="error.main">
                            {parseFloat(item.wastage?.toString() || '0').toFixed(2)}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">{efficiency}%</TableCell>
                        <TableCell>{new Date(item.date).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Chip 
                            label={item.status || 'PENDING'} 
                            size="small" 
                            color={item.status === 'COMPLETED' ? 'success' : 'default'}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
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
                  No cutting orders found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery || dateFrom || dateTo
                    ? 'Try adjusting your filters'
                    : 'No data available for the selected period'}
                </Typography>
                {(searchQuery || dateFrom || dateTo) && (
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
