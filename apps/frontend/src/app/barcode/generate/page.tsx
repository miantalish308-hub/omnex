'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Card, CardContent, CircularProgress, Chip
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Print as PrintIcon, QrCode2 as QrCodeIcon } from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm } from 'react-hook-form';

export default function BarcodeGeneratorPage() {
  const [selectedVariants, setSelectedVariants] = useState<any[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm();

  const { data: articles, isLoading } = useQuery({
    queryKey: ['articles'],
    queryFn: async () => {
      const response = await axios.get('/articles');
      return response.data.data.articles || [];
    },
  });

  const handleSelectVariant = (article: any, variant: any) => {
    const item = {
      articleName: article.articleName,
      articleNumber: article.articleNumber,
      sku: variant.sku,
      barcode: variant.barcode,
      colorName: variant.colorName,
      sizeName: variant.sizeName,
      quantity: 1
    };
    
    const existing = selectedVariants.find(v => v.sku === variant.sku);
    if (existing) {
      setSelectedVariants(selectedVariants.map(v => 
        v.sku === variant.sku ? { ...v, quantity: v.quantity + 1 } : v
      ));
    } else {
      setSelectedVariants([...selectedVariants, item]);
    }
  };

  const handleRemoveVariant = (sku: string) => {
    setSelectedVariants(selectedVariants.filter(v => v.sku !== sku));
  };

  const handleUpdateQuantity = (sku: string, quantity: number) => {
    if (quantity < 1) {
      handleRemoveVariant(sku);
      return;
    }
    setSelectedVariants(selectedVariants.map(v => 
      v.sku === sku ? { ...v, quantity } : v
    ));
  };

  const handlePrint = () => {
    window.print();
  };

  const totalLabels = selectedVariants.reduce((sum, v) => sum + v.quantity, 0);

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Barcode Generator
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Generate and print barcode labels for articles
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button
              variant="outlined"
              onClick={() => setPreviewOpen(true)}
              disabled={selectedVariants.length === 0}
            >
              Preview ({totalLabels} labels)
            </Button>
            <Button
              variant="contained"
              startIcon={<PrintIcon />}
              onClick={handlePrint}
              disabled={selectedVariants.length === 0}
            >
              Print Labels
            </Button>
          </Box>
        </Box>

        <Grid container spacing={3}>
          {/* Selected Variants */}
          <Grid item xs={12} md={5}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Selected for Printing
                </Typography>
                {selectedVariants.length === 0 ? (
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      Select variants from the right to add them to print queue
                    </Typography>
                  </Box>
                ) : (
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>SKU</TableCell>
                          <TableCell>Details</TableCell>
                          <TableCell align="center">Qty</TableCell>
                          <TableCell></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {selectedVariants.map((item) => (
                          <TableRow key={item.sku}>
                            <TableCell>
                              <Typography variant="body2" fontFamily="monospace" fontWeight="bold">
                                {item.sku}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">{item.articleName}</Typography>
                              <Typography variant="caption" color="text.secondary">
                                {item.colorName} / {item.sizeName}
                              </Typography>
                            </TableCell>
                            <TableCell align="center">
                              <TextField
                                type="number"
                                size="small"
                                value={item.quantity}
                                onChange={(e) => handleUpdateQuantity(item.sku, parseInt(e.target.value))}
                                sx={{ width: 60 }}
                                inputProps={{ min: 1, max: 1000 }}
                              />
                            </TableCell>
                            <TableCell>
                              <Button
                                size="small"
                                color="error"
                                onClick={() => handleRemoveVariant(item.sku)}
                              >
                                Remove
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
                {selectedVariants.length > 0 && (
                  <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" fontWeight="bold">
                      Total Labels: {totalLabels}
                    </Typography>
                    <Button
                      size="small"
                      color="error"
                      onClick={() => setSelectedVariants([])}
                    >
                      Clear All
                    </Button>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Available Variants */}
          <Grid item xs={12} md={7}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Available Article Variants
                </Typography>
                {isLoading ? (
                  <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                    <CircularProgress />
                  </Box>
                ) : articles && articles.length > 0 ? (
                  <Box sx={{ maxHeight: 600, overflow: 'auto' }}>
                    {articles.map((article: any) => (
                      <Card key={article.id} variant="outlined" sx={{ mb: 2 }}>
                        <CardContent>
                          <Typography variant="subtitle1" fontWeight="bold">
                            {article.articleNumber} - {article.articleName}
                          </Typography>
                          {article.articleVariants && article.articleVariants.length > 0 ? (
                            <Box sx={{ mt: 1 }}>
                              {article.articleVariants.map((variant: any) => (
                                <Box
                                  key={variant.id}
                                  sx={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    py: 1,
                                    borderBottom: '1px solid #eee',
                                    '&:last-child': { borderBottom: 'none' }
                                  }}
                                >
                                  <Box>
                                    <Typography variant="body2" fontFamily="monospace" fontWeight="bold">
                                      {variant.sku}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                      {variant.colorName} / {variant.sizeName}
                                    </Typography>
                                    <Typography variant="caption" display="block" fontFamily="monospace">
                                      {variant.barcode}
                                    </Typography>
                                  </Box>
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    onClick={() => handleSelectVariant(article, variant)}
                                  >
                                    Add to Queue
                                  </Button>
                                </Box>
                              ))}
                            </Box>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              No variants
                            </Typography>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </Box>
                ) : (
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      No articles with variants found. Create articles first.
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Preview Dialog */}
        <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle>Barcode Label Preview</DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, justifyContent: 'center' }}>
              {selectedVariants.map((item) => (
                Array.from({ length: item.quantity }).map((_, idx) => (
                  <Card
                    key={`${item.sku}-${idx}`}
                    variant="outlined"
                    sx={{
                      width: 200,
                      p: 2,
                      textAlign: 'center',
                      border: '2px dashed #ccc',
                      '@media print': {
                        border: '1px solid #000',
                        pageBreakInside: 'avoid'
                      }
                    }}
                  >
                    <Typography variant="caption" fontWeight="bold">
                      {item.articleName}
                    </Typography>
                    <Box sx={{ my: 1 }}>
                      <QrCodeIcon sx={{ fontSize: 80 }} />
                    </Box>
                    <Typography variant="body2" fontFamily="monospace" fontWeight="bold">
                      {item.barcode}
                    </Typography>
                    <Typography variant="caption" display="block">
                      {item.colorName} / {item.sizeName}
                    </Typography>
                    <Typography variant="caption" display="block" fontFamily="monospace">
                      SKU: {item.sku}
                    </Typography>
                  </Card>
                ))
              ))}
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block', textAlign: 'center' }}>
              💡 Actual barcodes will be generated during printing
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setPreviewOpen(false)}>Close</Button>
            <Button variant="contained" startIcon={<PrintIcon />} onClick={handlePrint}>
              Print Now
            </Button>
          </DialogActions>
        </Dialog>
      </Box>

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-labels,
          #printable-labels * {
            visibility: visible;
          }
          #printable-labels {
            position: absolute;
            left: 0;
            top: 0;
          }
        }
      `}</style>

      {/* Hidden printable content */}
      <Box id="printable-labels" sx={{ display: 'none' }}>
        <style>{`
          @media print {
            #printable-labels { display: block !important; }
            .barcode-label {
              width: 2in;
              height: 1.5in;
              padding: 0.1in;
              border: 1px solid #000;
              page-break-inside: avoid;
              display: inline-block;
              margin: 0.1in;
              text-align: center;
              vertical-align: top;
            }
          }
        `}</style>
        {selectedVariants.map((item) =>
          Array.from({ length: item.quantity }).map((_, idx) => (
            <div key={`${item.sku}-${idx}`} className="barcode-label">
              <div style={{ fontSize: '10pt', fontWeight: 'bold' }}>{item.articleName}</div>
              <div style={{ fontSize: '14pt', fontFamily: 'monospace', margin: '5px 0' }}>
                {item.barcode}
              </div>
              <div style={{ fontSize: '8pt' }}>{item.colorName} / {item.sizeName}</div>
              <div style={{ fontSize: '8pt', fontFamily: 'monospace' }}>SKU: {item.sku}</div>
            </div>
          ))
        )}
      </Box>
    </DashboardLayout>
  );
}
