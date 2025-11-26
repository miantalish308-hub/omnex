'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Card, CardContent, Chip, CircularProgress, Tabs, Tab, Collapse,
  IconButton, InputAdornment, TablePagination, Tooltip, FormControl, InputLabel, 
  Select, MenuItem, Stack
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { 
  Add as AddIcon, 
  Search as SearchIcon,
  GetApp as ExportIcon,
  Clear as ClearIcon,
  CalendarToday as CalendarIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm, Controller } from 'react-hook-form';

export default function LedgerPage() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterEntity, setFilterEntity] = useState('');
  const [filterPaymentMode, setFilterPaymentMode] = useState('');
  
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, setValue, watch, control, formState: { errors } } = useForm();

  const entryType = tab === 0 ? 'PAYMENT' : tab === 1 ? 'RECEIPT' : 'JOURNAL';
  const paymentMode = watch('paymentMode');

  // Fetch ledger entries with filters
  const { data, isLoading } = useQuery({
    queryKey: ['ledger', entryType, page, rowsPerPage, searchQuery, dateFrom, dateTo, filterEntity, filterPaymentMode],
    queryFn: async () => {
      const params = new URLSearchParams({
        entryType,
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        startDate: dateFrom,
        endDate: dateTo,
        entityId: filterEntity,
      });
      const response = await axios.get(`/ledger?${params}`);
      const entries = response.data.data?.ledgerEntries || response.data.data?.entries || [];
      
      // Client-side filtering for search and payment mode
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
        entries: filtered.slice(page * rowsPerPage, (page + 1) * rowsPerPage),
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

  // Fetch current balances
  const { data: balances } = useQuery({
    queryKey: ['balances'],
    queryFn: async () => {
      const response = await axios.get('/ledger/balances');
      return response.data.data || { totalCash: 0, totalBank: 0, totalBalance: 0 };
    },
  });

  const entries = data?.entries || [];
  const total = data?.total || 0;

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return axios.post('/ledger/transactions', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ledger'] });
      queryClient.invalidateQueries({ queryKey: ['balances'] });
      queryClient.invalidateQueries({ queryKey: ['cheques'] });
      setOpen(false);
      reset();
      alert('Transaction recorded successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to create'));
    },
  });

  const onSubmit = (formData: any) => {
    const data = {
      ...formData,
      amount: parseFloat(formData.amount),
      // Include cheque details if payment mode is CHEQUE
      ...(formData.paymentMode === 'CHEQUE' && {
        chequeNumber: formData.chequeNumber,
        chequeDate: formData.chequeDate,
        chequeBankName: formData.chequeBankName,
        chequeStatus: formData.chequeStatus || 'PENDING',
      }),
    };
    createMutation.mutate(data);
  };

  const handleOpenDialog = () => {
    setValue('entryType', entryType);
    setOpen(true);
  };

  const handleExport = () => {
    const csvContent = [
      ['Date', 'Type', 'Ref No', 'Party', 'Description', 'Amount', 'Payment Mode', 'Bank/Cash', 'Cheque No', 'Status'],
      ...entries.map((entry: any) => [
        new Date(entry.date || entry.entryDate).toLocaleDateString(),
        entry.entryType || '',
        entry.referenceNumber || entry.reference || '',
        entry.entity?.name || '',
        entry.description || '',
        entry.amount || entry.debitAmount || entry.creditAmount || 0,
        entry.paymentMode || '',
        entry.bankAccount?.accountName || 'Cash',
        entry.chequeNumber || '',
        entry.chequeStatus || entry.status || ''
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledger-${entryType.toLowerCase()}-${new Date().toISOString().split('T')[0]}.csv`;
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
  const totalAmount = entries.reduce((sum: number, e: any) => 
    sum + parseFloat((e.amount || e.debitAmount || e.creditAmount || 0).toString()), 0);
  const totalEntries = entries.length;
  const pendingCheques = entries.filter((e: any) => 
    e.paymentMode === 'CHEQUE' && e.chequeStatus === 'PENDING').length;

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Ledger & Accounts
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Complete bank, cash, and cheque management
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              startIcon={<ExportIcon />}
              onClick={handleExport}
              disabled={entries.length === 0}
            >
              Export
            </Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenDialog}>
              Record Transaction
            </Button>
          </Stack>
        </Box>

        {/* Balance Cards */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card sx={{ bgcolor: 'success.light' }}>
              <CardContent>
                <Typography variant="caption" color="success.dark">
                  Total Cash Balance
                </Typography>
                <Typography variant="h4" fontWeight="bold" color="success.dark">
                  Rs {balances?.totalCash?.toFixed(2) || '0.00'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card sx={{ bgcolor: 'info.light' }}>
              <CardContent>
                <Typography variant="caption" color="info.dark">
                  Total Bank Balance
                </Typography>
                <Typography variant="h4" fontWeight="bold" color="info.dark">
                  Rs {balances?.totalBank?.toFixed(2) || '0.00'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card sx={{ bgcolor: 'primary.light' }}>
              <CardContent>
                <Typography variant="caption" color="primary.dark">
                  Overall Balance
                </Typography>
                <Typography variant="h4" fontWeight="bold" color="primary.dark">
                  Rs {balances?.totalBalance?.toFixed(2) || '0.00'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">
                  Total Transactions
                </Typography>
                <Typography variant="h4" color="warning.main">
                  {totalEntries}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Rs {totalAmount.toFixed(2)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Tabs value={tab} onChange={(_, v) => { setTab(v); setPage(0); }} sx={{ mb: 3 }}>
          <Tab label="Payments" />
          <Tab label="Receipts" />
          <Tab label="Journal Entries" />
        </Tabs>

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

        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : entries.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell><strong>Type</strong></TableCell>
                    <TableCell><strong>Ref No</strong></TableCell>
                    <TableCell><strong>Party</strong></TableCell>
                    <TableCell><strong>Description</strong></TableCell>
                    <TableCell align="right"><strong>Amount</strong></TableCell>
                    <TableCell><strong>Mode</strong></TableCell>
                    <TableCell><strong>Bank/Cash</strong></TableCell>
                    <TableCell><strong>Cheque Details</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {entries.map((entry: any) => (
                    <TableRow key={entry.id} hover>
                      <TableCell>{new Date(entry.date || entry.entryDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Chip label={entry.entryType} size="small" 
                          color={entry.entryType === 'RECEIPT' ? 'success' : entry.entryType === 'PAYMENT' ? 'error' : 'default'} />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {entry.referenceNumber || entry.reference || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>{entry.entity?.name || '-'}</TableCell>
                      <TableCell>{entry.description || '-'}</TableCell>
                      <TableCell align="right">
                        <Typography fontWeight="bold" color={
                          entry.entryType === 'RECEIPT' ? 'success.main' : 'error.main'
                        }>
                          {entry.entryType === 'PAYMENT' ? '-' : '+'}Rs {parseFloat((entry.amount || entry.debitAmount || entry.creditAmount || 0).toString()).toFixed(2)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip label={entry.paymentMode || '-'} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell>
                        {entry.bankAccount?.accountName || 'Cash'}
                      </TableCell>
                      <TableCell>
                        {entry.paymentMode === 'CHEQUE' ? (
                          <Box>
                            <Typography variant="caption" display="block">
                              No: {entry.chequeNumber || '-'}
                            </Typography>
                            <Typography variant="caption" display="block">
                              Bank: {entry.chequeBankName || '-'}
                            </Typography>
                            <Typography variant="caption" display="block">
                              Date: {entry.chequeDate ? new Date(entry.chequeDate).toLocaleDateString() : '-'}
                            </Typography>
                          </Box>
                        ) : '-'}
                      </TableCell>
                      <TableCell>
                        {entry.paymentMode === 'CHEQUE' ? (
                          <Chip 
                            label={entry.chequeStatus || 'PENDING'} 
                            size="small" 
                            color={entry.chequeStatus === 'CLEARED' ? 'success' : 'warning'}
                          />
                        ) : (
                          <Chip label={entry.status || 'COMPLETED'} size="small" 
                            color={entry.status === 'COMPLETED' ? 'success' : 'warning'} />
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
                  No transactions found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery || dateFrom || dateTo || filterEntity || filterPaymentMode
                    ? 'Try adjusting your filters'
                    : 'No transactions yet. Click "Record Transaction" to get started.'}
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

        {/* Enhanced Transaction Dialog with Cheque Support */}
        <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogTitle>
              Record {entryType === 'PAYMENT' ? 'Payment' : entryType === 'RECEIPT' ? 'Receipt' : 'Journal Entry'}
            </DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <input type="hidden" {...register('entryType')} />
                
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
                    disabled={paymentMode === 'CASH'}
                  >
                    <option value="">Cash / Select Account</option>
                    {bankAccounts?.map((b: any) => (
                      <option key={b.id} value={b.id}>{b.accountName} - {b.accountNumber}</option>
                    ))}
                  </TextField>
                </Grid>

                {/* Cheque Details Section - Shows when CHEQUE is selected */}
                <Collapse in={paymentMode === 'CHEQUE'} sx={{ width: '100%' }}>
                  <Grid container spacing={2} sx={{ px: 2, mt: 1 }}>
                    <Grid item xs={12}>
                      <Card variant="outlined" sx={{ bgcolor: 'info.lighter', p: 2 }}>
                        <Typography variant="subtitle2" gutterBottom color="info.dark">
                          📋 Cheque Details
                        </Typography>
                        <Grid container spacing={2}>
                          <Grid item xs={12} sm={6}>
                            <TextField
                              fullWidth
                              label="Cheque Number"
                              {...register('chequeNumber', { 
                                required: paymentMode === 'CHEQUE' ? 'Required for cheque' : false 
                              })}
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
                              {...register('chequeDate', { 
                                required: paymentMode === 'CHEQUE' ? 'Required for cheque' : false 
                              })}
                              error={!!errors.chequeDate}
                              helperText={errors.chequeDate?.message as string}
                            />
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <TextField
                              fullWidth
                              label="Bank Name"
                              {...register('chequeBankName', { 
                                required: paymentMode === 'CHEQUE' ? 'Required for cheque' : false 
                              })}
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
                              <option value="CANCELLED">Cancelled</option>
                            </TextField>
                          </Grid>
                        </Grid>
                      </Card>
                    </Grid>
                  </Grid>
                </Collapse>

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
                {createMutation.isPending ? 'Recording...' : 'Record Transaction'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      </Box>
    </DashboardLayout>
  );
}
