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
  LocalShipping as ShippingIcon,
  CheckCircle as CompleteIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm } from 'react-hook-form';

export default function DispatchPage() {
  const [open, setOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedDispatch, setSelectedDispatch] = useState<any>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCustomer, setFilterCustomer] = useState('');
  
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['dispatch', page, rowsPerPage, searchQuery, dateFrom, dateTo, filterStatus, filterCustomer],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        dateFrom,
        dateTo,
        status: filterStatus,
        customerId: filterCustomer,
      });
      const response = await axios.get(`/dispatch?${params}`);
      return response.data.data || { dispatchNotes: [], total: 0, stats: {} };
    },
  });

  const { data: salesOrders } = useQuery({
    queryKey: ['sales'],
    queryFn: async () => {
      const response = await axios.get('/sales');
      return response.data.data.salesOrders || [];
    },
  });

  const { data: customers } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      const response = await axios.get('/entities?type=CUSTOMER');
      return response.data.data.entities || [];
    },
  });

  const dispatchNotes = data?.dispatchNotes || [];
  const total = data?.total || 0;
  const stats = data?.stats || {};

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return axios.post('/dispatch', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dispatch'] });
      setOpen(false);
      reset();
      alert('Dispatch note created successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to create'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: any) => {
      return axios.patch(`/dispatch/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dispatch'] });
      setOpen(false);
      reset();
      alert('Dispatch note updated successfully!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return axios.delete(`/dispatch/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dispatch'] });
      alert('Dispatch note deleted successfully!');
    },
  });

  const onSubmit = (formData: any) => {
    const data = {
      ...formData,
      totalQuantity: parseInt(formData.totalQuantity || 0),
      totalBoxes: parseInt(formData.totalBoxes || 0),
    };
    
    if (selectedDispatch) {
      updateMutation.mutate({ id: selectedDispatch.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (item: any) => {
    setSelectedDispatch(item);
    reset(item);
    setOpen(true);
  };

  const handleView = (item: any) => {
    setSelectedDispatch(item);
    setDetailsOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this dispatch note?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleExport = () => {
    const csvContent = [
      ['Dispatch No', 'Sales Order', 'Customer', 'Total Quantity', 'Boxes', 'Status', 'Date'],
      ...dispatchNotes.map((item: any) => [
        item.dispatchNumber,
        item.salesOrder?.orderNumber || '',
        item.customer?.name || '',
        item.totalQuantity || 0,
        item.totalBoxes || 0,
        item.status,
        new Date(item.dispatchDate).toLocaleDateString()
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dispatch-notes-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setFilterStatus('');
    setFilterCustomer('');
    setPage(0);
  };

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Dispatch Department
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Track shipments and delivery management
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              startIcon={<ExportIcon />}
              onClick={handleExport}
              disabled={dispatchNotes.length === 0}
            >
              Export
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                setSelectedDispatch(null);
                reset({});
                setOpen(true);
              }}
            >
              Create Dispatch
            </Button>
          </Stack>
        </Box>

        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Dispatches</Typography>
                <Typography variant="h4" color="primary">{stats.totalDispatches || dispatchNotes.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Quantity</Typography>
                <Typography variant="h4" color="success.main">{stats.totalQuantity || 0} units</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Pending Dispatch</Typography>
                <Typography variant="h4" color="warning.main">{stats.pendingDispatch || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Dispatched</Typography>
                <Typography variant="h4" color="info.main">{stats.dispatched || 0}</Typography>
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
                  placeholder="Search dispatch, order, customer..."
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
                    <MenuItem value="READY">Ready</MenuItem>
                    <MenuItem value="DISPATCHED">Dispatched</MenuItem>
                    <MenuItem value="DELIVERED">Delivered</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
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
            {(searchQuery || dateFrom || dateTo || filterStatus || filterCustomer) && (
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

        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : dispatchNotes.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Dispatch No</strong></TableCell>
                    <TableCell><strong>Sales Order</strong></TableCell>
                    <TableCell><strong>Customer</strong></TableCell>
                    <TableCell align="right"><strong>Quantity</strong></TableCell>
                    <TableCell align="right"><strong>Boxes</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell align="center"><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {dispatchNotes.map((item: any) => (
                    <TableRow key={item.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {item.dispatchNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {item.salesOrder ? (
                          <Chip label={item.salesOrder.orderNumber} size="small" color="primary" variant="outlined" />
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell>{item.customer?.name || '-'}</TableCell>
                      <TableCell align="right">
                        <Typography fontWeight="bold" color="success.main">
                          {item.totalQuantity || 0}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">{item.totalBoxes || 0}</TableCell>
                      <TableCell>
                        <Chip 
                          label={item.status || 'PENDING'} 
                          size="small" 
                          color={
                            item.status === 'DELIVERED' ? 'success' :
                            item.status === 'DISPATCHED' ? 'info' :
                            item.status === 'READY' ? 'warning' :
                            'default'
                          }
                        />
                      </TableCell>
                      <TableCell>{new Date(item.dispatchDate).toLocaleDateString()}</TableCell>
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
                  No dispatch notes found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery || dateFrom || dateTo || filterStatus || filterCustomer
                    ? 'Try adjusting your filters'
                    : 'Click "Create Dispatch" to get started'}
                </Typography>
                {(searchQuery || dateFrom || dateTo || filterStatus || filterCustomer) && (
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
            <DialogTitle>{selectedDispatch ? 'Edit Dispatch Note' : 'Create Dispatch Note'}</DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Dispatch Number"
                    {...register('dispatchNumber', { required: 'Required' })}
                    error={!!errors.dispatchNumber}
                    helperText={errors.dispatchNumber?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Sales Order"
                    select
                    SelectProps={{ native: true }}
                    {...register('salesOrderId')}
                  >
                    <option value="">Select Sales Order</option>
                    {salesOrders?.map((order: any) => (
                      <option key={order.id} value={order.id}>
                        {order.orderNumber} - {order.customer?.name}
                      </option>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Customer"
                    select
                    SelectProps={{ native: true }}
                    {...register('customerId')}
                  >
                    <option value="">Select Customer</option>
                    {customers?.map((c: any) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Dispatch Date"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    defaultValue={new Date().toISOString().split('T')[0]}
                    {...register('dispatchDate', { required: 'Required' })}
                    error={!!errors.dispatchDate}
                    helperText={errors.dispatchDate?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Total Quantity"
                    type="number"
                    {...register('totalQuantity')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Total Boxes"
                    type="number"
                    {...register('totalBoxes')}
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
                    <option value="READY">Ready</option>
                    <option value="DISPATCHED">Dispatched</option>
                    <option value="DELIVERED">Delivered</option>
                  </TextField>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Delivery Address"
                    multiline
                    rows={2}
                    {...register('deliveryAddress')}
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
                {selectedDispatch ? 'Update' : 'Create'} Dispatch
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Dispatch Note Details</DialogTitle>
          <DialogContent>
            {selectedDispatch && (
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Dispatch Number</Typography>
                  <Typography variant="body1" fontWeight="bold">{selectedDispatch.dispatchNumber}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Status</Typography>
                  <Chip label={selectedDispatch.status || 'PENDING'} size="small" />
                </Grid>
                <Grid item xs={12}>
                  <Divider />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Total Quantity</Typography>
                  <Typography variant="body1" fontWeight="bold" color="success.main">
                    {selectedDispatch.totalQuantity || 0}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Total Boxes</Typography>
                  <Typography variant="body1">{selectedDispatch.totalBoxes || 0}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Customer</Typography>
                  <Typography variant="body1">{selectedDispatch.customer?.name || '-'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Dispatch Date</Typography>
                  <Typography variant="body1">{new Date(selectedDispatch.dispatchDate).toLocaleDateString()}</Typography>
                </Grid>
                {selectedDispatch.deliveryAddress && (
                  <>
                    <Grid item xs={12}>
                      <Divider />
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="caption" color="text.secondary">Delivery Address</Typography>
                      <Typography variant="body2">{selectedDispatch.deliveryAddress}</Typography>
                    </Grid>
                  </>
                )}
                {selectedDispatch.notes && (
                  <>
                    <Grid item xs={12}>
                      <Divider />
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="caption" color="text.secondary">Notes</Typography>
                      <Typography variant="body2">{selectedDispatch.notes}</Typography>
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
