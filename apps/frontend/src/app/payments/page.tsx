'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Card, CardContent, Chip, CircularProgress, IconButton, InputAdornment,
  TablePagination, Tooltip, FormControl, InputLabel, Select, MenuItem, Stack
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { 
  Add as AddIcon,
  Search as SearchIcon,
  GetApp as ExportIcon,
  Clear as ClearIcon,
  CalendarToday as CalendarIcon,
  Payment as PaymentIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm } from 'react-hook-form';

export default function PaymentsPage() {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterEntity, setFilterEntity] = useState('');
  const [filterPaymentMode, setFilterPaymentMode] = useState('');
  
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm();

  // Fetch payment entries (from ledger with PAYMENT type)
  const { data, isLoading } = useQuery({
    queryKey: ['payments', page, rowsPerPage, searchQuery, dateFrom, dateTo, filterEntity, filterPaymentMode],
    queryFn: async () => {
      const params = new URLSearchParams({
        entryType: 'PAYMENT',
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        startDate: dateFrom,
        endDate: dateTo,
        entityId: filterEntity,
      });
      const response = await axios.get(`/ledger?${params}`);
      const entries = response.data.data?.ledgerEntries || response.data.data?.entries || [];
      
      // Client-side filtering
      let filtered = entries;
      if (searchQuery) {
        filtered = filtered.filter((e: any) => 
          e.referenceNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.entity?.name?.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }
      if (filterPaymentMode) {
        filtered = filtered.filter((e: any) => e.paymentMode === filterPaymentMode);
      }
      
      return {
        payments: filtered.slice(page * rowsPerPage, (page + 1) * rowsPerPage),
        total: filtered.length,
      };
    },
  });

  const { data: entities } = useQuery({
    queryKey: ['entities'],
    queryFn: async () => {
      const response = await axios.get('/entities');
      return response.data.data.entities || [];
    },
  });

  const { data: bankAccounts } = useQuery({
    queryKey: ['bank-accounts'],
    queryFn: async () => {
      const response = await axios.get('/ledger/bank-accounts');
      return response.data.data.bankAccounts || [];
    },
  });

  const payments = data?.payments || [];
  const total = data?.total || 0;

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return axios.post('/ledger/transactions', { ...data, entryType: 'PAYMENT' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['ledger'] });
      queryClient.invalidateQueries({ queryKey: ['balances'] });
      setOpen(false);
      reset();
      alert('Payment recorded successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to create'));
    },
  });

  const onSubmit = (formData: any) => {
    const data = {
      ...formData,
      amount: parseFloat(formData.amount),
      entryType: 'PAYMENT',
      ...(formData.paymentMode === 'CHEQUE' && {
        chequeNumber: formData.chequeNumber,
        chequeDate: formData.chequeDate,
        chequeBankName: formData.chequeBankName,
        chequeStatus: formData.chequeStatus || 'PENDING',
      }),
    };
    createMutation.mutate(data);
  };

  const handleExport = () => {
    const csvContent = [
      ['Date', 'Ref No', 'Party', 'Description', 'Amount', 'Payment Mode', 'Bank/Cash', 'Cheque No', 'Status'],
      ...payments.map((payment: any) => [
        new Date(payment.date || payment.entryDate).toLocaleDateString(),
        payment.referenceNumber || payment.reference || '',
        payment.entity?.name || '',
        payment.description || '',
        payment.amount || payment.debitAmount || 0,
        payment.paymentMode || '',
        payment.bankAccount?.accountName || 'Cash',
        payment.chequeNumber || '',
        payment.chequeStatus || payment.status || ''
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payments-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setFilterEntity('');
    setFilterPaymentMode('');
    setPage(0);
  };

  // Calculate statistics
  const totalAmount = payments.reduce((sum: number, p: any) => 
    sum + parseFloat((p.amount || p.debitAmount || 0).toString()), 0);
  const totalPayments = payments.length;
  const cashPayments = payments.filter((p: any) => p.paymentMode === 'CASH').length;
  const bankPayments = payments.filter((p: any) => p.paymentMode === 'BANK').length;
  const chequePayments = payments.filter((p: any) => p.paymentMode === 'CHEQUE').length;

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Payments Management
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Quick payment vouchers and tracking
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              startIcon={<ExportIcon />}
              onClick={handleExport}
              disabled={payments.length === 0}
            >
              Export
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                reset({});
                setOpen(true);
              }}
            >
              Record Payment
            </Button>
          </Stack>
        </Box>

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Payments</Typography>
                <Typography variant="h4" color="primary">{totalPayments}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Amount</Typography>
                <Typography variant="h4" color="error.main">Rs {totalAmount.toFixed(2)}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Cash Payments</Typography>
                <Typography variant="h4" color="success.main">{cashPayments}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Bank/Cheque</Typography>
                <Typography variant="h4" color="info.main">{bankPayments + chequePayments}</Typography>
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
                  placeholder="Search ref no, description, party..."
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
                  <InputLabel>Entity</InputLabel>
                  <Select
                    value={filterEntity}
                    label="Entity"
                    onChange={(e) => setFilterEntity(e.target.value)}
                  >
                    <MenuItem value="">All Entities</MenuItem>
                    {entities?.map((e: any) => (
                      <MenuItem key={e.id} value={e.id}>{e.name}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Payment Mode</InputLabel>
                  <Select
                    value={filterPaymentMode}
                    label="Payment Mode"
                    onChange={(e) => setFilterPaymentMode(e.target.value)}
                  >
                    <MenuItem value="">All Modes</MenuItem>
                    <MenuItem value="CASH">Cash</MenuItem>
                    <MenuItem value="BANK">Bank</MenuItem>
                    <MenuItem value="CHEQUE">Cheque</MenuItem>
                    <MenuItem value="UPI">UPI</MenuItem>
                    <MenuItem value="CARD">Card</MenuItem>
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
            {(searchQuery || dateFrom || dateTo || filterEntity || filterPaymentMode) && (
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
                {filterEntity && (
                  <Chip 
                    label={`Entity: ${entities?.find((e: any) => e.id === filterEntity)?.name || filterEntity}`} 
                    size="small" 
                    onDelete={() => setFilterEntity('')} 
                  />
                )}
                {filterPaymentMode && (
                  <Chip 
                    label={`Mode: ${filterPaymentMode}`} 
                    size="small" 
                    onDelete={() => setFilterPaymentMode('')} 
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
        ) : payments.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell><strong>Ref No</strong></TableCell>
                    <TableCell><strong>Party</strong></TableCell>
                    <TableCell><strong>Description</strong></TableCell>
                    <TableCell align="right"><strong>Amount</strong></TableCell>
                    <TableCell><strong>Payment Mode</strong></TableCell>
                    <TableCell><strong>Bank/Cash</strong></TableCell>
                    <TableCell><strong>Cheque Details</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {payments.map((payment: any) => (
                    <TableRow key={payment.id} hover>
                      <TableCell>{new Date(payment.date || payment.entryDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {payment.referenceNumber || payment.reference || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>{payment.entity?.name || '-'}</TableCell>
                      <TableCell>{payment.description || '-'}</TableCell>
                      <TableCell align="right">
                        <Typography fontWeight="bold" color="error.main">
                          Rs {parseFloat((payment.amount || payment.debitAmount || 0).toString()).toFixed(2)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip label={payment.paymentMode || '-'} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell>{payment.bankAccount?.accountName || 'Cash'}</TableCell>
                      <TableCell>
                        {payment.paymentMode === 'CHEQUE' ? (
                          <Box>
                            <Typography variant="caption" display="block">
                              No: {payment.chequeNumber || '-'}
                            </Typography>
                            <Typography variant="caption" display="block">
                              Bank: {payment.chequeBankName || '-'}
                            </Typography>
                          </Box>
                        ) : '-'}
                      </TableCell>
                      <TableCell>
                        {payment.paymentMode === 'CHEQUE' ? (
                          <Chip 
                            label={payment.chequeStatus || 'PENDING'} 
                            size="small" 
                            color={payment.chequeStatus === 'CLEARED' ? 'success' : 'warning'}
                          />
                        ) : (
                          <Chip label={payment.status || 'COMPLETED'} size="small" color="success" />
                        )}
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
                  No payments found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery || dateFrom || dateTo || filterEntity || filterPaymentMode
                    ? 'Try adjusting your filters'
                    : 'No payments yet. Click "Record Payment" to get started.'}
                </Typography>
                {(searchQuery || dateFrom || dateTo || filterEntity || filterPaymentMode) && (
                  <Button variant="outlined" startIcon={<ClearIcon />} onClick={handleClearFilters}>
                    Clear Filters
                  </Button>
                )}
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Record Payment Dialog */}
        <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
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
                    label="Reference Number"
                    {...register('referenceNumber', { required: 'Required' })}
                    error={!!errors.referenceNumber}
                    helperText={errors.referenceNumber?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Party"
                    select
                    SelectProps={{ native: true }}
                    {...register('entityId')}
                  >
                    <option value="">Select Party (Optional)</option>
                    {entities?.map((e: any) => (
                      <option key={e.id} value={e.id}>{e.name} ({e.type})</option>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Amount"
                    type="number"
                    inputProps={{ step: '0.01' }}
                    {...register('amount', { required: 'Required' })}
                    error={!!errors.amount}
                    helperText={errors.amount?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Payment Mode"
                    select
                    SelectProps={{ native: true }}
                    {...register('paymentMode', { required: 'Required' })}
                    error={!!errors.paymentMode}
                    helperText={errors.paymentMode?.message as string}
                  >
                    <option value="">Select Mode</option>
                    <option value="CASH">Cash</option>
                    <option value="BANK">Bank Transfer</option>
                    <option value="CHEQUE">Cheque</option>
                    <option value="UPI">UPI</option>
                    <option value="CARD">Card</option>
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Bank Account"
                    select
                    SelectProps={{ native: true }}
                    {...register('bankAccountId')}
                    disabled={watch('paymentMode') === 'CASH'}
                  >
                    <option value="">Cash / Select Account</option>
                    {bankAccounts?.map((b: any) => (
                      <option key={b.id} value={b.id}>{b.accountName} - {b.accountNumber}</option>
                    ))}
                  </TextField>
                </Grid>
                {watch('paymentMode') === 'CHEQUE' && (
                  <>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Cheque Number"
                        {...register('chequeNumber', { required: 'Required for cheque' })}
                        error={!!errors.chequeNumber}
                        helperText={errors.chequeNumber?.message as string}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Cheque Date"
                        type="date"
                        InputLabelProps={{ shrink: true }}
                        {...register('chequeDate', { required: 'Required for cheque' })}
                        error={!!errors.chequeDate}
                        helperText={errors.chequeDate?.message as string}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Bank Name"
                        {...register('chequeBankName', { required: 'Required for cheque' })}
                        error={!!errors.chequeBankName}
                        helperText={errors.chequeBankName?.message as string}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Cheque Status"
                        select
                        SelectProps={{ native: true }}
                        defaultValue="PENDING"
                        {...register('chequeStatus')}
                      >
                        <option value="PENDING">Pending</option>
                        <option value="CLEARED">Cleared</option>
                        <option value="BOUNCED">Bounced</option>
                      </TextField>
                    </Grid>
                  </>
                )}
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Description"
                    multiline
                    rows={2}
                    {...register('description')}
                  />
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Recording...' : 'Record Payment'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      </Box>
    </DashboardLayout>
  );
}
