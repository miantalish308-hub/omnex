'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, TextField, Grid, Card, CardContent, Chip, 
  CircularProgress, IconButton, InputAdornment, TablePagination, Tooltip, 
  FormControl, InputLabel, Select, MenuItem, Tabs, Tab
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

export default function WastageReportPage() {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [tab, setTab] = useState(0); // 0: Knitting, 1: Dyeing, 2: Cutting

  const department = tab === 0 ? 'knitting' : tab === 1 ? 'dyeing' : 'cutting';

  const { data, isLoading } = useQuery({
    queryKey: ['wastage-report', department, page, rowsPerPage, searchQuery, dateFrom, dateTo],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        dateFrom,
        dateTo,
      });
      
      let response;
      if (department === 'knitting') {
        response = await axios.get(`/knitting?${params}`);
        return { data: response.data.data || { knittingBatches: [], total: 0, stats: {} }, type: 'knitting' };
      } else if (department === 'dyeing') {
        response = await axios.get(`/dyeing?${params}`);
        return { data: response.data.data || { dyeingBatches: [], total: 0, stats: {} }, type: 'dyeing' };
      } else {
        response = await axios.get(`/cutting?${params}`);
        return { data: response.data.data || { cuttingOrders: [], total: 0, stats: {} }, type: 'cutting' };
      }
    },
  });

  const { data: reportData } = useQuery({
    queryKey: ['wastage-report-data', dateFrom, dateTo],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (dateFrom) params.append('startDate', dateFrom);
      if (dateTo) params.append('endDate', dateTo);
      const response = await axios.get(`/reports/wastage?${params}`);
      return response.data.data || { wastage: [], summary: {} };
    },
  });

  const batches = department === 'knitting' 
    ? (data?.data?.knittingBatches || [])
    : department === 'dyeing'
    ? (data?.data?.dyeingBatches || [])
    : (data?.data?.cuttingOrders || []);
  
  const total = data?.data?.total || 0;
  const summary = reportData?.summary || {};

  const handleExport = () => {
    let csvContent: string[][];
    
    if (department === 'knitting') {
      csvContent = [
        ['Batch No', 'Yarn Consumed (kg)', 'Fabric Produced (kg)', 'Wastage (kg)', 'Wastage %', 'Date'],
        ...batches.map((item: any) => {
          const yarnConsumed = parseFloat(item.yarnConsumed?.toString() || '0');
          const fabricProduced = parseFloat(item.fabricProduced?.toString() || '0');
          const wastage = yarnConsumed - fabricProduced;
          const wastagePercent = yarnConsumed > 0 ? ((wastage / yarnConsumed) * 100).toFixed(2) : 0;
          return [
            item.batchNumber,
            yarnConsumed.toFixed(2),
            fabricProduced.toFixed(2),
            wastage.toFixed(2),
            wastagePercent + '%',
            new Date(item.date).toLocaleDateString()
          ];
        })
      ];
    } else if (department === 'dyeing') {
      csvContent = [
        ['Batch No', 'Fabric Weight (kg)', 'Dye Quantity (kg)', 'Wastage (kg)', 'Date'],
        ...batches.map((item: any) => [
          item.batchNumber,
          item.fabricWeight || 0,
          item.dyeQuantity || 0,
          ((parseFloat(item.fabricWeight?.toString() || '0') * 0.05)).toFixed(2),
          new Date(item.date).toLocaleDateString()
        ])
      ];
    } else {
      csvContent = [
        ['Order No', 'Fabric Used (kg)', 'Pieces Cut', 'Wastage (kg)', 'Wastage %', 'Date'],
        ...batches.map((item: any) => {
          const fabricUsed = parseFloat(item.fabricUsed?.toString() || '0');
          const wastage = parseFloat(item.wastage?.toString() || '0');
          const wastagePercent = fabricUsed > 0 ? ((wastage / fabricUsed) * 100).toFixed(2) : 0;
          return [
            item.orderNumber,
            fabricUsed.toFixed(2),
            item.piecesCut || 0,
            wastage.toFixed(2),
            wastagePercent + '%',
            new Date(item.date).toLocaleDateString()
          ];
        })
      ];
    }

    const csv = csvContent.map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wastage-report-${department}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setPage(0);
  };

  // Calculate wastage stats
  let totalWastage = 0;
  let totalInput = 0;
  
  if (department === 'knitting') {
    batches.forEach((item: any) => {
      const yarnConsumed = parseFloat(item.yarnConsumed?.toString() || '0');
      const fabricProduced = parseFloat(item.fabricProduced?.toString() || '0');
      totalInput += yarnConsumed;
      totalWastage += (yarnConsumed - fabricProduced);
    });
  } else if (department === 'dyeing') {
    batches.forEach((item: any) => {
      const fabricWeight = parseFloat(item.fabricWeight?.toString() || '0');
      totalInput += fabricWeight;
      totalWastage += (fabricWeight * 0.05); // Estimated 5% wastage
    });
  } else {
    batches.forEach((item: any) => {
      const fabricUsed = parseFloat(item.fabricUsed?.toString() || '0');
      const wastage = parseFloat(item.wastage?.toString() || '0');
      totalInput += fabricUsed;
      totalWastage += wastage;
    });
  }

  const wastagePercent = totalInput > 0 ? ((totalWastage / totalInput) * 100) : 0;

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Wastage Report
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Track material wastage across production departments
            </Typography>
          </Box>
          <Button
            variant="outlined"
            startIcon={<ExportIcon />}
            onClick={handleExport}
            disabled={batches.length === 0}
          >
            Export CSV
          </Button>
        </Box>

        <Tabs value={tab} onChange={(_, v) => { setTab(v); setPage(0); }} sx={{ mb: 3 }}>
          <Tab label="Knitting Wastage" />
          <Tab label="Dyeing Wastage" />
          <Tab label="Cutting Wastage" />
        </Tabs>

        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Batches/Orders</Typography>
                <Typography variant="h4" color="primary">{summary.totalBatches || batches.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Input</Typography>
                <Typography variant="h4" color="info.main">{totalInput.toFixed(2)} kg</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Wastage</Typography>
                <Typography variant="h4" color="error.main">{totalWastage.toFixed(2)} kg</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Wastage %</Typography>
                <Typography variant="h4" color="warning.main">{wastagePercent.toFixed(2)}%</Typography>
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
                  placeholder={`Search ${department} batch/order...`}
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
                <Chip label={`Department: ${department.charAt(0).toUpperCase() + department.slice(1)}`} size="small" color="info" />
              </Box>
            )}
          </CardContent>
        </Card>

        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : batches.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>{department === 'knitting' ? 'Batch No' : department === 'dyeing' ? 'Batch No' : 'Order No'}</strong></TableCell>
                    {department === 'knitting' && (
                      <>
                        <TableCell align="right"><strong>Yarn Consumed (kg)</strong></TableCell>
                        <TableCell align="right"><strong>Fabric Produced (kg)</strong></TableCell>
                        <TableCell align="right"><strong>Wastage (kg)</strong></TableCell>
                        <TableCell align="right"><strong>Wastage %</strong></TableCell>
                      </>
                    )}
                    {department === 'dyeing' && (
                      <>
                        <TableCell align="right"><strong>Fabric Weight (kg)</strong></TableCell>
                        <TableCell align="right"><strong>Dye Quantity (kg)</strong></TableCell>
                        <TableCell align="right"><strong>Wastage (kg)</strong></TableCell>
                      </>
                    )}
                    {department === 'cutting' && (
                      <>
                        <TableCell align="right"><strong>Fabric Used (kg)</strong></TableCell>
                        <TableCell align="right"><strong>Pieces Cut</strong></TableCell>
                        <TableCell align="right"><strong>Wastage (kg)</strong></TableCell>
                        <TableCell align="right"><strong>Wastage %</strong></TableCell>
                      </>
                    )}
                    <TableCell><strong>Date</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {batches.map((item: any) => {
                    if (department === 'knitting') {
                      const yarnConsumed = parseFloat(item.yarnConsumed?.toString() || '0');
                      const fabricProduced = parseFloat(item.fabricProduced?.toString() || '0');
                      const wastage = yarnConsumed - fabricProduced;
                      const wastagePercent = yarnConsumed > 0 ? ((wastage / yarnConsumed) * 100) : 0;
                      return (
                        <TableRow key={item.id} hover>
                          <TableCell><Typography variant="body2" fontWeight="bold">{item.batchNumber}</Typography></TableCell>
                          <TableCell align="right">{yarnConsumed.toFixed(2)}</TableCell>
                          <TableCell align="right">{fabricProduced.toFixed(2)}</TableCell>
                          <TableCell align="right"><Typography color="error.main">{wastage.toFixed(2)}</Typography></TableCell>
                          <TableCell align="right"><Typography color="error.main">{wastagePercent.toFixed(2)}%</Typography></TableCell>
                          <TableCell>{new Date(item.date).toLocaleDateString()}</TableCell>
                        </TableRow>
                      );
                    } else if (department === 'dyeing') {
                      const fabricWeight = parseFloat(item.fabricWeight?.toString() || '0');
                      const wastage = fabricWeight * 0.05;
                      return (
                        <TableRow key={item.id} hover>
                          <TableCell><Typography variant="body2" fontWeight="bold">{item.batchNumber}</Typography></TableCell>
                          <TableCell align="right">{fabricWeight.toFixed(2)}</TableCell>
                          <TableCell align="right">{parseFloat(item.dyeQuantity?.toString() || '0').toFixed(2)}</TableCell>
                          <TableCell align="right"><Typography color="error.main">{wastage.toFixed(2)}</Typography></TableCell>
                          <TableCell>{new Date(item.date).toLocaleDateString()}</TableCell>
                        </TableRow>
                      );
                    } else {
                      const fabricUsed = parseFloat(item.fabricUsed?.toString() || '0');
                      const wastage = parseFloat(item.wastage?.toString() || '0');
                      const wastagePercent = fabricUsed > 0 ? ((wastage / fabricUsed) * 100) : 0;
                      return (
                        <TableRow key={item.id} hover>
                          <TableCell><Typography variant="body2" fontWeight="bold">{item.orderNumber}</Typography></TableCell>
                          <TableCell align="right">{fabricUsed.toFixed(2)}</TableCell>
                          <TableCell align="right">{item.piecesCut || 0}</TableCell>
                          <TableCell align="right"><Typography color="error.main">{wastage.toFixed(2)}</Typography></TableCell>
                          <TableCell align="right"><Typography color="error.main">{wastagePercent.toFixed(2)}%</Typography></TableCell>
                          <TableCell>{new Date(item.date).toLocaleDateString()}</TableCell>
                        </TableRow>
                      );
                    }
                  })}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              component="div"
              count={total || batches.length}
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
                  No wastage data found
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
