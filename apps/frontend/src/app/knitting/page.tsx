'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Card, CardContent, Chip, CircularProgress, IconButton, InputAdornment,
  TablePagination, Tooltip, FormControl, InputLabel, Select, MenuItem, Divider, Stack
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
  Settings as MachineIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm } from 'react-hook-form';

export default function KnittingPage() {
  const [open, setOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedKnitting, setSelectedKnitting] = useState<any>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterMachine, setFilterMachine] = useState('');
  
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['knitting', page, rowsPerPage, searchQuery, dateFrom, dateTo, filterStatus, filterMachine],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        dateFrom,
        dateTo,
        status: filterStatus,
        machineId: filterMachine,
      });
      const response = await axios.get(`/knitting?${params}`);
      return response.data.data || { knittingBatches: [], total: 0, stats: {} };
    },
  });

  const knittingBatches = data?.knittingBatches || [];
  const total = data?.total || 0;
  const stats = data?.stats || {};

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return axios.post('/knitting', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knitting'] });
      setOpen(false);
      reset();
      alert('Knitting batch created successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to create'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: any) => {
      return axios.patch(`/knitting/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knitting'] });
      setOpen(false);
      reset();
      alert('Knitting batch updated successfully!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return axios.delete(`/knitting/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knitting'] });
      alert('Knitting batch deleted successfully!');
    },
  });

  const onSubmit = (formData: any) => {
    const data = {
      ...formData,
      yarnConsumed: parseFloat(formData.yarnConsumed || 0),
      fabricProduced: parseFloat(formData.fabricProduced || 0),
    };
    
    if (selectedKnitting) {
      updateMutation.mutate({ id: selectedKnitting.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (item: any) => {
    setSelectedKnitting(item);
    reset(item);
    setOpen(true);
  };

  const handleView = (item: any) => {
    setSelectedKnitting(item);
    setDetailsOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this knitting batch?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleExport = () => {
    const csvContent = [
      ['Batch No', 'Machine', 'Yarn Lot', 'Yarn Consumed (kg)', 'Fabric Produced (kg)', 'Status', 'Date'],
      ...knittingBatches.map((item: any) => [
        item.batchNumber,
        item.machineNumber || '',
        item.yarnLot || '',
        item.yarnConsumed || 0,
        item.fabricProduced || 0,
        item.status,
        new Date(item.date).toLocaleDateString()
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `knitting-batches-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setFilterStatus('');
    setFilterMachine('');
    setPage(0);
  };

  return (
    <DashboardLayout>
      <Box>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Knitting Department
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Track knitting production from yarn to fabric
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              startIcon={<ExportIcon />}
              onClick={handleExport}
              disabled={knittingBatches.length === 0}
            >
              Export
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                setSelectedKnitting(null);
                reset({});
                setOpen(true);
              }}
            >
              Create Batch
            </Button>
          </Stack>
        </Box>

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Batches</Typography>
                <Typography variant="h4" color="primary">{stats.totalBatches || knittingBatches.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Yarn Consumed</Typography>
                <Typography variant="h4" color="success.main">{stats.totalYarnConsumed || 0} kg</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Fabric Produced</Typography>
                <Typography variant="h4" color="info.main">{stats.totalFabricProduced || 0} kg</Typography>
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
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search batch, machine, yarn lot..."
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
              <Grid item xs={12} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={filterStatus}
                    label="Status"
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <MenuItem value="">All Status</MenuItem>
                    <MenuItem value="PENDING">Pending</MenuItem>
                    <MenuItem value="IN_PROGRESS">In Progress</MenuItem>
                    <MenuItem value="COMPLETED">Completed</MenuItem>
                    <MenuItem value="HOLD">On Hold</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  size="small"
                  label="Machine Number"
                  value={filterMachine}
                  onChange={(e) => setFilterMachine(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <MachineIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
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

            {/* Active Filters Display */}
            {(searchQuery || dateFrom || dateTo || filterStatus || filterMachine) && (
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
                {filterStatus && (
                  <Chip 
                    label={`Status: ${filterStatus}`} 
                    size="small" 
                    onDelete={() => setFilterStatus('')} 
                  />
                )}
                {filterMachine && (
                  <Chip 
                    label={`Machine: ${filterMachine}`} 
                    size="small" 
                    onDelete={() => setFilterMachine('')} 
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
        ) : knittingBatches.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Batch No</strong></TableCell>
                    <TableCell><strong>Machine</strong></TableCell>
                    <TableCell><strong>Yarn Lot</strong></TableCell>
                    <TableCell align="right"><strong>Yarn Consumed</strong></TableCell>
                    <TableCell align="right"><strong>Fabric Produced</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell align="center"><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {knittingBatches.map((item: any) => (
                    <TableRow key={item.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {item.batchNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>{item.machineNumber || '-'}</TableCell>
                      <TableCell>
                        {item.yarnLot ? (
                          <Chip label={item.yarnLot} size="small" color="primary" variant="outlined" />
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell align="right">{item.yarnConsumed || 0} kg</TableCell>
                      <TableCell align="right">
                        <Typography fontWeight="bold" color="success.main">
                          {item.fabricProduced || 0} kg
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={item.status || 'PENDING'} 
                          size="small" 
                          color={
                            item.status === 'COMPLETED' ? 'success' :
                            item.status === 'IN_PROGRESS' ? 'info' :
                            item.status === 'HOLD' ? 'warning' :
                            'default'
                          }
                        />
                      </TableCell>
                      <TableCell>{new Date(item.date).toLocaleDateString()}</TableCell>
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
                  No knitting batches found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery || dateFrom || dateTo || filterStatus || filterMachine
                    ? 'Try adjusting your filters'
                    : 'Click "Create Batch" to get started'}
                </Typography>
                {(searchQuery || dateFrom || dateTo || filterStatus || filterMachine) && (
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
            <DialogTitle>{selectedKnitting ? 'Edit Knitting Batch' : 'Create Knitting Batch'}</DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Batch Number"
                    {...register('batchNumber', { required: 'Required' })}
                    error={!!errors.batchNumber}
                    helperText={errors.batchNumber?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Machine Number"
                    {...register('machineNumber')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Yarn Lot"
                    {...register('yarnLot')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Date"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    defaultValue={new Date().toISOString().split('T')[0]}
                    {...register('date', { required: 'Required' })}
                    error={!!errors.date}
                    helperText={errors.date?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Yarn Consumed (kg)"
                    type="number"
                    inputProps={{ step: '0.01' }}
                    {...register('yarnConsumed')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Fabric Produced (kg)"
                    type="number"
                    inputProps={{ step: '0.01' }}
                    {...register('fabricProduced')}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Status"
                    select
                    SelectProps={{ native: true }}
                    defaultValue="PENDING"
                    {...register('status')}
                  >
                    <option value="PENDING">Pending</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="HOLD">On Hold</option>
                  </TextField>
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
                {selectedKnitting ? 'Update' : 'Create'} Batch
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Details Dialog */}
        <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Knitting Batch Details</DialogTitle>
          <DialogContent>
            {selectedKnitting && (
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Batch Number</Typography>
                  <Typography variant="body1" fontWeight="bold">{selectedKnitting.batchNumber}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Machine</Typography>
                  <Typography variant="body1">{selectedKnitting.machineNumber || '-'}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Divider />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Yarn Consumed</Typography>
                  <Typography variant="body1">{selectedKnitting.yarnConsumed || 0} kg</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Fabric Produced</Typography>
                  <Typography variant="body1" fontWeight="bold" color="success.main">
                    {selectedKnitting.fabricProduced || 0} kg
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Status</Typography>
                  <Chip label={selectedKnitting.status || 'PENDING'} size="small" />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Date</Typography>
                  <Typography variant="body1">{new Date(selectedKnitting.date).toLocaleDateString()}</Typography>
                </Grid>
                {selectedKnitting.notes && (
                  <>
                    <Grid item xs={12}>
                      <Divider />
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="caption" color="text.secondary">Notes</Typography>
                      <Typography variant="body2">{selectedKnitting.notes}</Typography>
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
