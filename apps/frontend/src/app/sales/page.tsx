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
  ShoppingCart as CartIcon,
  Delete as RemoveIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm, useFieldArray } from 'react-hook-form';

export default function SalesPage() {
  const [open, setOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterCustomer, setFilterCustomer] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPaymentStatus, setFilterPaymentStatus] = useState('');
  
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, control, formState: { errors } } = useForm({
    defaultValues: {
      items: [{ articleVariantId: '', quantity: 1, unitPrice: 0 }]
    }
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  // Fetch sales orders with filters
  const { data, isLoading } = useQuery({
    queryKey: ['sales', page, rowsPerPage, searchQuery, dateFrom, dateTo, filterCustomer, filterStatus, filterPaymentStatus],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        dateFrom,
        dateTo,
        customerId: filterCustomer,
        status: filterStatus,
        paymentStatus: filterPaymentStatus,
      });
      const response = await axios.get(`/sales?${params}`);
      return response.data.data || { salesOrders: [], total: 0, stats: {} };
    },
  });

  const { data: customers } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      const response = await axios.get('/entities?type=CUSTOMER');
      return response.data.data.entities || [];
    },
  });

  const { data: articles } = useQuery({
    queryKey: ['articles'],
    queryFn: async () => {
      const response = await axios.get('/articles');
      return response.data.data.articles || [];
    },
  });

  const salesOrders = data?.salesOrders || [];
  const total = data?.total || 0;
  const stats = data?.stats || {};

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return axios.post('/sales', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      setOpen(false);
      reset({ items: [{ articleVariantId: '', quantity: 1, unitPrice: 0 }] });
      alert('Sales order created successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to create'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: any) => {
      return axios.patch(`/sales/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      setOpen(false);
      reset();
      alert('Sales order updated successfully!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return axios.delete(`/sales/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      alert('Sales order deleted successfully!');
    },
  });

  const onSubmit = (formData: any) => {
    const data = {
      ...formData,
      items: formData.items.map((item: any) => ({
        ...item,
        quantity: parseInt(item.quantity),
        unitPrice: parseFloat(item.unitPrice),
      })),
    };
    
    if (selectedOrder) {
      updateMutation.mutate({ id: selectedOrder.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (order: any) => {
    setSelectedOrder(order);
    reset({
      ...order,
      items: order.items || [{ articleVariantId: '', quantity: 1, unitPrice: 0 }]
    });
    setOpen(true);
  };

  const handleView = (order: any) => {
    setSelectedOrder(order);
    setDetailsOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this sales order?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleExport = () => {
    const csvContent = [
      ['Order No', 'Customer', 'Date', 'Items', 'Total Amount', 'Discount', 'Net Amount', 'Status', 'Payment Status'],
      ...salesOrders.map((order: any) => [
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
    a.download = `sales-orders-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setFilterCustomer('');
    setFilterStatus('');
    setFilterPaymentStatus('');
    setPage(0);
  };

  // Calculate total from items
  const calculateTotal = (items: any[]) => {
    return items.reduce((sum, item) => {
      const qty = parseInt(item.quantity || 0);
      const price = parseFloat(item.unitPrice || 0);
      return sum + (qty * price);
    }, 0);
  };

  return (
    <DashboardLayout>
      <Box>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Sales Orders Management
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Create and manage customer orders with complete tracking
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              startIcon={<ExportIcon />}
              onClick={handleExport}
              disabled={salesOrders.length === 0}
            >
              Export
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                setSelectedOrder(null);
                reset({ items: [{ articleVariantId: '', quantity: 1, unitPrice: 0 }] });
                setOpen(true);
              }}
            >
              Create Order
            </Button>
          </Stack>
        </Box>

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Orders</Typography>
                <Typography variant="h4" color="primary">{stats.totalOrders || salesOrders.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Sales</Typography>
                <Typography variant="h4" color="success.main">Rs {stats.totalSales || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Pending Orders</Typography>
                <Typography variant="h4" color="warning.main">{stats.pendingOrders || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Unpaid Amount</Typography>
                <Typography variant="h4" color="error.main">Rs {stats.unpaidAmount || 0}</Typography>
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

              {/* Customer Filter */}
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

              {/* Status Filter */}
              <Grid item xs={12} md={1}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={filterStatus}
                    label="Status"
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <MenuItem value="">All</MenuItem>
                    <MenuItem value="PENDING">Pending</MenuItem>
                    <MenuItem value="PROCESSING">Processing</MenuItem>
                    <MenuItem value="COMPLETED">Completed</MenuItem>
                    <MenuItem value="CANCELLED">Cancelled</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {/* Payment Status Filter */}
              <Grid item xs={12} md={1}>
                <FormControl fullWidth size="small">
                  <InputLabel>Payment</InputLabel>
                  <Select
                    value={filterPaymentStatus}
                    label="Payment"
                    onChange={(e) => setFilterPaymentStatus(e.target.value)}
                  >
                    <MenuItem value="">All</MenuItem>
                    <MenuItem value="PENDING">Pending</MenuItem>
                    <MenuItem value="PARTIAL">Partial</MenuItem>
                    <MenuItem value="PAID">Paid</MenuItem>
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
            {(searchQuery || dateFrom || dateTo || filterCustomer || filterStatus || filterPaymentStatus) && (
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
                    label={`Customer: ${customers?.find((c: any) => c.id === filterCustomer)?.name}`} 
                    size="small" 
                    onDelete={() => setFilterCustomer('')} 
                  />
                )}
                {filterStatus && (
                  <Chip 
                    label={`Status: ${filterStatus}`} 
                    size="small" 
                    onDelete={() => setFilterStatus('')} 
                  />
                )}
                {filterPaymentStatus && (
                  <Chip 
                    label={`Payment: ${filterPaymentStatus}`} 
                    size="small" 
                    onDelete={() => setFilterPaymentStatus('')} 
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
        ) : salesOrders.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Order No</strong></TableCell>
                    <TableCell><strong>Customer</strong></TableCell>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell align="right"><strong>Items</strong></TableCell>
                    <TableCell align="right"><strong>Total Amount</strong></TableCell>
                    <TableCell align="right"><strong>Discount</strong></TableCell>
                    <TableCell align="right"><strong>Net Amount</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Payment</strong></TableCell>
                    <TableCell align="center"><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {salesOrders.map((order: any) => (
                    <TableRow key={order.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {order.orderNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>{order.customer?.name || '-'}</TableCell>
                      <TableCell>{new Date(order.orderDate).toLocaleDateString()}</TableCell>
                      <TableCell align="right">
                        <Chip label={order.items?.length || 0} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell align="right">Rs {order.totalAmount || 0}</TableCell>
                      <TableCell align="right">Rs {order.discountAmount || 0}</TableCell>
                      <TableCell align="right">
                        <Typography fontWeight="bold" color="success.main">
                          Rs {order.netAmount || 0}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={order.status || 'PENDING'} 
                          size="small" 
                          color={
                            order.status === 'COMPLETED' ? 'success' :
                            order.status === 'PROCESSING' ? 'info' :
                            order.status === 'CANCELLED' ? 'error' :
                            'warning'
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={order.paymentStatus || 'PENDING'} 
                          size="small" 
                          color={
                            order.paymentStatus === 'PAID' ? 'success' :
                            order.paymentStatus === 'PARTIAL' ? 'warning' :
                            'error'
                          }
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Tooltip title="View Details">
                          <IconButton size="small" onClick={() => handleView(order)}>
                            <ViewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Edit">
                          <IconButton size="small" onClick={() => handleEdit(order)} color="primary">
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton size="small" onClick={() => handleDelete(order.id)} color="error">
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
                  No sales orders found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery || dateFrom || dateTo || filterCustomer || filterStatus || filterPaymentStatus
                    ? 'Try adjusting your filters'
                    : 'Click "Create Order" to get started'}
                </Typography>
                {(searchQuery || dateFrom || dateTo || filterCustomer || filterStatus || filterPaymentStatus) && (
                  <Button variant="outlined" startIcon={<ClearIcon />} onClick={handleClearFilters}>
                    Clear Filters
                  </Button>
                )}
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Create/Edit Dialog */}
        <Dialog open={open} onClose={() => setOpen(false)} maxWidth="lg" fullWidth>
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogTitle>{selectedOrder ? 'Edit Sales Order' : 'Create Sales Order'}</DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Customer"
                    select
                    SelectProps={{ native: true }}
                    {...register('customerId', { required: 'Customer is required' })}
                    error={!!errors.customerId}
                    helperText={errors.customerId?.message as string}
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
                    label="Order Number"
                    {...register('orderNumber', { required: 'Order number is required' })}
                    error={!!errors.orderNumber}
                    helperText={errors.orderNumber?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Order Date"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    defaultValue={new Date().toISOString().split('T')[0]}
                    {...register('orderDate', { required: 'Date is required' })}
                    error={!!errors.orderDate}
                    helperText={errors.orderDate?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Discount Amount"
                    type="number"
                    inputProps={{ step: '0.01', min: '0' }}
                    defaultValue="0"
                    {...register('discountAmount')}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Divider sx={{ my: 2 }} />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="subtitle1" fontWeight="bold">
                      Order Items
                    </Typography>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<AddIcon />}
                      onClick={() => append({ articleVariantId: '', quantity: 1, unitPrice: 0 })}
                    >
                      Add Item
                    </Button>
                  </Box>
                </Grid>

                {fields.map((field, index) => (
                  <Grid item xs={12} key={field.id}>
                    <Card variant="outlined">
                      <CardContent>
                        <Grid container spacing={2} alignItems="center">
                          <Grid item xs={12} sm={5}>
                            <TextField
                              fullWidth
                              label="Article Variant"
                              select
                              SelectProps={{ native: true }}
                              {...register(`items.${index}.articleVariantId`, { required: 'Required' })}
                              error={!!errors.items?.[index]?.articleVariantId}
                            >
                              <option value="">Select Article</option>
                              {articles?.map((article: any) => 
                                article.articleVariants?.map((variant: any) => (
                                  <option key={variant.id} value={variant.id}>
                                    {article.articleName} - {variant.colorName} / {variant.sizeName} (SKU: {variant.sku})
                                  </option>
                                ))
                              )}
                            </TextField>
                          </Grid>
                          <Grid item xs={6} sm={3}>
                            <TextField
                              fullWidth
                              label="Quantity"
                              type="number"
                              {...register(`items.${index}.quantity`, { required: true, min: 1 })}
                              error={!!errors.items?.[index]?.quantity}
                            />
                          </Grid>
                          <Grid item xs={6} sm={3}>
                            <TextField
                              fullWidth
                              label="Unit Price (Rs)"
                              type="number"
                              inputProps={{ step: '0.01' }}
                              {...register(`items.${index}.unitPrice`, { required: true, min: 0 })}
                              error={!!errors.items?.[index]?.unitPrice}
                            />
                          </Grid>
                          <Grid item xs={12} sm={1}>
                            {fields.length > 1 && (
                              <IconButton onClick={() => remove(index)} color="error" size="small">
                                <RemoveIcon />
                              </IconButton>
                            )}
                          </Grid>
                        </Grid>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}

                <Grid item xs={12}>
                  <Divider sx={{ my: 2 }} />
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      Subtotal: Rs {calculateTotal(fields.map((_, i) => {
                        const qty = parseInt(control._formValues.items?.[i]?.quantity || 0);
                        const price = parseFloat(control._formValues.items?.[i]?.unitPrice || 0);
                        return { quantity: qty, unitPrice: price };
                      })).toFixed(2)}
                    </Typography>
                  </Box>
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
                {selectedOrder ? 'Update' : 'Create'} Order
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Details Dialog */}
        <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle>Sales Order Details - {selectedOrder?.orderNumber}</DialogTitle>
          <DialogContent>
            {selectedOrder && (
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Order Number</Typography>
                  <Typography variant="body1" fontWeight="bold">{selectedOrder.orderNumber}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Customer</Typography>
                  <Typography variant="body1">{selectedOrder.customer?.name || '-'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Order Date</Typography>
                  <Typography variant="body1">{new Date(selectedOrder.orderDate).toLocaleDateString()}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Status</Typography>
                  <Chip label={selectedOrder.status || 'PENDING'} size="small" />
                </Grid>
                <Grid item xs={12}>
                  <Divider />
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="subtitle2" gutterBottom>
                    Order Items ({selectedOrder.items?.length || 0})
                  </Typography>
                  {selectedOrder.items && selectedOrder.items.length > 0 ? (
                    <TableContainer component={Paper} variant="outlined">
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell><strong>Article</strong></TableCell>
                            <TableCell><strong>Variant</strong></TableCell>
                            <TableCell align="right"><strong>Quantity</strong></TableCell>
                            <TableCell align="right"><strong>Unit Price</strong></TableCell>
                            <TableCell align="right"><strong>Total</strong></TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {selectedOrder.items.map((item: any, idx: number) => (
                            <TableRow key={idx}>
                              <TableCell>{item.articleVariant?.article?.articleName || '-'}</TableCell>
                              <TableCell>
                                {item.articleVariant ? 
                                  `${item.articleVariant.colorName} / ${item.articleVariant.sizeName}` : 
                                  '-'
                                }
                              </TableCell>
                              <TableCell align="right">{item.quantity}</TableCell>
                              <TableCell align="right">Rs {item.unitPrice}</TableCell>
                              <TableCell align="right">
                                <Typography fontWeight="bold">
                                  Rs {(item.quantity * item.unitPrice).toFixed(2)}
                                </Typography>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  ) : (
                    <Typography variant="body2" color="text.secondary">No items</Typography>
                  )}
                </Grid>
                <Grid item xs={12}>
                  <Divider />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Total Amount</Typography>
                  <Typography variant="h6">Rs {selectedOrder.totalAmount || 0}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Discount</Typography>
                  <Typography variant="body1">Rs {selectedOrder.discountAmount || 0}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="caption" color="text.secondary">Net Amount</Typography>
                  <Typography variant="h5" fontWeight="bold" color="success.main">
                    Rs {selectedOrder.netAmount || 0}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Payment Status</Typography>
                  <Chip 
                    label={selectedOrder.paymentStatus || 'PENDING'} 
                    size="small" 
                    color={selectedOrder.paymentStatus === 'PAID' ? 'success' : 'warning'}
                  />
                </Grid>
                {selectedOrder.notes && (
                  <>
                    <Grid item xs={12}>
                      <Divider />
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="caption" color="text.secondary">Notes</Typography>
                      <Typography variant="body2">{selectedOrder.notes}</Typography>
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
