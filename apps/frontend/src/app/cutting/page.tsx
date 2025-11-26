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
  ContentCut as CutIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm } from 'react-hook-form';

export default function CuttingPage() {
  const [open, setOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedCutting, setSelectedCutting] = useState<any>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['cutting', page, rowsPerPage, searchQuery, dateFrom, dateTo, filterStatus],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        dateFrom,
        dateTo,
        status: filterStatus,
      });
      const response = await axios.get(`/cutting?${params}`);
      return response.data.data || { cuttingOrders: [], total: 0, stats: {} };
    },
  });

  const cuttingOrders = data?.cuttingOrders || [];
  const total = data?.total || 0;
  const stats = data?.stats || {};

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return axios.post('/cutting', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cutting'] });
      setOpen(false);
      reset();
      alert('Cutting order created successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to create'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: any) => {
      return axios.patch(`/cutting/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cutting'] });
      setOpen(false);
      reset();
      alert('Cutting order updated successfully!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return axios.delete(`/cutting/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cutting'] });
      alert('Cutting order deleted successfully!');
    },
  });

  const onSubmit = (formData: any) => {
    const data = {
      ...formData,
      fabricUsed: parseFloat(formData.fabricUsed || 0),
      piecesCut: parseInt(formData.piecesCut || 0),
      wastage: parseFloat(formData.wastage || 0),
    };
    
    if (selectedCutting) {
      updateMutation.mutate({ id: selectedCutting.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (item: any) => {
    setSelectedCutting(item);
    reset(item);
    setOpen(true);
  };

  const handleView = (item: any) => {
    setSelectedCutting(item);
    setDetailsOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this cutting order?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleExport = () => {
    const csvContent = [
      ['Order No', 'Article', 'Fabric Used (kg)', 'Pieces Cut', 'Wastage (kg)', 'Status', 'Date'],
      ...cuttingOrders.map((item: any) => [
        item.orderNumber,
        item.articleName || '',
        item.fabricUsed || 0,
        item.piecesCut || 0,
        item.wastage || 0,
        item.status,
        new Date(item.date).toLocaleDateString()
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cutting-orders-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setFilterStatus('');
    setPage(0);
  };

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Cutting Department
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Track fabric cutting and bundle creation
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              startIcon={<ExportIcon />}
              onClick={handleExport}
              disabled={cuttingOrders.length === 0}
            >
              Export
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                setSelectedCutting(null);
                reset({});
                setOpen(true);
              }}
            >
              Create Order
            </Button>
          </Stack>
        </Box>

        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Orders</Typography>
                <Typography variant="h4" color="primary">{stats.totalOrders || cuttingOrders.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Pieces Cut</Typography>
                <Typography variant="h4" color="success.main">{stats.totalPiecesCut || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Fabric Used</Typography>
                <Typography variant="h4" color="info.main">{stats.totalFabricUsed || 0} kg</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Wastage</Typography>
                <Typography variant="h4" color="error.main">{stats.totalWastage || 0} kg</Typography>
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
            {(searchQuery || dateFrom || dateTo || filterStatus) && (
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
              </Box>
            )}
          </CardContent>
        </Card>

        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : cuttingOrders.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Order No</strong></TableCell>
                    <TableCell><strong>Article</strong></TableCell>
                    <TableCell align="right"><strong>Fabric Used</strong></TableCell>
                    <TableCell align="right"><strong>Pieces Cut</strong></TableCell>
                    <TableCell align="right"><strong>Wastage</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell align="center"><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {cuttingOrders.map((item: any) => (
                    <TableRow key={item.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {item.orderNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>{item.articleName || '-'}</TableCell>
                      <TableCell align="right">{item.fabricUsed || 0} kg</TableCell>
                      <TableCell align="right">
                        <Typography fontWeight="bold" color="success.main">
                          {item.piecesCut || 0}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography color="error.main">
                          {item.wastage || 0} kg
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={item.status || 'PENDING'} 
                          size="small" 
                          color={
                            item.status === 'COMPLETED' ? 'success' :
                            item.status === 'IN_PROGRESS' ? 'info' :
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
                  No cutting orders found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery || dateFrom || dateTo || filterStatus
                    ? 'Try adjusting your filters'
                    : 'Click "Create Order" to get started'}
                </Typography>
                {(searchQuery || dateFrom || dateTo || filterStatus) && (
                  <Button variant="outlined" startIcon={<ClearIcon />} onClick={handleClearFilters}>
                    Clear Filters
                  </Button>
                )}
              </Box>
            </CardContent>
          </Card>
        )}

        <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogTitle>{selectedCutting ? 'Edit Cutting Order' : 'Create Cutting Order'}</DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Order Number"
                    {...register('orderNumber', { required: 'Required' })}
                    error={!!errors.orderNumber}
                    helperText={errors.orderNumber?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Article Name"
                    {...register('articleName')}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Fabric Used (kg)"
                    type="number"
                    inputProps={{ step: '0.01' }}
                    {...register('fabricUsed')}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Pieces Cut"
                    type="number"
                    {...register('piecesCut')}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Wastage (kg)"
                    type="number"
                    inputProps={{ step: '0.01' }}
                    {...register('wastage')}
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
                    label="Status"
                    select
                    SelectProps={{ native: true }}
                    defaultValue="PENDING"
                    {...register('status')}
                  >
                    <option value="PENDING">Pending</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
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
                {selectedCutting ? 'Update' : 'Create'} Order
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Cutting Order Details</DialogTitle>
          <DialogContent>
            {selectedCutting && (
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Order Number</Typography>
                  <Typography variant="body1" fontWeight="bold">{selectedCutting.orderNumber}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Status</Typography>
                  <Chip label={selectedCutting.status || 'PENDING'} size="small" />
                </Grid>
                <Grid item xs={12}>
                  <Divider />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Fabric Used</Typography>
                  <Typography variant="body1">{selectedCutting.fabricUsed || 0} kg</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Pieces Cut</Typography>
                  <Typography variant="body1" fontWeight="bold" color="success.main">
                    {selectedCutting.piecesCut || 0}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Wastage</Typography>
                  <Typography variant="body1" color="error.main">
                    {selectedCutting.wastage || 0} kg
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Date</Typography>
                  <Typography variant="body1">{new Date(selectedCutting.date).toLocaleDateString()}</Typography>
                </Grid>
                {selectedCutting.notes && (
                  <>
                    <Grid item xs={12}>
                      <Divider />
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="caption" color="text.secondary">Notes</Typography>
                      <Typography variant="body2">{selectedCutting.notes}</Typography>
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
