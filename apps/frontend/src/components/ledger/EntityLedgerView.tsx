'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Box,
  Chip,
  TextField,
  Grid,
  CircularProgress,
  Alert,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { format } from 'date-fns';

interface EntityLedgerViewProps {
  open: boolean;
  onClose: () => void;
  entityId: string;
  entityName: string;
  entityType: string;
}

export default function EntityLedgerView({
  open,
  onClose,
  entityId,
  entityName,
  entityType,
}: EntityLedgerViewProps) {
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['entityLedger', entityId, dateFrom, dateTo],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (dateFrom) params.append('startDate', dateFrom);
      if (dateTo) params.append('endDate', dateTo);
      
      const response = await axios.get(`/ledger/entity/${entityId}?${params.toString()}`);
      return response.data.data;
    },
    enabled: open && !!entityId,
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const getEntryTypeColor = (type: string) => {
    if (type.includes('PAYMENT') || type.includes('DEBIT')) return 'error';
    if (type.includes('RECEIPT') || type.includes('CREDIT') || type.includes('SALE')) return 'success';
    return 'default';
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="h6">{entityName} - Ledger Statement</Typography>
            <Typography variant="caption" color="text.secondary">
              {entityType === 'CUSTOMER' ? 'Customer' : 'Vendor'} Account Statement
            </Typography>
          </Box>
        </Box>
      </DialogTitle>
      <DialogContent>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error">Failed to load ledger data</Alert>
        ) : data ? (
          <>
            {/* Summary Cards */}
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={4}>
                <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
                  <Typography variant="caption" color="text.secondary">
                    Opening Balance
                  </Typography>
                  <Typography variant="h6" fontWeight="bold">
                    {formatCurrency(data.openingBalance)}
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
                  <Typography variant="caption" color="text.secondary">
                    Closing Balance
                  </Typography>
                  <Typography variant="h6" fontWeight="bold" color={data.closingBalance >= 0 ? 'success.main' : 'error.main'}>
                    {formatCurrency(data.closingBalance)}
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
                  <Typography variant="caption" color="text.secondary">
                    Total Transactions
                  </Typography>
                  <Typography variant="h6" fontWeight="bold">
                    {data.total}
                  </Typography>
                </Paper>
              </Grid>
            </Grid>

            {/* Date Filters */}
            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="From Date"
                  type="date"
                  size="small"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="To Date"
                  type="date"
                  size="small"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </Grid>

            {/* Ledger Table */}
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell><strong>Reference</strong></TableCell>
                    <TableCell><strong>Description</strong></TableCell>
                    <TableCell><strong>Type</strong></TableCell>
                    <TableCell align="right"><strong>Debit</strong></TableCell>
                    <TableCell align="right"><strong>Credit</strong></TableCell>
                    <TableCell align="right"><strong>Balance</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.ledgerEntries.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">No transactions found</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    <>
                      {/* Opening Balance Row */}
                      <TableRow sx={{ bgcolor: 'grey.50' }}>
                        <TableCell colSpan={6}>
                          <Typography variant="body2" fontWeight="bold">
                            Opening Balance
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body2" fontWeight="bold">
                            {formatCurrency(data.openingBalance)}
                          </Typography>
                        </TableCell>
                      </TableRow>
                      {data.ledgerEntries.map((entry: any, index: number) => {
                        const debit = parseFloat(entry.debitAmount.toString());
                        const credit = parseFloat(entry.creditAmount.toString());
                        const balance = parseFloat(entry.balanceAfter.toString());
                        
                        return (
                          <TableRow key={entry.id} hover>
                            <TableCell>
                              {new Date(entry.entryDate).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2" fontWeight="medium">
                                {entry.reference || '-'}
                              </Typography>
                            </TableCell>
                            <TableCell>{entry.description}</TableCell>
                            <TableCell>
                              <Chip
                                label={entry.entryType.replace(/_/g, ' ')}
                                size="small"
                                color={getEntryTypeColor(entry.entryType)}
                                variant="outlined"
                              />
                            </TableCell>
                            <TableCell align="right">
                              {debit > 0 ? (
                                <Typography color="error.main" fontWeight="medium">
                                  {formatCurrency(debit)}
                                </Typography>
                              ) : (
                                <Typography color="text.secondary">-</Typography>
                              )}
                            </TableCell>
                            <TableCell align="right">
                              {credit > 0 ? (
                                <Typography color="success.main" fontWeight="medium">
                                  {formatCurrency(credit)}
                                </Typography>
                              ) : (
                                <Typography color="text.secondary">-</Typography>
                              )}
                            </TableCell>
                            <TableCell align="right">
                              <Typography
                                fontWeight="bold"
                                color={balance >= 0 ? 'success.main' : 'error.main'}
                              >
                                {formatCurrency(balance)}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        ) : null}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

