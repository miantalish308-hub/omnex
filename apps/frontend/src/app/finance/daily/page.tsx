'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, Card, CardContent, Grid, TextField, Divider, Chip
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Print as PrintIcon, Refresh as RefreshIcon, GetApp as ExportIcon } from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { Stack } from '@mui/material';

export default function DailyReportPage() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const { data: report, isLoading, refetch } = useQuery({
    queryKey: ['daily-report', selectedDate],
    queryFn: async () => {
      const response = await axios.get(`/ledger/daily-report?date=${selectedDate}`);
      return response.data.data || {
        date: selectedDate,
        openingCash: 0,
        openingBank: 0,
        receipts: [],
        payments: [],
        closingCash: 0,
        closingBank: 0,
        totalReceipts: 0,
        totalPayments: 0,
      };
    },
  });

  const { data: bankAccounts } = useQuery({
    queryKey: ['bank-accounts'],
    queryFn: async () => {
      const response = await axios.get('/ledger/bank-accounts');
      return response.data.data.bankAccounts || [];
    },
  });

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    const csvContent = [
      ['Daily Financial Report', new Date(selectedDate).toLocaleDateString()],
      [''],
      ['Opening Balance'],
      ['Cash in Hand', `Rs ${report?.openingCash?.toFixed(2) || '0.00'}`],
      ['Bank Balance', `Rs ${report?.openingBank?.toFixed(2) || '0.00'}`],
      ['Total Opening', `Rs ${((report?.openingCash || 0) + (report?.openingBank || 0)).toFixed(2)}`],
      [''],
      ['Receipts'],
      ['Ref No', 'Party', 'Mode', 'Bank/Cash', 'Description', 'Amount'],
      ...(report?.receipts || []).map((r: any) => [
        r.referenceNumber || '',
        r.entity?.name || '',
        r.paymentMode || '',
        r.paymentMode === 'CASH' ? 'Cash' : r.bankAccount?.accountName || '',
        r.description || '',
        r.amount || 0
      ]),
      ['Total Receipts', '', '', '', '', `Rs ${report?.totalReceipts?.toFixed(2) || '0.00'}`],
      [''],
      ['Payments'],
      ['Ref No', 'Party', 'Mode', 'Bank/Cash', 'Description', 'Amount'],
      ...(report?.payments || []).map((p: any) => [
        p.referenceNumber || '',
        p.entity?.name || '',
        p.paymentMode || '',
        p.paymentMode === 'CASH' ? 'Cash' : p.bankAccount?.accountName || '',
        p.description || '',
        p.amount || 0
      ]),
      ['Total Payments', '', '', '', '', `Rs ${report?.totalPayments?.toFixed(2) || '0.00'}`],
      [''],
      ['Closing Balance'],
      ['Cash in Hand', `Rs ${report?.closingCash?.toFixed(2) || '0.00'}`],
      ['Bank Balance', `Rs ${report?.closingBank?.toFixed(2) || '0.00'}`],
      ['Total Closing', `Rs ${((report?.closingCash || 0) + (report?.closingBank || 0)).toFixed(2)}`],
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daily-financial-report-${selectedDate}.csv`;
    a.click();
  };

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Daily Financial Report
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Day-wise cash and bank summary with complete transaction details
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            <TextField
              type="date"
              size="small"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <Button 
              variant="outlined"
              startIcon={<ExportIcon />} 
              onClick={handleExport}
            >
              Export
            </Button>
            <Button startIcon={<RefreshIcon />} onClick={() => refetch()}>
              Refresh
            </Button>
            <Button variant="contained" startIcon={<PrintIcon />} onClick={handlePrint}>
              Print
            </Button>
          </Stack>
        </Box>

        {/* Opening Balance */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Opening Balance - {new Date(selectedDate).toLocaleDateString()}
            </Typography>
            <Grid container spacing={3}>
              <Grid item xs={6} md={3}>
                <Typography variant="caption" color="text.secondary">
                  Cash in Hand
                </Typography>
                <Typography variant="h5" color="success.main">
                  Rs {report?.openingCash?.toFixed(2) || '0.00'}
                </Typography>
              </Grid>
              <Grid item xs={6} md={3}>
                <Typography variant="caption" color="text.secondary">
                  Bank Balance
                </Typography>
                <Typography variant="h5" color="info.main">
                  Rs {report?.openingBank?.toFixed(2) || '0.00'}
                </Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="caption" color="text.secondary">
                  Total Opening Balance
                </Typography>
                <Typography variant="h5" color="primary.main">
                  Rs {((report?.openingCash || 0) + (report?.openingBank || 0)).toFixed(2)}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Receipts Section */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom color="success.main">
              💰 Receipts (Inflow)
            </Typography>
            {report?.receipts && report.receipts.length > 0 ? (
              <>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><strong>Ref No</strong></TableCell>
                        <TableCell><strong>Party</strong></TableCell>
                        <TableCell><strong>Mode</strong></TableCell>
                        <TableCell><strong>Bank/Cash</strong></TableCell>
                        <TableCell><strong>Description</strong></TableCell>
                        <TableCell align="right"><strong>Amount</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {report.receipts.map((receipt: any) => (
                        <TableRow key={receipt.id}>
                          <TableCell>{receipt.referenceNumber}</TableCell>
                          <TableCell>{receipt.entity?.name || '-'}</TableCell>
                          <TableCell>
                            <Chip label={receipt.paymentMode} size="small" variant="outlined" />
                          </TableCell>
                          <TableCell>
                            {receipt.paymentMode === 'CASH' ? 'Cash' : receipt.bankAccount?.accountName || '-'}
                          </TableCell>
                          <TableCell>{receipt.description || '-'}</TableCell>
                          <TableCell align="right">
                            <Typography color="success.main" fontWeight="bold">
                              +Rs {receipt.amount}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ))}
                      <TableRow>
                        <TableCell colSpan={5} align="right">
                          <Typography variant="subtitle1" fontWeight="bold">
                            Total Receipts:
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="subtitle1" fontWeight="bold" color="success.main">
                            Rs {report.totalReceipts?.toFixed(2)}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
              </>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                No receipts for this date
              </Typography>
            )}
          </CardContent>
        </Card>

        {/* Payments Section */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom color="error.main">
              💸 Payments (Outflow)
            </Typography>
            {report?.payments && report.payments.length > 0 ? (
              <>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><strong>Ref No</strong></TableCell>
                        <TableCell><strong>Party</strong></TableCell>
                        <TableCell><strong>Mode</strong></TableCell>
                        <TableCell><strong>Bank/Cash</strong></TableCell>
                        <TableCell><strong>Description</strong></TableCell>
                        <TableCell align="right"><strong>Amount</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {report.payments.map((payment: any) => (
                        <TableRow key={payment.id}>
                          <TableCell>{payment.referenceNumber}</TableCell>
                          <TableCell>{payment.entity?.name || '-'}</TableCell>
                          <TableCell>
                            <Chip label={payment.paymentMode} size="small" variant="outlined" />
                          </TableCell>
                          <TableCell>
                            {payment.paymentMode === 'CASH' ? 'Cash' : payment.bankAccount?.accountName || '-'}
                          </TableCell>
                          <TableCell>{payment.description || '-'}</TableCell>
                          <TableCell align="right">
                            <Typography color="error.main" fontWeight="bold">
                              -Rs {payment.amount}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ))}
                      <TableRow>
                        <TableCell colSpan={5} align="right">
                          <Typography variant="subtitle1" fontWeight="bold">
                            Total Payments:
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="subtitle1" fontWeight="bold" color="error.main">
                            Rs {report.totalPayments?.toFixed(2)}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
              </>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                No payments for this date
              </Typography>
            )}
          </CardContent>
        </Card>

        {/* Closing Balance */}
        <Card sx={{ mb: 3, bgcolor: 'primary.lighter' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Closing Balance - {new Date(selectedDate).toLocaleDateString()}
            </Typography>
            <Grid container spacing={3}>
              <Grid item xs={6} md={3}>
                <Typography variant="caption" color="text.secondary">
                  Cash in Hand
                </Typography>
                <Typography variant="h5" fontWeight="bold" color="success.main">
                  Rs {report?.closingCash?.toFixed(2) || '0.00'}
                </Typography>
              </Grid>
              <Grid item xs={6} md={3}>
                <Typography variant="caption" color="text.secondary">
                  Bank Balance
                </Typography>
                <Typography variant="h5" fontWeight="bold" color="info.main">
                  Rs {report?.closingBank?.toFixed(2) || '0.00'}
                </Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="caption" color="text.secondary">
                  Total Closing Balance
                </Typography>
                <Typography variant="h5" fontWeight="bold" color="primary.main">
                  Rs {((report?.closingCash || 0) + (report?.closingBank || 0)).toFixed(2)}
                </Typography>
              </Grid>
            </Grid>
            
            <Divider sx={{ my: 2 }} />
            
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">
                  Day's Net Change:
                </Typography>
                <Typography variant="h6" color={
                  ((report?.totalReceipts || 0) - (report?.totalPayments || 0)) >= 0 ? 'success.main' : 'error.main'
                }>
                  {((report?.totalReceipts || 0) - (report?.totalPayments || 0)) >= 0 ? '+' : ''}
                  Rs {((report?.totalReceipts || 0) - (report?.totalPayments || 0)).toFixed(2)}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Bank-wise Summary */}
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Bank-wise Summary
            </Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Bank Account</strong></TableCell>
                    <TableCell><strong>Account Number</strong></TableCell>
                    <TableCell align="right"><strong>Opening</strong></TableCell>
                    <TableCell align="right"><strong>Receipts</strong></TableCell>
                    <TableCell align="right"><strong>Payments</strong></TableCell>
                    <TableCell align="right"><strong>Closing</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <TableRow sx={{ bgcolor: 'warning.lighter' }}>
                    <TableCell><strong>Cash</strong></TableCell>
                    <TableCell>-</TableCell>
                    <TableCell align="right">Rs {report?.openingCash?.toFixed(2)}</TableCell>
                    <TableCell align="right" sx={{ color: 'success.main' }}>
                      +Rs {report?.receipts?.filter((r: any) => r.paymentMode === 'CASH')
                        .reduce((sum: number, r: any) => sum + parseFloat(r.amount), 0).toFixed(2)}
                    </TableCell>
                    <TableCell align="right" sx={{ color: 'error.main' }}>
                      -Rs {report?.payments?.filter((p: any) => p.paymentMode === 'CASH')
                        .reduce((sum: number, p: any) => sum + parseFloat(p.amount), 0).toFixed(2)}
                    </TableCell>
                    <TableCell align="right"><strong>Rs {report?.closingCash?.toFixed(2)}</strong></TableCell>
                  </TableRow>
                  {bankAccounts?.map((account: any) => {
                    const receipts = report?.receipts?.filter((r: any) => r.bankAccountId === account.id) || [];
                    const payments = report?.payments?.filter((p: any) => p.bankAccountId === account.id) || [];
                    const receiptTotal = receipts.reduce((sum: number, r: any) => sum + parseFloat(r.amount), 0);
                    const paymentTotal = payments.reduce((sum: number, p: any) => sum + parseFloat(p.amount), 0);
                    
                    return (
                      <TableRow key={account.id}>
                        <TableCell>{account.accountName}</TableCell>
                        <TableCell>{account.accountNumber}</TableCell>
                        <TableCell align="right">Rs {account.currentBalance?.toFixed(2)}</TableCell>
                        <TableCell align="right" sx={{ color: 'success.main' }}>
                          +Rs {receiptTotal.toFixed(2)}
                        </TableCell>
                        <TableCell align="right" sx={{ color: 'error.main' }}>
                          -Rs {paymentTotal.toFixed(2)}
                        </TableCell>
                        <TableCell align="right">
                          <strong>Rs {(parseFloat(account.currentBalance) + receiptTotal - paymentTotal).toFixed(2)}</strong>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      </Box>

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-report,
          #printable-report * {
            visibility: visible;
          }
          #printable-report {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>
    </DashboardLayout>
  );
}
