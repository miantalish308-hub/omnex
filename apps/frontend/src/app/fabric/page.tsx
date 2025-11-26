'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Card, CardContent, CircularProgress, IconButton, InputAdornment,
  Chip, TablePagination, Tooltip, FormControl, InputLabel, Select, MenuItem,
  Divider, Stack
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { 
  Add as AddIcon,
  Search as SearchIcon,
  GetApp as ExportIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  Clear as ClearIcon,
  CalendarToday as CalendarIcon,
  Link as LinkIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm } from 'react-hook-form';

export default function FabricPage() {
  const [open, setOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedFabric, setSelectedFabric] = useState<any>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterYarnLot, setFilterYarnLot] = useState('');
  const [filterFabricType, setFilterFabricType] = useState('');
  
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  // Fetch fabric receipts with filters
  const { data, isLoading } = useQuery({
    queryKey: ['fabric', page, rowsPerPage, searchQuery, dateFrom, dateTo, filterYarnLot, filterFabricType],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        dateFrom,
        dateTo,
        yarnLotId: filterYarnLot,
        fabricType: filterFabricType,
      });
      const response = await axios.get(`/fabric?${params}`);
      return response.data.data || { fabricReceipts: [], total: 0, stats: {} };
    },
  });

  const { data: yarnData } = useQuery({
    queryKey: ['yarn'],
    queryFn: async () => {
      const response = await axios.get('/yarn');
      return response.data.data.yarnPurchases || [];
    },
  });

  const fabricTypes = [...new Set(data?.fabricReceipts?.map((f: any) => f.fabricType) || [])];

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return axios.post('/fabric', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fabric'] });
      setOpen(false);
      reset();
      alert('Fabric receipt created successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to create'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: any) => {
      return axios.patch(`/fabric/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fabric'] });
      setOpen(false);
      reset();
      alert('Fabric receipt updated successfully!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return axios.delete(`/fabric/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fabric'] });
      alert('Fabric receipt deleted successfully!');
    },
  });

  const onSubmit = (formData: any) => {
    const data = {
      ...formData,
      weightKg: parseFloat(formData.weightKg),
      yarnConsumptionKg: parseFloat(formData.yarnConsumptionKg),
    };
    
    if (selectedFabric) {
      updateMutation.mutate({ id: selectedFabric.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (fabric: any) => {
    setSelectedFabric(fabric);
    reset(fabric);
    setOpen(true);
  };

  const handleView = (fabric: any) => {
    setSelectedFabric(fabric);
    setDetailsOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this fabric receipt?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleExport = () => {
    const csvContent = [
      ['Challan No', 'Fabric Type', 'Color', 'Weight (kg)', 'Yarn Used (kg)', 'Source Lot', 'Date'],
      ...data?.fabricReceipts?.map((f: any) => [
        f.challanNumber,
        f.fabricType,
        f.colorName || '',
        f.weightKg,
        f.yarnConsumptionKg,
        f.yarnPurchase?.lotNumber || '',
        new Date(f.receiptDate).toLocaleDateString()
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fabric-receipts-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setFilterYarnLot('');
    setFilterFabricType('');
    setPage(0);
  };

  const stats = data?.stats || {};
  const fabricReceipts = data?.fabricReceipts || [];
  const total = data?.total || 0;

  return (
    <DashboardLayout>
      <Box>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Fabric Store Management
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Track fabric production from yarn with complete traceability
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              startIcon={<ExportIcon />}
              onClick={handleExport}
              disabled={fabricReceipts.length === 0}
            >
              Export
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                setSelectedFabric(null);
                reset({});
                setOpen(true);
              }}
            >
              Add Fabric Receipt
            </Button>
          </Stack>
        </Box>

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Receipts</Typography>
                <Typography variant="h4" color="primary">{stats.totalReceipts || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Fabric (kg)</Typography>
                <Typography variant="h4" color="success.main">{stats.totalFabricWeight || 0} kg</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Yarn Consumed (kg)</Typography>
                <Typography variant="h4" color="info.main">{stats.totalYarnConsumed || 0} kg</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Efficiency</Typography>
                <Typography variant="h4" color="warning.main">
                  {stats.efficiency ? `${stats.efficiency.toFixed(1)}%` : '0%'}
                </Typography>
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
                  placeholder="Search challan, fabric type, color..."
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

              {/* Yarn Lot Filter */}
              <Grid item xs={12} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Source Yarn Lot</InputLabel>
                  <Select
                    value={filterYarnLot}
                    label="Source Yarn Lot"
                    onChange={(e) => setFilterYarnLot(e.target.value)}
                  >
                    <MenuItem value="">All Lots</MenuItem>
                    {yarnData?.map((y: any) => (
                      <MenuItem key={y.id} value={y.id}>
                        {y.lotNumber} - {y.yarnType}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              {/* Fabric Type Filter */}
              <Grid item xs={12} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Fabric Type</InputLabel>
                  <Select
                    value={filterFabricType}
                    label="Fabric Type"
                    onChange={(e) => setFilterFabricType(e.target.value)}
                  >
                    <MenuItem value="">All Types</MenuItem>
                    {fabricTypes.map((type: string) => (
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
            {(searchQuery || dateFrom || dateTo || filterYarnLot || filterFabricType) && (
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
                {filterYarnLot && (
                  <Chip 
                    label={`Lot: ${yarnData?.find((y: any) => y.id === filterYarnLot)?.lotNumber}`} 
                    size="small" 
                    onDelete={() => setFilterYarnLot('')} 
                  />
                )}
                {filterFabricType && (
                  <Chip 
                    label={`Type: ${filterFabricType}`} 
                    size="small" 
                    onDelete={() => setFilterFabricType('')} 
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
        ) : fabricReceipts.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Challan No</strong></TableCell>
                    <TableCell><strong>Fabric Type</strong></TableCell>
                    <TableCell><strong>Color</strong></TableCell>
                    <TableCell><strong>Weight (kg)</strong></TableCell>
                    <TableCell><strong>Yarn Used (kg)</strong></TableCell>
                    <TableCell><strong>Source Lot</strong></TableCell>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell align="center"><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {fabricReceipts.map((item: any) => (
                    <TableRow key={item.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {item.challanNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>{item.fabricType}</TableCell>
                      <TableCell>
                        {item.colorName ? (
                          <Chip label={item.colorName} size="small" color="primary" variant="outlined" />
                        ) : (
                          <Typography variant="caption" color="text.secondary">-</Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">{item.weightKg} kg</TableCell>
                      <TableCell align="right">{item.yarnConsumptionKg} kg</TableCell>
                      <TableCell>
                        {item.yarnPurchase ? (
                          <Tooltip title={`${item.yarnPurchase.yarnType} - ${item.yarnPurchase.lotNumber}`}>
                            <Chip 
                              icon={<LinkIcon />}
                              label={item.yarnPurchase.lotNumber} 
                              size="small" 
                              color="success" 
                              variant="outlined"
                              clickable
                            />
                          </Tooltip>
                        ) : (
                          <Typography variant="caption" color="text.secondary">-</Typography>
                        )}
                      </TableCell>
                      <TableCell>{new Date(item.receiptDate).toLocaleDateString()}</TableCell>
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
                  No fabric receipts found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery || dateFrom || dateTo || filterYarnLot || filterFabricType
                    ? 'Try adjusting your filters'
                    : 'Click "Add Fabric Receipt" to get started'}
                </Typography>
                {(searchQuery || dateFrom || dateTo || filterYarnLot || filterFabricType) && (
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
            <DialogTitle>{selectedFabric ? 'Edit Fabric Receipt' : 'Add Fabric Receipt'}</DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Challan Number"
                    {...register('challanNumber', { required: 'Required' })}
                    error={!!errors.challanNumber}
                    helperText={errors.challanNumber?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Source Yarn Lot"
                    select
                    SelectProps={{ native: true }}
                    {...register('yarnPurchaseId', { required: 'Required' })}
                    error={!!errors.yarnPurchaseId}
                    helperText={errors.yarnPurchaseId?.message as string}
                  >
                    <option value="">Select Yarn Lot</option>
                    {yarnData?.map((y: any) => (
                      <option key={y.id} value={y.id}>{y.lotNumber} - {y.yarnType}</option>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Fabric Type"
                    {...register('fabricType', { required: 'Required' })}
                    error={!!errors.fabricType}
                    helperText={errors.fabricType?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Color Name"
                    {...register('colorName')}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Fabric Weight (kg)"
                    type="number"
                    inputProps={{ step: '0.01' }}
                    {...register('weightKg', { required: 'Required' })}
                    error={!!errors.weightKg}
                    helperText={errors.weightKg?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Yarn Consumed (kg)"
                    type="number"
                    inputProps={{ step: '0.01' }}
                    {...register('yarnConsumptionKg', { required: 'Required' })}
                    error={!!errors.yarnConsumptionKg}
                    helperText={errors.yarnConsumptionKg?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Receipt Date"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    {...register('receiptDate', { required: 'Required' })}
                    error={!!errors.receiptDate}
                    helperText={errors.receiptDate?.message as string}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Notes"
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
                {selectedFabric ? 'Update' : 'Add'} Receipt
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Details Dialog */}
        <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Fabric Receipt Details</DialogTitle>
          <DialogContent>
            {selectedFabric && (
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Challan Number</Typography>
                  <Typography variant="body1" fontWeight="bold">{selectedFabric.challanNumber}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Fabric Type</Typography>
                  <Typography variant="body1">{selectedFabric.fabricType}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Divider />
                </Grid>
                {selectedFabric.yarnPurchase && (
                  <>
                    <Grid item xs={12}>
                      <Typography variant="caption" color="text.secondary">Source Yarn Lot</Typography>
                      <Box sx={{ mt: 1 }}>
                        <Chip 
                          icon={<LinkIcon />}
                          label={`${selectedFabric.yarnPurchase.lotNumber} - ${selectedFabric.yarnPurchase.yarnType}`}
                          color="success"
                          variant="outlined"
                        />
                      </Box>
                    </Grid>
                    <Grid item xs={12}>
                      <Divider />
                    </Grid>
                  </>
                )}
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Fabric Weight</Typography>
                  <Typography variant="body1">{selectedFabric.weightKg} kg</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Yarn Consumed</Typography>
                  <Typography variant="body1">{selectedFabric.yarnConsumptionKg} kg</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Color</Typography>
                  <Typography variant="body1">{selectedFabric.colorName || '-'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Receipt Date</Typography>
                  <Typography variant="body1">{new Date(selectedFabric.receiptDate).toLocaleDateString()}</Typography>
                </Grid>
                {selectedFabric.notes && (
                  <>
                    <Grid item xs={12}>
                      <Divider />
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="caption" color="text.secondary">Notes</Typography>
                      <Typography variant="body2">{selectedFabric.notes}</Typography>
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
