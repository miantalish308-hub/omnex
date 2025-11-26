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

export default function FabricReportPage() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterColor, setFilterColor] = useState('');

  // Fetch fabric stock for report
  const { data, isLoading } = useQuery({
    queryKey: ['fabric-report', page, rowsPerPage, searchQuery, dateFrom, dateTo, filterColor],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        dateFrom,
        dateTo,
        colorName: filterColor,
      });
      const response = await axios.get(`/fabric?${params}`);
      return response.data.data || { fabricStock: [], total: 0, stats: {} };
    },
  });

  // Fetch report data
  const { data: reportData } = useQuery({
    queryKey: ['fabric-report-data', dateFrom, dateTo],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (dateFrom) params.append('startDate', dateFrom);
      if (dateTo) params.append('endDate', dateTo);
      const response = await axios.get(`/reports/fabric?${params}`);
      return response.data.data || { stock: [], summary: {} };
    },
  });

  const fabricStock = data?.fabricStock || [];
  const total = data?.total || 0;
  const summary = reportData?.summary || {};
  const stock = reportData?.stock || fabricStock;

  const handleExport = () => {
    const csvContent = [
      ['Challan No', 'Lot No', 'Fabric Type', 'Color', 'GSM', 'Total (kg)', 'Issued (kg)', 'Remaining (kg)', 'Status'],
      ...stock.map((item: any) => [
        item.challanNumber || '',
        item.lotNumber || '',
        item.fabricType || '',
        item.colorName || '',
        item.gsm || '',
        item.totalKg || 0,
        item.issuedKg || 0,
        item.remainingKg || 0,
        item.status || ''
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fabric-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setFilterColor('');
    setPage(0);
  };

  const totalKg = stock.reduce((sum: number, s: any) => 
    sum + parseFloat(s.totalKg?.toString() || '0'), 0);
  const issuedKg = stock.reduce((sum: number, s: any) => 
    sum + parseFloat(s.issuedKg?.toString() || '0'), 0);
  const remainingKg = stock.reduce((sum: number, s: any) => 
    sum + parseFloat(s.remainingKg?.toString() || '0'), 0);
  const efficiency = totalKg > 0 ? ((remainingKg / totalKg) * 100) : 0;

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Fabric Report
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Fabric production and inventory analysis
            </Typography>
          </Box>
          <Button
            variant="outlined"
            startIcon={<ExportIcon />}
            onClick={handleExport}
            disabled={stock.length === 0}
          >
            Export CSV
          </Button>
        </Box>

        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Stock</Typography>
                <Typography variant="h4" color="primary">{summary.totalStock || stock.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Weight</Typography>
                <Typography variant="h4" color="success.main">{totalKg.toFixed(2)} kg</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Issued</Typography>
                <Typography variant="h4" color="info.main">{issuedKg.toFixed(2)} kg</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Remaining</Typography>
                <Typography variant="h4" color="warning.main">{remainingKg.toFixed(2)} kg</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search challan, lot, fabric type..."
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
                <TextField
                  fullWidth
                  size="small"
                  label="Color"
                  value={filterColor}
                  onChange={(e) => setFilterColor(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} md={1}>
                <Tooltip title="Clear all filters">
                  <IconButton onClick={handleClearFilters} color="error">
                    <ClearIcon />
                  </IconButton>
                </Tooltip>
              </Grid>
            </Grid>

            {(searchQuery || dateFrom || dateTo || filterColor) && (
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
                {filterColor && (
                  <Chip label={`Color: ${filterColor}`} size="small" onDelete={() => setFilterColor('')} />
                )}
              </Box>
            )}
          </CardContent>
        </Card>

        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : stock.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Challan No</strong></TableCell>
                    <TableCell><strong>Lot No</strong></TableCell>
                    <TableCell><strong>Fabric Type</strong></TableCell>
                    <TableCell><strong>Color</strong></TableCell>
                    <TableCell align="right"><strong>GSM</strong></TableCell>
                    <TableCell align="right"><strong>Total (kg)</strong></TableCell>
                    <TableCell align="right"><strong>Issued (kg)</strong></TableCell>
                    <TableCell align="right"><strong>Remaining (kg)</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {stock.map((item: any) => (
                    <TableRow key={item.id} hover>
                      <TableCell>{item.challanNumber || '-'}</TableCell>
                      <TableCell>{item.lotNumber || '-'}</TableCell>
                      <TableCell>{item.fabricType}</TableCell>
                      <TableCell>
                        {item.colorName ? (
                          <Chip label={item.colorName} size="small" color="primary" variant="outlined" />
                        ) : '-'}
                      </TableCell>
                      <TableCell align="right">{item.gsm || '-'}</TableCell>
                      <TableCell align="right">{parseFloat(item.totalKg?.toString() || '0').toFixed(2)}</TableCell>
                      <TableCell align="right">{parseFloat(item.issuedKg?.toString() || '0').toFixed(2)}</TableCell>
                      <TableCell align="right">
                        <Typography fontWeight="bold" color="success.main">
                          {parseFloat(item.remainingKg?.toString() || '0').toFixed(2)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={item.status || 'IN_STOCK'} 
                          size="small" 
                          color={item.status === 'IN_STOCK' ? 'success' : item.status === 'LOW_STOCK' ? 'warning' : 'error'}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              component="div"
              count={total || stock.length}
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
                  No fabric stock found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery || dateFrom || dateTo || filterColor
                    ? 'Try adjusting your filters'
                    : 'No data available for the selected period'}
                </Typography>
                {(searchQuery || dateFrom || dateTo || filterColor) && (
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
