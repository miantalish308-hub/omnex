'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Card, CardContent, CircularProgress, IconButton, InputAdornment,
  Chip, TablePagination, Menu, MenuItem, Tooltip, FormControl, InputLabel, Select,
  Divider, Stack
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { 
  Add as AddIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  GetApp as ExportIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  Clear as ClearIcon,
  CalendarToday as CalendarIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm } from 'react-hook-form';

export default function YarnPage() {
  const [open, setOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedYarn, setSelectedYarn] = useState<any>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterVendor, setFilterVendor] = useState('');
  const [filterYarnType, setFilterYarnType] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  // Fetch yarn purchases with filters
  const { data, isLoading } = useQuery({
    queryKey: ['yarn', page, rowsPerPage, searchQuery, dateFrom, dateTo, filterVendor, filterYarnType, sortBy, sortOrder],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        dateFrom,
        dateTo,
        vendorId: filterVendor,
        yarnType: filterYarnType,
        sortBy,
        sortOrder,
      });
      const response = await axios.get(`/yarn?${params}`);
      return response.data.data || { yarnPurchases: [], total: 0, stats: {} };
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

  // Get unique yarn types
  const yarnTypes = [...new Set(data?.yarnPurchases?.map((y: any) => y.yarnType) || [])];

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return axios.post('/yarn', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['yarn'] });
      setOpen(false);
      reset();
      alert('Yarn purchase added successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to add'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: any) => {
      return axios.patch(`/yarn/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['yarn'] });
      setOpen(false);
      reset();
      alert('Yarn purchase updated successfully!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return axios.delete(`/yarn/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['yarn'] });
      alert('Yarn purchase deleted successfully!');
    },
  });

  const onSubmit = (formData: any) => {
    const data = {
      ...formData,
      weightKg: parseFloat(formData.weightKg),
      ratePerKg: parseFloat(formData.ratePerKg),
    };
    
    if (selectedYarn) {
      updateMutation.mutate({ id: selectedYarn.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (yarn: any) => {
    setSelectedYarn(yarn);
    reset(yarn);
    setOpen(true);
  };

  const handleView = (yarn: any) => {
    setSelectedYarn(yarn);
    setDetailsOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this yarn purchase?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleExport = () => {
    const csvContent = [
      ['Bill No', 'Lot No', 'Yarn Type', 'Vendor', 'Weight (kg)', 'Rate/kg', 'Total Amount', 'Date'],
      ...data?.yarnPurchases?.map((y: any) => [
        y.billNumber,
        y.lotNumber,
        y.yarnType,
        y.vendor?.name || '',
        y.weightKg,
        y.ratePerKg,
        y.totalAmount,
        new Date(y.purchaseDate).toLocaleDateString()
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yarn-purchases-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setFilterVendor('');
    setFilterYarnType('');
    setPage(0);
  };

  const stats = data?.stats || {};
  const yarnPurchases = data?.yarnPurchases || [];
  const total = data?.total || 0;

  return (
    <DashboardLayout>
      <Box>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Yarn Management
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Complete yarn purchase tracking and inventory management
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              startIcon={<ExportIcon />}
              onClick={handleExport}
              disabled={yarnPurchases.length === 0}
            >
              Export
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                setSelectedYarn(null);
                reset({});
                setOpen(true);
              }}
            >
              Add Purchase
            </Button>
          </Stack>
        </Box>

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Purchases</Typography>
                <Typography variant="h4" color="primary">{stats.totalPurchases || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Weight</Typography>
                <Typography variant="h4" color="success.main">{stats.totalWeight || 0} kg</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Amount</Typography>
                <Typography variant="h4" color="info.main">Rs {stats.totalAmount || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Avg Rate/kg</Typography>
                <Typography variant="h4" color="warning.main">Rs {stats.avgRate || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Filters & Search */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              {/* Search Bar */}
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search by lot, bill, yarn type..."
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

              {/* Date From */}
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

              {/* Date To */}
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

              {/* Vendor Filter */}
              <Grid item xs={12} md={2}>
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

              {/* Yarn Type Filter */}
              <Grid item xs={12} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Yarn Type</InputLabel>
                  <Select
                    value={filterYarnType}
                    label="Yarn Type"
                    onChange={(e) => setFilterYarnType(e.target.value)}
                  >
                    <MenuItem value="">All Types</MenuItem>
                    {yarnTypes.map((type: string) => (
                      <MenuItem key={type} value={type}>{type}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              {/* Clear Filters */}
              <Grid item xs={12} md={1}>
                <Tooltip title="Clear all filters">
                  <IconButton onClick={handleClearFilters} color="error">
                    <ClearIcon />
                  </IconButton>
                </Tooltip>
              </Grid>
            </Grid>

            {/* Active Filters Display */}
            {(searchQuery || dateFrom || dateTo || filterVendor || filterYarnType) && (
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
                    label={`Vendor: ${vendors?.find((v: any) => v.id === filterVendor)?.name}`} 
                    size="small" 
                    onDelete={() => setFilterVendor('')} 
                  />
                )}
                {filterYarnType && (
                  <Chip 
                    label={`Type: ${filterYarnType}`} 
                    size="small" 
                    onDelete={() => setFilterYarnType('')} 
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
        ) : yarnPurchases.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Bill No</strong></TableCell>
                    <TableCell><strong>Lot No</strong></TableCell>
                    <TableCell><strong>Yarn Type</strong></TableCell>
                    <TableCell><strong>Vendor</strong></TableCell>
                    <TableCell align="right"><strong>Weight (kg)</strong></TableCell>
                    <TableCell align="right"><strong>Rate/kg</strong></TableCell>
                    <TableCell align="right"><strong>Total Amount</strong></TableCell>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell align="center"><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {yarnPurchases.map((item: any) => (
                    <TableRow key={item.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {item.billNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip label={item.lotNumber} size="small" color="primary" variant="outlined" />
                      </TableCell>
                      <TableCell>{item.yarnType}</TableCell>
                      <TableCell>{item.vendor?.name}</TableCell>
                      <TableCell align="right">{item.weightKg}</TableCell>
                      <TableCell align="right">Rs {item.ratePerKg}</TableCell>
                      <TableCell align="right">
                        <Typography fontWeight="bold" color="success.main">
                          Rs {item.totalAmount}
                        </Typography>
                      </TableCell>
                      <TableCell>{new Date(item.purchaseDate).toLocaleDateString()}</TableCell>
                      <TableCell align="center">
                        <Tooltip title="View Details">
                          <IconButton size="small" onClick={() => handleView(item)}>
                            <ViewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Edit">
                          <IconButton size="small" onClick={() => handleEdit(item)} color="primary">
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton size="small" onClick={() => handleDelete(item.id)} color="error">
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              component="div"
              count={total}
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
                  {searchQuery || dateFrom || dateTo || filterVendor || filterYarnType
                    ? 'Try adjusting your filters'
                    : 'Click "Add Purchase" to get started'}
                </Typography>
                {(searchQuery || dateFrom || dateTo || filterVendor || filterYarnType) && (
                  <Button variant="outlined" startIcon={<ClearIcon />} onClick={handleClearFilters}>
                    Clear Filters
                  </Button>
                )}
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Add/Edit Dialog */}
        <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogTitle>{selectedYarn ? 'Edit Yarn Purchase' : 'Add Yarn Purchase'}</DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Vendor"
                    select
                    SelectProps={{ native: true }}
                    {...register('vendorId', { required: 'Vendor is required' })}
                    error={!!errors.vendorId}
                    helperText={errors.vendorId?.message as string}
                  >
                    <option value="">Select Vendor</option>
                    {vendors?.map((v: any) => (
                      <option key={v.id} value={v.id}>{v.name}</option>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Bill Number"
                    {...register('billNumber', { required: 'Bill number is required' })}
                    error={!!errors.billNumber}
                    helperText={errors.billNumber?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Lot Number"
                    {...register('lotNumber', { required: 'Lot number is required' })}
                    error={!!errors.lotNumber}
                    helperText={errors.lotNumber?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Yarn Type"
                    {...register('yarnType', { required: 'Yarn type is required' })}
                    error={!!errors.yarnType}
                    helperText={errors.yarnType?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Weight (kg)"
                    type="number"
                    inputProps={{ step: '0.01' }}
                    {...register('weightKg', { required: 'Weight is required' })}
                    error={!!errors.weightKg}
                    helperText={errors.weightKg?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Rate per kg (Rs)"
                    type="number"
                    inputProps={{ step: '0.01' }}
                    {...register('ratePerKg', { required: 'Rate is required' })}
                    error={!!errors.ratePerKg}
                    helperText={errors.ratePerKg?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Purchase Date"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    {...register('purchaseDate', { required: 'Date is required' })}
                    error={!!errors.purchaseDate}
                    helperText={errors.purchaseDate?.message as string}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Notes (Optional)"
                    multiline
                    rows={2}
                    {...register('notes')}
                  />
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={createMutation.isPending || updateMutation.isPending}>
                {selectedYarn ? 'Update' : 'Add'} Purchase
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Details Dialog */}
        <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Yarn Purchase Details</DialogTitle>
          <DialogContent>
            {selectedYarn && (
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Bill Number</Typography>
                  <Typography variant="body1" fontWeight="bold">{selectedYarn.billNumber}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Lot Number</Typography>
                  <Typography variant="body1" fontWeight="bold">{selectedYarn.lotNumber}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Divider />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Yarn Type</Typography>
                  <Typography variant="body1">{selectedYarn.yarnType}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Vendor</Typography>
                  <Typography variant="body1">{selectedYarn.vendor?.name}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Weight</Typography>
                  <Typography variant="body1">{selectedYarn.weightKg} kg</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Rate per kg</Typography>
                  <Typography variant="body1">Rs {selectedYarn.ratePerKg}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Divider />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Total Amount</Typography>
                  <Typography variant="h6" color="success.main">Rs {selectedYarn.totalAmount}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Purchase Date</Typography>
                  <Typography variant="body1">{new Date(selectedYarn.purchaseDate).toLocaleDateString()}</Typography>
                </Grid>
                {selectedYarn.notes && (
                  <>
                    <Grid item xs={12}>
                      <Divider />
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="caption" color="text.secondary">Notes</Typography>
                      <Typography variant="body2">{selectedYarn.notes}</Typography>
                    </Grid>
                  </>
                )}
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDetailsOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>
      </Box>
    </DashboardLayout>
  );
}
