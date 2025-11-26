'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Card, CardContent, Chip, CircularProgress, IconButton, InputAdornment,
  TablePagination, Tooltip, FormControl, InputLabel, Select, MenuItem, Divider, Stack, Tabs, Tab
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
  CheckCircle as DeliveredIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm } from 'react-hook-form';

export default function ShipmentsPage() {
  const [open, setOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedShipment, setSelectedShipment] = useState<any>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterCourier, setFilterCourier] = useState('');
  const [tab, setTab] = useState(0);
  
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const status = tab === 0 ? 'PENDING' : tab === 1 ? 'IN_TRANSIT' : 'DELIVERED';

  const { data, isLoading } = useQuery({
    queryKey: ['shipments', page, rowsPerPage, searchQuery, dateFrom, dateTo, filterCourier, status],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        dateFrom,
        dateTo,
        courierService: filterCourier,
        status,
      });
      const response = await axios.get(`/shipments?${params}`);
      return response.data.data || { shipments: [], total: 0, stats: {} };
    },
  });

  const { data: salesOrders } = useQuery({
    queryKey: ['sales'],
    queryFn: async () => {
      const response = await axios.get('/sales');
      return response.data.data.salesOrders || [];
    },
  });

  const shipments = data?.shipments || [];
  const total = data?.total || 0;
  const stats = data?.stats || {};

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return axios.post('/shipments', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      setOpen(false);
      reset();
      alert('Shipment created successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to create'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: any) => {
      return axios.patch(`/shipments/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      setOpen(false);
      reset();
      alert('Shipment updated successfully!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return axios.delete(`/shipments/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      alert('Shipment deleted successfully!');
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: any) => {
      return axios.patch(`/shipments/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      alert('Shipment status updated!');
    },
  });

  const onSubmit = (formData: any) => {
    const data = {
      ...formData,
      estimatedWeight: parseFloat(formData.estimatedWeight || 0),
      shippingCost: parseFloat(formData.shippingCost || 0),
      numberOfBoxes: parseInt(formData.numberOfBoxes || 1),
    };
    
    if (selectedShipment) {
      updateMutation.mutate({ id: selectedShipment.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (item: any) => {
    setSelectedShipment(item);
    reset(item);
    setOpen(true);
  };

  const handleView = (item: any) => {
    setSelectedShipment(item);
    setDetailsOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this shipment?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleMarkDelivered = (id: string) => {
    if (confirm('Mark this shipment as delivered?')) {
      updateStatusMutation.mutate({ id, status: 'DELIVERED' });
    }
  };

  const handleExport = () => {
    const csvContent = [
      ['Tracking No', 'Sales Order', 'Courier', 'Weight (kg)', 'Boxes', 'Status', 'Shipment Date', 'Expected Delivery'],
      ...shipments.map((item: any) => [
        item.trackingNumber,
        item.salesOrder?.orderNumber || '',
        item.courierService || '',
        item.estimatedWeight || 0,
        item.numberOfBoxes || 0,
        item.status,
        new Date(item.shipmentDate).toLocaleDateString(),
        item.expectedDeliveryDate ? new Date(item.expectedDeliveryDate).toLocaleDateString() : ''
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shipments-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setFilterCourier('');
    setPage(0);
  };

  const courierServices = [...new Set(shipments.map((s: any) => s.courierService).filter(Boolean))];

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Shipments & Delivery Tracking
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Track shipments and delivery status with courier integration
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              startIcon={<ExportIcon />}
              onClick={handleExport}
              disabled={shipments.length === 0}
            >
              Export
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                setSelectedShipment(null);
                reset({});
                setOpen(true);
              }}
            >
              Create Shipment
            </Button>
          </Stack>
        </Box>

        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Shipments</Typography>
                <Typography variant="h4" color="primary">{stats.totalShipments || shipments.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">In Transit</Typography>
                <Typography variant="h4" color="warning.main">{stats.inTransit || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Delivered</Typography>
                <Typography variant="h4" color="success.main">{stats.delivered || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Pending</Typography>
                <Typography variant="h4" color="info.main">{stats.pending || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
          <Tab label="Pending" />
          <Tab label="In Transit" />
          <Tab label="Delivered" />
        </Tabs>

        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search tracking, order, customer..."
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
                  label="Courier Service"
                  value={filterCourier}
                  onChange={(e) => setFilterCourier(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <ShippingIcon fontSize="small" />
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
            {(searchQuery || dateFrom || dateTo || filterCourier) && (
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
                {filterCourier && (
                  <Chip 
                    label={`Courier: ${filterCourier}`} 
                    size="small" 
                    onDelete={() => setFilterCourier('')} 
                  />
                )}
                {tab !== 0 && (
                  <Chip 
                    label={`Status: ${tab === 1 ? 'In Transit' : 'Delivered'}`} 
                    size="small" 
                    color="info"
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
        ) : shipments.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Tracking No</strong></TableCell>
                    <TableCell><strong>Sales Order</strong></TableCell>
                    <TableCell><strong>Courier</strong></TableCell>
                    <TableCell align="right"><strong>Weight</strong></TableCell>
                    <TableCell align="right"><strong>Boxes</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Shipment Date</strong></TableCell>
                    <TableCell><strong>Expected Delivery</strong></TableCell>
                    <TableCell align="center"><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {shipments.map((item: any) => (
                    <TableRow key={item.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold" fontFamily="monospace">
                          {item.trackingNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {item.salesOrder ? (
                          <Chip label={item.salesOrder.orderNumber} size="small" color="primary" variant="outlined" />
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell>{item.courierService || '-'}</TableCell>
                      <TableCell align="right">{item.estimatedWeight || 0} kg</TableCell>
                      <TableCell align="right">{item.numberOfBoxes || 0}</TableCell>
                      <TableCell>
                        <Chip 
                          label={item.status || 'PENDING'} 
                          size="small" 
                          color={
                            item.status === 'DELIVERED' ? 'success' :
                            item.status === 'IN_TRANSIT' ? 'info' :
                            'warning'
                          }
                        />
                      </TableCell>
                      <TableCell>{new Date(item.shipmentDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        {item.expectedDeliveryDate ? (
                          new Date(item.expectedDeliveryDate).toLocaleDateString()
                        ) : (
                          <Typography variant="caption" color="text.secondary">-</Typography>
                        )}
                      </TableCell>
                      <TableCell align="center">
                        <Tooltip title="View Details">
                          <IconButton size="small" onClick={() => handleView(item)}>
                            <ViewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {item.status !== 'DELIVERED' && (
                          <Tooltip title="Mark as Delivered">
                            <IconButton 
                              size="small" 
                              onClick={() => handleMarkDelivered(item.id)} 
                              color="success"
                            >
                              <DeliveredIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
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
                  No shipments found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery || dateFrom || dateTo || filterCourier
                    ? 'Try adjusting your filters'
                    : 'Click "Create Shipment" to get started'}
                </Typography>
                {(searchQuery || dateFrom || dateTo || filterCourier) && (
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
            <DialogTitle>{selectedShipment ? 'Edit Shipment' : 'Create Shipment'}</DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Sales Order"
                    select
                    SelectProps={{ native: true }}
                    {...register('salesOrderId', { required: 'Sales order is required' })}
                    error={!!errors.salesOrderId}
                    helperText={errors.salesOrderId?.message as string}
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
                    label="Tracking Number"
                    {...register('trackingNumber', { required: 'Tracking number is required' })}
                    error={!!errors.trackingNumber}
                    helperText={errors.trackingNumber?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Courier Service"
                    {...register('courierService', { required: 'Courier service is required' })}
                    error={!!errors.courierService}
                    helperText={errors.courierService?.message as string}
                    placeholder="e.g., FedEx, DHL, Blue Dart"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Shipment Date"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    defaultValue={new Date().toISOString().split('T')[0]}
                    {...register('shipmentDate', { required: 'Date is required' })}
                    error={!!errors.shipmentDate}
                    helperText={errors.shipmentDate?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Expected Delivery Date"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    {...register('expectedDeliveryDate')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Estimated Weight (kg)"
                    type="number"
                    inputProps={{ step: '0.01' }}
                    {...register('estimatedWeight')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Shipping Cost (Rs)"
                    type="number"
                    inputProps={{ step: '0.01' }}
                    {...register('shippingCost')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Number of Boxes"
                    type="number"
                    defaultValue="1"
                    {...register('numberOfBoxes')}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Delivery Address"
                    multiline
                    rows={2}
                    {...register('deliveryAddress', { required: 'Address is required' })}
                    error={!!errors.deliveryAddress}
                    helperText={errors.deliveryAddress?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Contact Person"
                    {...register('contactPerson')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Contact Phone"
                    {...register('contactPhone')}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Special Instructions"
                    multiline
                    rows={2}
                    {...register('specialInstructions')}
                    placeholder="Fragile, Handle with care, etc."
                  />
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={createMutation.isPending || updateMutation.isPending}>
                {selectedShipment ? 'Update' : 'Create'} Shipment
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle>Shipment Details - {selectedShipment?.trackingNumber}</DialogTitle>
          <DialogContent>
            {selectedShipment && (
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Tracking Number</Typography>
                  <Typography variant="body1" fontWeight="bold" fontFamily="monospace">
                    {selectedShipment.trackingNumber}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Status</Typography>
                  <Chip label={selectedShipment.status || 'PENDING'} size="small" />
                </Grid>
                <Grid item xs={12}>
                  <Divider />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Courier Service</Typography>
                  <Typography variant="body1">{selectedShipment.courierService || '-'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Weight</Typography>
                  <Typography variant="body1">{selectedShipment.estimatedWeight || 0} kg</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Boxes</Typography>
                  <Typography variant="body1">{selectedShipment.numberOfBoxes || 0}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Shipping Cost</Typography>
                  <Typography variant="body1">Rs {selectedShipment.shippingCost || 0}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Shipment Date</Typography>
                  <Typography variant="body1">{new Date(selectedShipment.shipmentDate).toLocaleDateString()}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Expected Delivery</Typography>
                  <Typography variant="body1">
                    {selectedShipment.expectedDeliveryDate 
                      ? new Date(selectedShipment.expectedDeliveryDate).toLocaleDateString()
                      : '-'
                    }
                  </Typography>
                </Grid>
                {selectedShipment.deliveryAddress && (
                  <>
                    <Grid item xs={12}>
                      <Divider />
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="caption" color="text.secondary">Delivery Address</Typography>
                      <Typography variant="body2">{selectedShipment.deliveryAddress}</Typography>
                    </Grid>
                  </>
                )}
                {selectedShipment.contactPerson && (
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">Contact Person</Typography>
                    <Typography variant="body2">{selectedShipment.contactPerson}</Typography>
                  </Grid>
                )}
                {selectedShipment.contactPhone && (
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">Contact Phone</Typography>
                    <Typography variant="body2">{selectedShipment.contactPhone}</Typography>
                  </Grid>
                )}
                {selectedShipment.specialInstructions && (
                  <>
                    <Grid item xs={12}>
                      <Divider />
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="caption" color="text.secondary">Special Instructions</Typography>
                      <Typography variant="body2">{selectedShipment.specialInstructions}</Typography>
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
