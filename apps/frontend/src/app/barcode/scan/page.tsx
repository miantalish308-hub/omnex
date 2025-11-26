'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, TextField, Card, CardContent, Grid, 
  Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Alert, Chip, Divider
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { 
  QrCodeScanner as ScanIcon, 
  Search as SearchIcon,
  CheckCircle as CheckIcon 
} from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm } from 'react-hook-form';

export default function BarcodeScannerPage() {
  const [scannedItems, setScannedItems] = useState<any[]>([]);
  const [currentScan, setCurrentScan] = useState<any>(null);
  const [error, setError] = useState<string>('');
  const { register, handleSubmit, reset, setFocus } = useForm();

  const { data: articles } = useQuery({
    queryKey: ['articles'],
    queryFn: async () => {
      const response = await axios.get('/articles');
      return response.data.data.articles || [];
    },
  });

  const handleScan = (formData: any) => {
    const searchValue = formData.barcode.trim();
    if (!searchValue) return;

    setError('');
    setCurrentScan(null);

    // Search for the barcode/SKU in articles
    let foundVariant: any = null;
    let foundArticle: any = null;

    for (const article of articles || []) {
      if (article.articleVariants) {
        for (const variant of article.articleVariants) {
          if (
            variant.barcode === searchValue ||
            variant.sku === searchValue ||
            variant.barcode?.toLowerCase() === searchValue.toLowerCase() ||
            variant.sku?.toLowerCase() === searchValue.toLowerCase()
          ) {
            foundVariant = variant;
            foundArticle = article;
            break;
          }
        }
      }
      if (foundVariant) break;
    }

    if (foundVariant && foundArticle) {
      const scanData = {
        ...foundVariant,
        articleName: foundArticle.articleName,
        articleNumber: foundArticle.articleNumber,
        scannedAt: new Date().toISOString(),
      };
      
      setCurrentScan(scanData);
      
      // Add to history
      const existing = scannedItems.find(
        (item) => item.sku === foundVariant.sku
      );
      
      if (existing) {
        setScannedItems(
          scannedItems.map((item) =>
            item.sku === foundVariant.sku
              ? { ...item, scanCount: (item.scanCount || 1) + 1, lastScanned: new Date().toISOString() }
              : item
          )
        );
      } else {
        setScannedItems([
          { ...scanData, scanCount: 1 },
          ...scannedItems,
        ]);
      }

      // Play success sound (optional)
      try {
        const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBDGH0fPTgjMGHm7A7+OZRQ8PVrLn7q5aGAhJp9/yvmwhBDGH0fPTgjMGHm7A7+OZRQ8PVrLn7q5aGAhJp9/yvmwhBDGH0fPTgjMGHm7A7+OZRQ8PVrLn7q5aGAhJp9/yvmwhBDGH0fPTgjMGHm7A7+OZRQ8PVrLn7q5aGAhJp9/yvmwhBDGH0fPTgjMGHm7A7+OZRQ8PVrLn7q5aGAhJp9/yvmwhBDGH0fPTgjMGHm7A7+OZRQ8PVrLn7q5aGAhJp9/yvmwhBDGH0fPTgjMGHm7A7+OZRQ8PVrLn7q5aGAhJp9/yvmwhBDGH0fPTgjMGHm7A7+OZRQ8PVrLn7q5aGAhJp9/yvmwhBDGH0fPTgjMGHm7A7+OZRQ8PVrLn7q5aGAhJp9/yvmwhBDGH0fPTgjMGHm7A7+OZRQ8PVrLn7q5aGAhJp9/yvmwhBDGH0fPTgjMGHm7A7+OZRQ8PVrLn7q5aGAhJp9/yvmwhBDGH0fPTgjMGHm7A7+OZRQ8PVrLn7q5aGAhJp9/yvmwhBDGH0fPTgjMGHm7A7+OZRQ8PVrLn7q5aGAhJp9/y');
        audio.play();
      } catch (e) {
        // Silent fail for audio
      }
    } else {
      setError(`Barcode/SKU "${searchValue}" not found!`);
    }

    reset();
    setTimeout(() => {
      setFocus('barcode');
    }, 100);
  };

  const totalScans = scannedItems.reduce((sum, item) => sum + (item.scanCount || 1), 0);

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Barcode Scanner
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Scan or search barcodes for instant product lookup
            </Typography>
          </Box>
          <Chip 
            label={`${totalScans} Total Scans`} 
            color="primary" 
            icon={<ScanIcon />}
          />
        </Box>

        <Grid container spacing={3}>
          {/* Scanner Input */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <ScanIcon /> Scan Barcode
                </Typography>
                <form onSubmit={handleSubmit(handleScan)}>
                  <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                    <TextField
                      fullWidth
                      autoFocus
                      placeholder="Scan barcode or enter SKU..."
                      {...register('barcode', { required: true })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleSubmit(handleScan)();
                        }
                      }}
                    />
                    <Button
                      type="submit"
                      variant="contained"
                      startIcon={<SearchIcon />}
                    >
                      Search
                    </Button>
                  </Box>
                </form>

                {error && (
                  <Alert severity="error" sx={{ mt: 2 }}>
                    {error}
                  </Alert>
                )}

                {currentScan && (
                  <Card sx={{ mt: 3, bgcolor: 'success.light', border: '2px solid', borderColor: 'success.main' }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <CheckIcon color="success" />
                        <Typography variant="h6" color="success.dark">
                          Product Found!
                        </Typography>
                      </Box>
                      
                      <Grid container spacing={2}>
                        <Grid item xs={6}>
                          <Typography variant="caption" color="text.secondary">Article</Typography>
                          <Typography variant="body1" fontWeight="bold">
                            {currentScan.articleName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {currentScan.articleNumber}
                          </Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="caption" color="text.secondary">SKU</Typography>
                          <Typography variant="body1" fontFamily="monospace" fontWeight="bold">
                            {currentScan.sku}
                          </Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="caption" color="text.secondary">Color</Typography>
                          <Typography variant="body1">{currentScan.colorName}</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="caption" color="text.secondary">Size</Typography>
                          <Typography variant="body1">{currentScan.sizeName}</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="caption" color="text.secondary">Stock</Typography>
                          <Typography variant="body1">{currentScan.stockQty}</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="caption" color="text.secondary">Barcode</Typography>
                          <Typography variant="body2" fontFamily="monospace">
                            {currentScan.barcode}
                          </Typography>
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                )}

                <Box sx={{ mt: 3, p: 2, bgcolor: 'info.lighter', borderRadius: 1 }}>
                  <Typography variant="caption" color="info.main" fontWeight="bold">
                    💡 Tips:
                  </Typography>
                  <Typography variant="caption" display="block">
                    • Use handheld barcode scanner
                  </Typography>
                  <Typography variant="caption" display="block">
                    • Or manually type SKU/Barcode
                  </Typography>
                  <Typography variant="caption" display="block">
                    • Press Enter or click Search
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Scan History */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Scan History
                </Typography>
                {scannedItems.length === 0 ? (
                  <Box sx={{ textAlign: 'center', py: 8 }}>
                    <ScanIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
                    <Typography variant="body1" color="text.secondary">
                      No scans yet
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Start scanning to see history
                    </Typography>
                  </Box>
                ) : (
                  <>
                    <Button
                      size="small"
                      onClick={() => setScannedItems([])}
                      sx={{ mb: 2 }}
                    >
                      Clear History
                    </Button>
                    <Box sx={{ maxHeight: 500, overflow: 'auto' }}>
                      {scannedItems.map((item, idx) => (
                        <Card key={idx} variant="outlined" sx={{ mb: 1 }}>
                          <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                            <Grid container spacing={1}>
                              <Grid item xs={8}>
                                <Typography variant="body2" fontWeight="bold">
                                  {item.articleName}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {item.colorName} / {item.sizeName}
                                </Typography>
                                <Typography variant="caption" display="block" fontFamily="monospace">
                                  SKU: {item.sku}
                                </Typography>
                              </Grid>
                              <Grid item xs={4} sx={{ textAlign: 'right' }}>
                                <Chip 
                                  label={`×${item.scanCount || 1}`} 
                                  size="small" 
                                  color="primary"
                                />
                                <Typography variant="caption" display="block" color="text.secondary">
                                  {new Date(item.lastScanned || item.scannedAt).toLocaleTimeString()}
                                </Typography>
                              </Grid>
                            </Grid>
                          </CardContent>
                        </Card>
                      ))}
                    </Box>
                  </>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Statistics */}
        {scannedItems.length > 0 && (
          <Card sx={{ mt: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Session Statistics
              </Typography>
              <Grid container spacing={3}>
                <Grid item xs={6} md={3}>
                  <Typography variant="h4" color="primary">
                    {scannedItems.length}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Unique Items
                  </Typography>
                </Grid>
                <Grid item xs={6} md={3}>
                  <Typography variant="h4" color="success.main">
                    {totalScans}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Total Scans
                  </Typography>
                </Grid>
                <Grid item xs={6} md={3}>
                  <Typography variant="h4" color="info.main">
                    {Math.max(...scannedItems.map(i => i.scanCount || 1))}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Max per Item
                  </Typography>
                </Grid>
                <Grid item xs={6} md={3}>
                  <Typography variant="h4" color="warning.main">
                    {(totalScans / scannedItems.length).toFixed(1)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Avg per Item
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        )}
      </Box>
    </DashboardLayout>
  );
}
