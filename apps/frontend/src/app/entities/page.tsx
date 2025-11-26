'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Card, CardContent, Tabs, Tab, Chip, CircularProgress,
  IconButton, InputAdornment, TablePagination, Tooltip, Stack
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { 
  Add as AddIcon,
  Search as SearchIcon,
  GetApp as ExportIcon,
  Clear as ClearIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  AccountBalance as LedgerIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm } from 'react-hook-form';
import EntityLedgerView from '@/components/ledger/EntityLedgerView';

export default function EntitiesPage() {
  const [open, setOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [selectedEntity, setSelectedEntity] = useState<any>(null);
  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm();

  const type = tab === 0 ? 'CUSTOMER' : 'VENDOR';

  const { data, isLoading } = useQuery({
    queryKey: ['entities', type, page, rowsPerPage, searchQuery],
    queryFn: async () => {
      const response = await axios.get(`/entities?type=${type}`);
      const entities = response.data.data.entities || [];
      
      // Client-side filtering for search
      let filtered = entities;
      if (searchQuery) {
        filtered = filtered.filter((e: any) => 
          e.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.contactPerson?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.phone?.includes(searchQuery) ||
          e.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.gstNumber?.includes(searchQuery)
        );
      }
      
      return {
        entities: filtered.slice(page * rowsPerPage, (page + 1) * rowsPerPage),
        total: filtered.length,
      };
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return axios.post('/entities', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entities'] });
      setOpen(false);
      reset();
      alert('Entity created successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to create'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: any) => {
      return axios.patch(`/entities/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entities'] });
      setOpen(false);
      reset();
      alert('Entity updated successfully!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return axios.delete(`/entities/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entities'] });
      alert('Entity deleted successfully!');
    },
  });

  const onSubmit = (formData: any) => {
    const data = {
      ...formData,
      openingBalance: parseFloat(formData.openingBalance || 0),
    };
    
    if (selectedEntity) {
      updateMutation.mutate({ id: selectedEntity.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleOpenDialog = () => {
    setSelectedEntity(null);
    reset({ type });
    setOpen(true);
  };

  const handleEdit = (entity: any) => {
    setSelectedEntity(entity);
    reset(entity);
    setOpen(true);
  };

  const handleView = (entity: any) => {
    setSelectedEntity(entity);
    setDetailsOpen(true);
  };

  const handleViewLedger = (entity: any) => {
    setSelectedEntity(entity);
    setLedgerOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this entity? All related transactions will be affected.')) {
      deleteMutation.mutate(id);
    }
  };

  const handleExport = () => {
    const entities = data?.entities || [];
    const csvContent = [
      ['Name', 'Type', 'Contact Person', 'Phone', 'Email', 'GST Number', 'PAN Number', 'Current Balance', 'Status'],
      ...entities.map((e: any) => [
        e.name,
        e.type,
        e.contactPerson || '',
        e.phone || '',
        e.email || '',
        e.gstNumber || '',
        e.panNumber || '',
        e.currentBalance || 0,
        e.isActive ? 'Active' : 'Inactive'
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type.toLowerCase()}-entities-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setPage(0);
  };

  const entities = data?.entities || [];
  const total = data?.total || 0;

  // Calculate statistics
  const totalEntities = entities.length;
  const totalBalance = entities.reduce((sum: number, e: any) => 
    sum + parseFloat(e.currentBalance?.toString() || '0'), 0);
  const activeEntities = entities.filter((e: any) => e.isActive).length;
  const totalReceivable = type === 'CUSTOMER' 
    ? entities.reduce((sum: number, e: any) => sum + Math.max(0, parseFloat(e.currentBalance?.toString() || '0')), 0)
    : 0;
  const totalPayable = type === 'VENDOR'
    ? entities.reduce((sum: number, e: any) => sum + Math.max(0, parseFloat(e.currentBalance?.toString() || '0')), 0)
    : 0;

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Customers & Vendors
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Manage business entities
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              startIcon={<ExportIcon />}
              onClick={handleExport}
              disabled={entities.length === 0}
            >
              Export
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleOpenDialog}
            >
              Add {type === 'CUSTOMER' ? 'Customer' : 'Vendor'}
            </Button>
          </Stack>
        </Box>

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total {type === 'CUSTOMER' ? 'Customers' : 'Vendors'}</Typography>
                <Typography variant="h4" color="primary">{totalEntities}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Active</Typography>
                <Typography variant="h4" color="success.main">{activeEntities}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">
                  {type === 'CUSTOMER' ? 'Total Receivable' : 'Total Payable'}
                </Typography>
                <Typography variant="h4" color={type === 'CUSTOMER' ? 'success.main' : 'error.main'}>
                  Rs {(type === 'CUSTOMER' ? totalReceivable : totalPayable).toFixed(2)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Net Balance</Typography>
                <Typography variant="h4" color={totalBalance >= 0 ? 'info.main' : 'warning.main'}>
                  Rs {Math.abs(totalBalance).toFixed(2)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Tabs value={tab} onChange={(_, v) => { setTab(v); setPage(0); }} sx={{ mb: 3 }}>
          <Tab label="Customers" />
          <Tab label="Vendors" />
        </Tabs>

        {/* Filters & Search */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={10}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search name, contact, phone, email, GST..."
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
                <Tooltip title="Clear filters">
                  <IconButton onClick={handleClearFilters} color="error" fullWidth>
                    <ClearIcon />
                  </IconButton>
                </Tooltip>
              </Grid>
            </Grid>

            {/* Active Filters Display */}
            {searchQuery && (
              <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>
                  Active Filters:
                </Typography>
                <Chip 
                  label={`Search: ${searchQuery}`} 
                  size="small" 
                  onDelete={() => setSearchQuery('')} 
                />
                <Chip 
                  label={`Type: ${type}`} 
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
        ) : entities.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Name</strong></TableCell>
                    <TableCell><strong>Contact Person</strong></TableCell>
                    <TableCell><strong>Phone</strong></TableCell>
                    <TableCell><strong>Email</strong></TableCell>
                    <TableCell><strong>GST Number</strong></TableCell>
                    <TableCell align="right"><strong>Current Balance</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell align="center"><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {entities.map((entity: any) => (
                    <TableRow key={entity.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {entity.name}
                        </Typography>
                      </TableCell>
                      <TableCell>{entity.contactPerson || '-'}</TableCell>
                      <TableCell>{entity.phone || '-'}</TableCell>
                      <TableCell>{entity.email || '-'}</TableCell>
                      <TableCell>{entity.gstNumber || '-'}</TableCell>
                      <TableCell align="right">
                        <Typography 
                          fontWeight="bold"
                          color={parseFloat(entity.currentBalance?.toString() || '0') < 0 ? 'error.main' : 'success.main'}
                        >
                          {parseFloat(entity.currentBalance?.toString() || '0') < 0 ? '-' : '+'}
                          Rs {Math.abs(parseFloat(entity.currentBalance?.toString() || '0')).toFixed(2)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={entity.isActive ? 'Active' : 'Inactive'} 
                          size="small" 
                          color={entity.isActive ? 'success' : 'default'}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Tooltip title="View Details">
                          <IconButton size="small" onClick={() => handleView(entity)}>
                            <ViewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="View Ledger">
                          <IconButton size="small" onClick={() => handleViewLedger(entity)} color="info">
                            <LedgerIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Edit">
                          <IconButton size="small" onClick={() => handleEdit(entity)} color="primary">
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton size="small" onClick={() => handleDelete(entity.id)} color="error">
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
                  No {type === 'CUSTOMER' ? 'customers' : 'vendors'} found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery
                    ? 'Try adjusting your search'
                    : `No ${type === 'CUSTOMER' ? 'customers' : 'vendors'} yet. Click "Add ${type === 'CUSTOMER' ? 'Customer' : 'Vendor'}" to get started.`}
                </Typography>
                {searchQuery && (
                  <Button variant="outlined" startIcon={<ClearIcon />} onClick={handleClearFilters}>
                    Clear Search
                  </Button>
                )}
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Add/Edit Dialog */}
        <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogTitle>{selectedEntity ? 'Edit' : 'Add'} {type === 'CUSTOMER' ? 'Customer' : 'Vendor'}</DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <input type="hidden" {...register('type')} />
                
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Name"
                    {...register('name', { required: 'Name is required' })}
                    error={!!errors.name}
                    helperText={errors.name?.message as string}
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
                    label="Phone"
                    {...register('phone')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Email"
                    type="email"
                    {...register('email')}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Address"
                    multiline
                    rows={2}
                    {...register('address')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="GST Number"
                    {...register('gstNumber')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="PAN Number"
                    {...register('panNumber')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Opening Balance"
                    type="number"
                    inputProps={{ step: '0.01' }}
                    defaultValue="0"
                    {...register('openingBalance')}
                    helperText="Positive for payable, Negative for receivable"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Status"
                    select
                    SelectProps={{ native: true }}
                    defaultValue="true"
                    {...register('isActive')}
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </TextField>
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={createMutation.isPending || updateMutation.isPending}>
                {selectedEntity ? 'Update' : 'Add'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Details Dialog */}
        <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Entity Details - {selectedEntity?.name}</DialogTitle>
          <DialogContent>
            {selectedEntity && (
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Name</Typography>
                  <Typography variant="body1" fontWeight="bold">{selectedEntity.name}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Type</Typography>
                  <Chip label={selectedEntity.type} size="small" />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Contact Person</Typography>
                  <Typography variant="body1">{selectedEntity.contactPerson || '-'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Phone</Typography>
                  <Typography variant="body1">{selectedEntity.phone || '-'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Email</Typography>
                  <Typography variant="body1">{selectedEntity.email || '-'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">GST Number</Typography>
                  <Typography variant="body1">{selectedEntity.gstNumber || '-'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">PAN Number</Typography>
                  <Typography variant="body1">{selectedEntity.panNumber || '-'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Current Balance</Typography>
                  <Typography 
                    variant="body1" 
                    fontWeight="bold"
                    color={parseFloat(selectedEntity.currentBalance?.toString() || '0') < 0 ? 'error.main' : 'success.main'}
                  >
                    {parseFloat(selectedEntity.currentBalance?.toString() || '0') < 0 ? '-' : '+'}
                    Rs {Math.abs(parseFloat(selectedEntity.currentBalance?.toString() || '0')).toFixed(2)}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Status</Typography>
                  <Chip 
                    label={selectedEntity.isActive ? 'Active' : 'Inactive'} 
                    size="small" 
                    color={selectedEntity.isActive ? 'success' : 'default'}
                  />
                </Grid>
                {selectedEntity.address && (
                  <Grid item xs={12}>
                    <Typography variant="caption" color="text.secondary">Address</Typography>
                    <Typography variant="body2">{selectedEntity.address}</Typography>
                  </Grid>
                )}
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDetailsOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>

        {/* Entity Ledger View */}
        {selectedEntity && (
          <EntityLedgerView
            open={ledgerOpen}
            onClose={() => setLedgerOpen(false)}
            entityId={selectedEntity.id}
            entityName={selectedEntity.name}
            entityType={selectedEntity.type}
          />
        )}
      </Box>
    </DashboardLayout>
  );
}
