'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Card, CardContent, Chip, CircularProgress, Tabs, Tab, IconButton,
  InputAdornment, TablePagination, Tooltip, FormControl, InputLabel, Select, MenuItem, Stack
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { 
  Add as AddIcon, 
  CheckCircle as ClearIcon, 
  Cancel as BounceIcon, 
  Edit as EditIcon,
  Search as SearchIcon,
  GetApp as ExportIcon,
  Clear as ClearFilterIcon,
  CalendarToday as CalendarIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm } from 'react-hook-form';

export default function ChequesPage() {
  const [open, setOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [selectedCheque, setSelectedCheque] = useState<any>(null);
  const [tab, setTab] = useState(0);
  const [statusTab, setStatusTab] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterEntity, setFilterEntity] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm();
  const { register: registerStatus, handleSubmit: handleSubmitStatus, setValue: setStatusValue } = useForm();

  const chequeType = tab === 0 ? 'ISSUED' : 'RECEIVED';
  const status = statusTab === 0 ? '' : statusTab === 1 ? 'CLEARED' : statusTab === 2 ? 'BOUNCED' : 'PENDING';

  const { data, isLoading } = useQuery({
    queryKey: ['cheques', chequeType, status, page, rowsPerPage, searchQuery, dateFrom, dateTo, filterEntity, filterStatus],
    queryFn: async () => {
      const params = new URLSearchParams({
        type: chequeType,
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        dateFrom,
        dateTo,
        entityId: filterEntity,
        status: filterStatus || status,
      });
      const response = await axios.get(`/cheques?${params}`);
      const cheques = response.data.data?.cheques || [];
      
      // Client-side filtering
      let filtered = cheques;
      if (searchQuery) {
        filtered = filtered.filter((c: any) => 
          c.chequeNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.entity?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.bankName?.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }
      if (filterStatus && !status) {
        filtered = filtered.filter((c: any) => c.status === filterStatus);
      }
      
      return {
        cheques: filtered.slice(page * rowsPerPage, (page + 1) * rowsPerPage),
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

  // Get summary stats
  const { data: stats } = useQuery({
    queryKey: ['cheque-stats'],
    queryFn: async () => {
      const response = await axios.get('/cheques/stats');
      return response.data.data || {
        totalPending: 0,
        totalCleared: 0,
        totalBounced: 0,
        pendingAmount: 0,
        clearedAmount: 0,
      };
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return axios.post('/cheques', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cheques'] });
      queryClient.invalidateQueries({ queryKey: ['cheque-stats'] });
      queryClient.invalidateQueries({ queryKey: ['ledger'] });
      setOpen(false);
      reset();
      alert('Cheque recorded successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to create'));
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, clearanceDate }: any) => {
      return axios.patch(`/cheques/${id}/status`, { status, clearanceDate });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cheques'] });
      queryClient.invalidateQueries({ queryKey: ['cheque-stats'] });
      queryClient.invalidateQueries({ queryKey: ['ledger'] });
      queryClient.invalidateQueries({ queryKey: ['balances'] });
      setStatusOpen(false);
      alert('Cheque status updated successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to update'));
    },
  });

  const onSubmit = (formData: any) => {
    const data = {
      ...formData,
      amount: parseFloat(formData.amount),
      type: chequeType,
    };
    createMutation.mutate(data);
  };

  const handleUpdateStatus = (formData: any) => {
    updateStatusMutation.mutate({
      id: selectedCheque.id,
      status: formData.status,
      clearanceDate: formData.clearanceDate,
    });
  };

  const openStatusDialog = (cheque: any) => {
    setSelectedCheque(cheque);
    setStatusValue('status', cheque.status);
    setStatusValue('clearanceDate', cheque.clearanceDate || new Date().toISOString().split('T')[0]);
    setStatusOpen(true);
  };

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Cheque Management
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Track issued and received cheques with status updates
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              startIcon={<ExportIcon />}
              onClick={() => {
                const cheques = data?.cheques || [];
                const csvContent = [
                  ['Cheque No', 'Date', 'Party', 'Bank Name', 'Amount', 'Status', 'Clearance Date', 'Account'],
                  ...cheques.map((c: any) => [
                    c.chequeNumber,
                    new Date(c.chequeDate).toLocaleDateString(),
                    c.entity?.name || '',
                    c.bankName,
                    c.amount,
                    c.status,
                    c.clearanceDate ? new Date(c.clearanceDate).toLocaleDateString() : '',
                    c.bankAccount?.accountName || ''
                  ])
                ].map(row => row.join(',')).join('\n');
                const blob = new Blob([csvContent], { type: 'text/csv' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `cheques-${chequeType.toLowerCase()}-${new Date().toISOString().split('T')[0]}.csv`;
                a.click();
              }}
              disabled={(data?.cheques || []).length === 0}
            >
              Export
            </Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
              Add Cheque
            </Button>
          </Stack>
        </Box>

        {/* Summary Cards */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={6} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">
                  Pending Cheques
                </Typography>
                <Typography variant="h4" color="warning.main">
                  {stats?.totalPending || 0}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Rs {stats?.pendingAmount?.toFixed(2) || '0.00'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">
                  Cleared Cheques
                </Typography>
                <Typography variant="h4" color="success.main">
                  {stats?.totalCleared || 0}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Rs {stats?.clearedAmount?.toFixed(2) || '0.00'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">
                  Bounced Cheques
                </Typography>
                <Typography variant="h4" color="error.main">
                  {stats?.totalBounced || 0}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Action Required
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">
                  Post-Dated Cheques
                </Typography>
                <Typography variant="h4" color="info.main">
                  {(data?.cheques || []).filter((c: any) => new Date(c.chequeDate) > new Date()).length || 0}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Upcoming
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Tabs value={tab} onChange={(_, v) => { setTab(v); setPage(0); }} sx={{ mb: 3 }}>
          <Tab label="Issued Cheques" />
          <Tab label="Received Cheques" />
        </Tabs>

        {/* Filters & Search */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search cheque no, party, bank..."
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
                          <ClearFilterIcon fontSize="small" />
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
                    <MenuItem value="CLEARED">Cleared</MenuItem>
                    <MenuItem value="BOUNCED">Bounced</MenuItem>
                    <MenuItem value="CANCELLED">Cancelled</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Party</InputLabel>
                  <Select
                    value={filterEntity}
                    label="Party"
                    onChange={(e) => setFilterEntity(e.target.value)}
                  >
                    <MenuItem value="">All Parties</MenuItem>
                    {entities?.map((e: any) => (
                      <MenuItem key={e.id} value={e.id}>{e.name}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={1}>
                <Tooltip title="Clear all filters">
                  <IconButton onClick={() => {
                    setSearchQuery('');
                    setDateFrom('');
                    setDateTo('');
                    setFilterEntity('');
                    setFilterStatus('');
                    setPage(0);
                  }} color="error">
                    <ClearFilterIcon />
                  </IconButton>
                </Tooltip>
              </Grid>
            </Grid>

            {/* Active Filters Display */}
            {(searchQuery || dateFrom || dateTo || filterEntity || filterStatus) && (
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
                {filterEntity && (
                  <Chip 
                    label={`Party: ${entities?.find((e: any) => e.id === filterEntity)?.name || filterEntity}`} 
                    size="small" 
                    onDelete={() => setFilterEntity('')} 
                  />
                )}
                <Chip 
                  label={`Type: ${chequeType}`} 
                  size="small" 
                  color="info"
                />
              </Box>
            )}
          </CardContent>
        </Card>

        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : (data?.cheques || []).length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Cheque No</strong></TableCell>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell><strong>Party</strong></TableCell>
                    <TableCell><strong>Bank Name</strong></TableCell>
                    <TableCell align="right"><strong>Amount</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Clearance Date</strong></TableCell>
                    <TableCell><strong>Account</strong></TableCell>
                    <TableCell align="center"><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(data?.cheques || []).map((cheque: any) => {
                  const isPostDated = new Date(cheque.chequeDate) > new Date();
                  return (
                    <TableRow key={cheque.id}>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold" fontFamily="monospace">
                          {cheque.chequeNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {new Date(cheque.chequeDate).toLocaleDateString()}
                        </Typography>
                        {isPostDated && (
                          <Chip label="PDC" size="small" color="info" sx={{ ml: 1 }} />
                        )}
                      </TableCell>
                      <TableCell>{cheque.entity?.name || '-'}</TableCell>
                      <TableCell>{cheque.bankName}</TableCell>
                      <TableCell align="right">
                        <Typography fontWeight="bold">Rs {cheque.amount}</Typography>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={cheque.status} 
                          size="small" 
                          color={
                            cheque.status === 'CLEARED' ? 'success' :
                            cheque.status === 'BOUNCED' ? 'error' :
                            cheque.status === 'CANCELLED' ? 'default' :
                            'warning'
                          }
                        />
                      </TableCell>
                      <TableCell>
                        {cheque.clearanceDate 
                          ? new Date(cheque.clearanceDate).toLocaleDateString()
                          : '-'
                        }
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption">
                          {cheque.bankAccount?.accountName || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          onClick={() => openStatusDialog(cheque)}
                          disabled={cheque.status === 'CLEARED' || cheque.status === 'CANCELLED'}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                        {cheque.status === 'PENDING' && (
                          <>
                            <IconButton
                              size="small"
                              color="success"
                              onClick={() => {
                                setSelectedCheque(cheque);
                                updateStatusMutation.mutate({
                                  id: cheque.id,
                                  status: 'CLEARED',
                                  clearanceDate: new Date().toISOString().split('T')[0],
                                });
                              }}
                            >
                              <ClearIcon fontSize="small" />
                            </IconButton>
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => {
                                setSelectedCheque(cheque);
                                updateStatusMutation.mutate({
                                  id: cheque.id,
                                  status: 'BOUNCED',
                                  clearanceDate: null,
                                });
                              }}
                            >
                              <BounceIcon fontSize="small" />
                            </IconButton>
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              component="div"
              count={data?.total || 0}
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
                  No cheques found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery || dateFrom || dateTo || filterEntity || filterStatus
                    ? 'Try adjusting your filters'
                    : 'No cheques yet. Click "Add Cheque" to get started.'}
                </Typography>
                {(searchQuery || dateFrom || dateTo || filterEntity || filterStatus) && (
                  <Button variant="outlined" startIcon={<ClearFilterIcon />} onClick={() => {
                    setSearchQuery('');
                    setDateFrom('');
                    setDateTo('');
                    setFilterEntity('');
                    setFilterStatus('');
                    setPage(0);
                  }}>
                    Clear Filters
                  </Button>
                )}
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Add Cheque Dialog */}
        <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogTitle>Add Cheque - {chequeType === 'ISSUED' ? 'Payment' : 'Receipt'}</DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Cheque Number"
                    {...register('chequeNumber', { required: 'Required' })}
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
                    {...register('chequeDate', { required: 'Required' })}
                    error={!!errors.chequeDate}
                    helperText={errors.chequeDate?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Bank Name"
                    {...register('bankName', { required: 'Required' })}
                    error={!!errors.bankName}
                    helperText={errors.bankName?.message as string}
                  />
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
                <Grid item xs={12}>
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
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Bank Account"
                    select
                    SelectProps={{ native: true }}
                    {...register('bankAccountId')}
                  >
                    <option value="">Select Account</option>
                    {bankAccounts?.map((b: any) => (
                      <option key={b.id} value={b.id}>{b.accountName} - {b.accountNumber}</option>
                    ))}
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
              <Button type="submit" variant="contained" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Adding...' : 'Add Cheque'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Update Status Dialog */}
        <Dialog open={statusOpen} onClose={() => setStatusOpen(false)} maxWidth="xs" fullWidth>
          <form onSubmit={handleSubmitStatus(handleUpdateStatus)}>
            <DialogTitle>Update Cheque Status</DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary">
                    Cheque No: <strong>{selectedCheque?.chequeNumber}</strong>
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Amount: <strong>Rs {selectedCheque?.amount}</strong>
                  </Typography>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Status"
                    select
                    SelectProps={{ native: true }}
                    {...registerStatus('status', { required: true })}
                  >
                    <option value="PENDING">Pending</option>
                    <option value="CLEARED">Cleared</option>
                    <option value="BOUNCED">Bounced</option>
                    <option value="CANCELLED">Cancelled</option>
                  </TextField>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Clearance Date"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    {...registerStatus('clearanceDate')}
                  />
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setStatusOpen(false)}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={updateStatusMutation.isPending}>
                Update Status
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      </Box>
    </DashboardLayout>
  );
}
