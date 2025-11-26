'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Card, CardContent, Chip, CircularProgress, Alert, Autocomplete
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Add as AddIcon, TrendingFlat as MoveIcon } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm, Controller } from 'react-hook-form';

const DEPARTMENTS = [
  'WAREHOUSE',
  'CUTTING',
  'KNITTING',
  'DYEING',
  'PRINTING',
  'STITCHING',
  'FINISHING',
  'QUALITY_CHECK',
  'PACKING',
  'DISPATCH',
  'STORE',
];

const MOVEMENT_TYPES = [
  'TRANSFER',
  'PRODUCTION',
  'RETURN',
  'ADJUSTMENT',
  'DAMAGE',
  'SALE',
];

export default function StockMovementPage() {
  const [open, setOpen] = useState(false);
  const [movements, setMovements] = useState<any[]>([]);
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, control, watch, formState: { errors } } = useForm();

  const { data: articles, isLoading: articlesLoading } = useQuery({
    queryKey: ['articles'],
    queryFn: async () => {
      const response = await axios.get('/articles');
      return response.data.data.articles || [];
    },
  });

  // Flatten variants for easy selection
  const allVariants = articles?.flatMap((article: any) => 
    (article.articleVariants || []).map((variant: any) => ({
      ...variant,
      articleName: article.articleName,
      articleNumber: article.articleNumber,
      label: `${article.articleName} - ${variant.colorName} / ${variant.sizeName} (${variant.sku})`,
    }))
  ) || [];

  const handleMovement = (formData: any) => {
    const movement = {
      id: Date.now().toString(),
      ...formData,
      quantity: parseInt(formData.quantity),
      timestamp: new Date().toISOString(),
      status: 'COMPLETED',
    };

    // In production, this would be an API call
    setMovements([movement, ...movements]);
    setOpen(false);
    reset();
    alert('Stock movement recorded successfully!');
  };

  const movementType = watch('movementType');

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Stock Movement Tracking
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Track inventory movement between departments and locations
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setOpen(true)}
          >
            Record Movement
          </Button>
        </Box>

        {/* Summary Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={6} md={3}>
            <Card>
              <CardContent>
                <Typography variant="h4" color="primary">
                  {movements.length}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Total Movements
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} md={3}>
            <Card>
              <CardContent>
                <Typography variant="h4" color="success.main">
                  {movements.filter(m => m.movementType === 'TRANSFER').length}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Transfers
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} md={3}>
            <Card>
              <CardContent>
                <Typography variant="h4" color="info.main">
                  {movements.filter(m => m.movementType === 'PRODUCTION').length}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Production
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} md={3}>
            <Card>
              <CardContent>
                <Typography variant="h4" color="warning.main">
                  {movements.reduce((sum, m) => sum + (m.quantity || 0), 0)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Total Quantity
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Movements Table */}
        {movements.length === 0 ? (
          <Card>
            <CardContent>
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <MoveIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" gutterBottom color="text.secondary">
                  No Stock Movements Yet
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Click "Record Movement" to track your first inventory movement
                </Typography>
              </Box>
            </CardContent>
          </Card>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell><strong>Date & Time</strong></TableCell>
                  <TableCell><strong>Type</strong></TableCell>
                  <TableCell><strong>Article</strong></TableCell>
                  <TableCell><strong>SKU</strong></TableCell>
                  <TableCell align="center"><strong>Qty</strong></TableCell>
                  <TableCell><strong>From</strong></TableCell>
                  <TableCell><strong>To</strong></TableCell>
                  <TableCell><strong>Status</strong></TableCell>
                  <TableCell><strong>Reference</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {movements.map((movement: any) => (
                  <TableRow key={movement.id}>
                    <TableCell>
                      {new Date(movement.timestamp).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={movement.movementType} 
                        size="small" 
                        color={
                          movement.movementType === 'TRANSFER' ? 'primary' :
                          movement.movementType === 'PRODUCTION' ? 'success' :
                          movement.movementType === 'RETURN' ? 'warning' :
                          'default'
                        }
                      />
                    </TableCell>
                    <TableCell>
                      {movement.selectedVariant?.articleName}
                      <Typography variant="caption" display="block" color="text.secondary">
                        {movement.selectedVariant?.colorName} / {movement.selectedVariant?.sizeName}
                      </Typography>
                    </TableCell>
                    <TableCell fontFamily="monospace">
                      {movement.selectedVariant?.sku}
                    </TableCell>
                    <TableCell align="center">
                      <Typography variant="body2" fontWeight="bold">
                        {movement.quantity}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={movement.fromLocation} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>
                      <Chip label={movement.toLocation} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={movement.status} 
                        size="small" 
                        color="success"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption">
                        {movement.referenceNumber || '-'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* Record Movement Dialog */}
        <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
          <form onSubmit={handleSubmit(handleMovement)}>
            <DialogTitle>Record Stock Movement</DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Movement Type"
                    select
                    SelectProps={{ native: true }}
                    {...register('movementType', { required: 'Type is required' })}
                    error={!!errors.movementType}
                    helperText={errors.movementType?.message as string}
                  >
                    <option value="">Select Type</option>
                    {MOVEMENT_TYPES.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Reference Number"
                    {...register('referenceNumber')}
                    placeholder="e.g., MV-001, Order-123"
                  />
                </Grid>

                <Grid item xs={12}>
                  <Controller
                    name="selectedVariant"
                    control={control}
                    rules={{ required: 'Article variant is required' }}
                    render={({ field }) => (
                      <Autocomplete
                        {...field}
                        options={allVariants}
                        getOptionLabel={(option) => option.label || ''}
                        onChange={(_, value) => field.onChange(value)}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Select Article Variant"
                            error={!!errors.selectedVariant}
                            helperText={errors.selectedVariant?.message as string}
                            placeholder="Search by article name, SKU, or barcode..."
                          />
                        )}
                        renderOption={(props, option) => (
                          <li {...props} key={option.id}>
                            <Box>
                              <Typography variant="body2">
                                {option.articleName} - {option.colorName} / {option.sizeName}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                SKU: {option.sku} | Stock: {option.stockQty}
                              </Typography>
                            </Box>
                          </li>
                        )}
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Quantity"
                    type="number"
                    inputProps={{ min: 1 }}
                    {...register('quantity', { required: 'Quantity is required', min: 1 })}
                    error={!!errors.quantity}
                    helperText={errors.quantity?.message as string}
                  />
                </Grid>

                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="From Location"
                    select
                    SelectProps={{ native: true }}
                    {...register('fromLocation', { required: 'From location is required' })}
                    error={!!errors.fromLocation}
                    helperText={errors.fromLocation?.message as string}
                  >
                    <option value="">Select Location</option>
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </TextField>
                </Grid>

                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="To Location"
                    select
                    SelectProps={{ native: true }}
                    {...register('toLocation', { required: 'To location is required' })}
                    error={!!errors.toLocation}
                    helperText={errors.toLocation?.message as string}
                  >
                    <option value="">Select Location</option>
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>{dept}</option>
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
                    placeholder="Additional information about this movement..."
                  />
                </Grid>

                {movementType === 'DAMAGE' && (
                  <Grid item xs={12}>
                    <Alert severity="warning">
                      Damage movements will reduce stock without creating a transfer.
                    </Alert>
                  </Grid>
                )}
              </Grid>

              <Box sx={{ mt: 2, p: 2, bgcolor: 'info.lighter', borderRadius: 1 }}>
                <Typography variant="caption" color="info.main" fontWeight="bold">
                  💡 Movement Types:
                </Typography>
                <Typography variant="caption" display="block">
                  • <strong>TRANSFER</strong>: Move between departments
                </Typography>
                <Typography variant="caption" display="block">
                  • <strong>PRODUCTION</strong>: Material consumed in production
                </Typography>
                <Typography variant="caption" display="block">
                  • <strong>RETURN</strong>: Return to previous location
                </Typography>
                <Typography variant="caption" display="block">
                  • <strong>ADJUSTMENT</strong>: Stock count adjustment
                </Typography>
                <Typography variant="caption" display="block">
                  • <strong>DAMAGE</strong>: Damaged/unusable stock
                </Typography>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="contained">
                Record Movement
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      </Box>
    </DashboardLayout>
  );
}
