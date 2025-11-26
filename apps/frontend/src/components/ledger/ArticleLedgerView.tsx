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
  Grid,
  CircularProgress,
  Alert,
  TextField,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import axios from '@/lib/axios';

interface ArticleLedgerViewProps {
  open: boolean;
  onClose: () => void;
  articleId: string;
  articleName: string;
  articleNumber: string;
}

export default function ArticleLedgerView({
  open,
  onClose,
  articleId,
  articleName,
  articleNumber,
}: ArticleLedgerViewProps) {
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['articleLedger', articleId, dateFrom, dateTo],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (dateFrom) params.append('startDate', dateFrom);
      if (dateTo) params.append('endDate', dateTo);
      
      const response = await axios.get(`/ledger/article/${articleId}?${params.toString()}`);
      return response.data.data;
    },
    enabled: open && !!articleId,
  });

  const getTransactionTypeColor = (type: string) => {
    if (type === 'SALE') return 'success';
    if (type.includes('ORDER') || type.includes('BATCH')) return 'primary';
    return 'default';
  };

  const getStatusColor = (status: string) => {
    if (status === 'COMPLETED' || status === 'READY') return 'success';
    if (status === 'PENDING' || status === 'IN_PROGRESS') return 'warning';
    return 'default';
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        <Box>
          <Typography variant="h6">{articleName} - Transaction History</Typography>
          <Typography variant="caption" color="text.secondary">
            Article #{articleNumber}
          </Typography>
        </Box>
      </DialogTitle>
      <DialogContent>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error">Failed to load article transactions</Alert>
        ) : data ? (
          <>
            {/* Summary */}
            <Paper sx={{ p: 2, mb: 2, bgcolor: 'grey.50' }}>
              <Typography variant="body2" color="text.secondary">
                Total Transactions: <strong>{data.total}</strong>
              </Typography>
            </Paper>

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

            {/* Transactions Table */}
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell><strong>Type</strong></TableCell>
                    <TableCell><strong>Reference</strong></TableCell>
                    <TableCell><strong>Description</strong></TableCell>
                    <TableCell align="right"><strong>Quantity</strong></TableCell>
                    <TableCell align="right"><strong>Amount</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.transactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">No transactions found</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.transactions.map((transaction: any) => (
                      <TableRow key={transaction.id} hover>
                        <TableCell>
                          {new Date(transaction.date).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={transaction.type.replace(/_/g, ' ')}
                            size="small"
                            color={getTransactionTypeColor(transaction.type)}
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight="medium">
                            {transaction.reference}
                          </Typography>
                        </TableCell>
                        <TableCell>{transaction.description}</TableCell>
                        <TableCell align="right">
                          {transaction.quantity ? (
                            <Typography fontWeight="medium">
                              {transaction.quantity.toLocaleString()}
                            </Typography>
                          ) : (
                            <Typography color="text.secondary">-</Typography>
                          )}
                        </TableCell>
                        <TableCell align="right">
                          {transaction.amount ? (
                            <Typography fontWeight="bold" color="success.main">
                              ₹{transaction.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </Typography>
                          ) : (
                            <Typography color="text.secondary">-</Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          {transaction.status ? (
                            <Chip
                              label={transaction.status}
                              size="small"
                              color={getStatusColor(transaction.status)}
                            />
                          ) : (
                            <Typography color="text.secondary">-</Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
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

