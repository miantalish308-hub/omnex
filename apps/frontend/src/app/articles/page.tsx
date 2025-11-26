'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Card, CardContent, Chip, CircularProgress, IconButton, InputAdornment,
  TablePagination, Tooltip, FormControl, InputLabel, Select, MenuItem, Divider, Stack,
  Tabs, Tab, Badge, Collapse
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { 
  Add as AddIcon,
  Search as SearchIcon,
  GetApp as ExportIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  Clear as ClearIcon,
  QrCode as QrCodeIcon,
  Inventory as InventoryIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  AccountBalance as LedgerIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm } from 'react-hook-form';
import ArticleLedgerView from '@/components/ledger/ArticleLedgerView';

export default function ArticlesPage() {
  const [open, setOpen] = useState(false);
  const [variantOpen, setVariantOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<any>(null);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [expandedArticles, setExpandedArticles] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [tab, setTab] = useState(0);
  
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState: { errors } } = useForm();
  const { register: registerVariant, handleSubmit: handleSubmitVariant, reset: resetVariant, formState: { errors: variantErrors } } = useForm();

  // Fetch articles with filters
  const { data, isLoading } = useQuery({
    queryKey: ['articles', page, rowsPerPage, searchQuery, filterCategory],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: rowsPerPage.toString(),
        search: searchQuery,
        category: filterCategory,
      });
      const response = await axios.get(`/articles?${params}`);
      return response.data.data || { articles: [], total: 0, stats: {} };
    },
  });

  const categories = [...new Set(data?.articles?.map((a: any) => a.category).filter(Boolean) || [])];

  const createArticleMutation = useMutation({
    mutationFn: async (data: any) => {
      return axios.post('/articles', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      setOpen(false);
      reset();
      alert('Article created successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to create'));
    },
  });

  const updateArticleMutation = useMutation({
    mutationFn: async ({ id, data }: any) => {
      return axios.patch(`/articles/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      setOpen(false);
      reset();
      alert('Article updated successfully!');
    },
  });

  const deleteArticleMutation = useMutation({
    mutationFn: async (id: string) => {
      return axios.delete(`/articles/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      alert('Article deleted successfully!');
    },
  });

  const createVariantMutation = useMutation({
    mutationFn: async ({ articleId, data }: any) => {
      return axios.post(`/articles/${articleId}/variants`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      setVariantOpen(false);
      resetVariant();
      alert('Variant created successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to create variant'));
    },
  });

  const deleteVariantMutation = useMutation({
    mutationFn: async ({ articleId, variantId }: any) => {
      return axios.delete(`/articles/${articleId}/variants/${variantId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      alert('Variant deleted successfully!');
    },
  });

  const onSubmit = (formData: any) => {
    const data = {
      ...formData,
      targetQuantity: formData.targetQuantity ? parseInt(formData.targetQuantity) : null,
    };
    
    if (selectedArticle) {
      updateArticleMutation.mutate({ id: selectedArticle.id, data });
    } else {
      createArticleMutation.mutate(data);
    }
  };

  const onVariantSubmit = (formData: any) => {
    createVariantMutation.mutate({ articleId: selectedArticle.id, data: formData });
  };

  const handleEditArticle = (article: any) => {
    setSelectedArticle(article);
    reset(article);
    setOpen(true);
  };

  const handleViewArticle = (article: any) => {
    setSelectedArticle(article);
    setDetailsOpen(true);
  };

  const handleViewLedger = (article: any) => {
    setSelectedArticle(article);
    setLedgerOpen(true);
  };

  const handleDeleteArticle = (id: string) => {
    if (confirm('Are you sure you want to delete this article? All variants will also be deleted.')) {
      deleteArticleMutation.mutate(id);
    }
  };

  const toggleExpand = (articleId: string) => {
    const newExpanded = new Set(expandedArticles);
    if (newExpanded.has(articleId)) {
      newExpanded.delete(articleId);
    } else {
      newExpanded.add(articleId);
    }
    setExpandedArticles(newExpanded);
  };

  const handleExport = () => {
    const csvContent = [
      ['Article Number', 'Article Name', 'Category', 'SKU', 'Color', 'Size', 'Barcode', 'Stock', 'Produced', 'Sold'],
      ...data?.articles?.flatMap((article: any) => 
        (article.articleVariants || []).map((variant: any) => [
          article.articleNumber,
          article.articleName,
          article.category || '',
          variant.sku,
          variant.colorName,
          variant.sizeName,
          variant.barcode,
          variant.stockQty,
          variant.producedQty,
          variant.soldQty
        ])
      ) || []
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `articles-variants-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setFilterCategory('');
    setPage(0);
  };

  const stats = data?.stats || {};
  const articles = data?.articles || [];
  const total = data?.total || 0;

  // Calculate stats from articles
  const totalArticles = articles.length;
  const totalVariants = articles.reduce((sum: number, a: any) => sum + (a.articleVariants?.length || 0), 0);
  const totalStock = articles.reduce((sum: number, a: any) => 
    sum + (a.articleVariants?.reduce((vSum: number, v: any) => vSum + (v.stockQty || 0), 0) || 0), 0);
  const totalProduced = articles.reduce((sum: number, a: any) => 
    sum + (a.articleVariants?.reduce((vSum: number, v: any) => vSum + (v.producedQty || 0), 0) || 0), 0);

  return (
    <DashboardLayout>
      <Box>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              Articles & SKU Management
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Manage products, variants, and barcodes with complete inventory tracking
            </Typography>
          </Box>
          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              startIcon={<ExportIcon />}
              onClick={handleExport}
              disabled={articles.length === 0}
            >
              Export
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                setSelectedArticle(null);
                reset({});
                setOpen(true);
              }}
            >
              Create Article
            </Button>
          </Stack>
        </Box>

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Articles</Typography>
                <Typography variant="h4" color="primary">{totalArticles}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Variants</Typography>
                <Typography variant="h4" color="success.main">{totalVariants}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Stock</Typography>
                <Typography variant="h4" color="info.main">{totalStock} units</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">Total Produced</Typography>
                <Typography variant="h4" color="warning.main">{totalProduced} units</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Filters & Search */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              {/* Search Bar */}
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search by article name, number, SKU, barcode..."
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

              {/* Category Filter */}
              <Grid item xs={12} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Category</InputLabel>
                  <Select
                    value={filterCategory}
                    label="Category"
                    onChange={(e) => setFilterCategory(e.target.value)}
                  >
                    <MenuItem value="">All Categories</MenuItem>
                    {categories.map((cat: string) => (
                      <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              {/* Clear Filters */}
              <Grid item xs={12} md={1}>
                <Tooltip title="Clear all filters">
                  <IconButton onClick={handleClearFilters} color="error">
                    <ClearIcon />
                  </IconButton>
                </Tooltip>
              </Grid>
            </Grid>

            {/* Active Filters Display */}
            {(searchQuery || filterCategory) && (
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
                {filterCategory && (
                  <Chip 
                    label={`Category: ${filterCategory}`} 
                    size="small" 
                    onDelete={() => setFilterCategory('')} 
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
        ) : articles.length > 0 ? (
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell width="50px"></TableCell>
                    <TableCell><strong>Article Number</strong></TableCell>
                    <TableCell><strong>Article Name</strong></TableCell>
                    <TableCell><strong>Category</strong></TableCell>
                    <TableCell align="center"><strong>Variants</strong></TableCell>
                    <TableCell align="right"><strong>Total Stock</strong></TableCell>
                    <TableCell align="right"><strong>Total Produced</strong></TableCell>
                    <TableCell align="right"><strong>Total Sold</strong></TableCell>
                    <TableCell align="center"><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {articles.map((article: any) => {
                    const isExpanded = expandedArticles.has(article.id);
                    const variantCount = article.articleVariants?.length || 0;
                    const articleStock = article.articleVariants?.reduce((sum: number, v: any) => sum + (v.stockQty || 0), 0) || 0;
                    const articleProduced = article.articleVariants?.reduce((sum: number, v: any) => sum + (v.producedQty || 0), 0) || 0;
                    const articleSold = article.articleVariants?.reduce((sum: number, v: any) => sum + (v.soldQty || 0), 0) || 0;

                    return (
                      <>
                        <TableRow key={article.id} hover>
                          <TableCell>
                            <IconButton size="small" onClick={() => toggleExpand(article.id)}>
                              {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                            </IconButton>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" fontWeight="bold">
                              {article.articleNumber}
                            </Typography>
                          </TableCell>
                          <TableCell>{article.articleName}</TableCell>
                          <TableCell>
                            {article.category ? (
                              <Chip label={article.category} size="small" variant="outlined" />
                            ) : (
                              <Typography variant="caption" color="text.secondary">-</Typography>
                            )}
                          </TableCell>
                          <TableCell align="center">
                            <Badge badgeContent={variantCount} color="primary">
                              <InventoryIcon />
                            </Badge>
                          </TableCell>
                          <TableCell align="right">
                            <Typography fontWeight="bold" color={articleStock > 0 ? 'success.main' : 'error.main'}>
                              {articleStock}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">{articleProduced}</TableCell>
                          <TableCell align="right">{articleSold}</TableCell>
                          <TableCell align="center">
                            <Tooltip title="View Details">
                              <IconButton size="small" onClick={() => handleViewArticle(article)}>
                                <ViewIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="View Ledger">
                              <IconButton size="small" onClick={() => handleViewLedger(article)} color="info">
                                <LedgerIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Add Variant">
                              <IconButton 
                                size="small" 
                                onClick={() => {
                                  setSelectedArticle(article);
                                  resetVariant({});
                                  setVariantOpen(true);
                                }}
                                color="success"
                              >
                                <AddIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Edit">
                              <IconButton size="small" onClick={() => handleEditArticle(article)} color="primary">
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete">
                              <IconButton size="small" onClick={() => handleDeleteArticle(article.id)} color="error">
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                        {/* Variants Row */}
                        <TableRow>
                          <TableCell colSpan={9} sx={{ py: 0, border: 0 }}>
                            <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                              <Box sx={{ p: 2, bgcolor: 'grey.50' }}>
                                <Typography variant="subtitle2" gutterBottom>
                                  Variants ({variantCount})
                                </Typography>
                                {article.articleVariants && article.articleVariants.length > 0 ? (
                                  <TableContainer component={Paper} variant="outlined">
                                    <Table size="small">
                                      <TableHead>
                                        <TableRow>
                                          <TableCell><strong>SKU</strong></TableCell>
                                          <TableCell><strong>Color</strong></TableCell>
                                          <TableCell><strong>Size</strong></TableCell>
                                          <TableCell><strong>Barcode</strong></TableCell>
                                          <TableCell align="right"><strong>Stock</strong></TableCell>
                                          <TableCell align="right"><strong>Produced</strong></TableCell>
                                          <TableCell align="right"><strong>Sold</strong></TableCell>
                                          <TableCell align="center"><strong>Actions</strong></TableCell>
                                        </TableRow>
                                      </TableHead>
                                      <TableBody>
                                        {article.articleVariants.map((variant: any) => (
                                          <TableRow key={variant.id}>
                                            <TableCell>
                                              <Typography variant="body2" fontFamily="monospace" fontWeight="bold">
                                                {variant.sku}
                                              </Typography>
                                            </TableCell>
                                            <TableCell>
                                              <Chip label={variant.colorName} size="small" color="primary" variant="outlined" />
                                            </TableCell>
                                            <TableCell>{variant.sizeName}</TableCell>
                                            <TableCell>
                                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                <QrCodeIcon fontSize="small" />
                                                <Typography variant="caption" fontFamily="monospace">
                                                  {variant.barcode}
                                                </Typography>
                                              </Box>
                                            </TableCell>
                                            <TableCell align="right">
                                              <Typography fontWeight="bold" color={variant.stockQty > 0 ? 'success.main' : 'error.main'}>
                                                {variant.stockQty}
                                              </Typography>
                                            </TableCell>
                                            <TableCell align="right">{variant.producedQty}</TableCell>
                                            <TableCell align="right">{variant.soldQty}</TableCell>
                                            <TableCell align="center">
                                              <Tooltip title="Delete Variant">
                                                <IconButton 
                                                  size="small" 
                                                  onClick={() => {
                                                    if (confirm('Delete this variant?')) {
                                                      deleteVariantMutation.mutate({ articleId: article.id, variantId: variant.id });
                                                    }
                                                  }}
                                                  color="error"
                                                >
                                                  <DeleteIcon fontSize="small" />
                                                </IconButton>
                                              </Tooltip>
                                            </TableCell>
                                          </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
                                  </TableContainer>
                                ) : (
                                  <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                                    No variants yet. Click the + button to add one.
                                  </Typography>
                                )}
                              </Box>
                            </Collapse>
                          </TableCell>
                        </TableRow>
                      </>
                    );
                  })}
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
                  No articles found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {searchQuery || filterCategory
                    ? 'Try adjusting your filters'
                    : 'Click "Create Article" to get started'}
                </Typography>
                {(searchQuery || filterCategory) && (
                  <Button variant="outlined" startIcon={<ClearIcon />} onClick={handleClearFilters}>
                    Clear Filters
                  </Button>
                )}
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Create/Edit Article Dialog */}
        <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogTitle>{selectedArticle ? 'Edit Article' : 'Create Article'}</DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Article Number"
                    {...register('articleNumber', { required: 'Required' })}
                    error={!!errors.articleNumber}
                    helperText={errors.articleNumber?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Article Name"
                    {...register('articleName', { required: 'Required' })}
                    error={!!errors.articleName}
                    helperText={errors.articleName?.message as string}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Description"
                    multiline
                    rows={2}
                    {...register('description')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Category"
                    {...register('category')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Target Quantity"
                    type="number"
                    {...register('targetQuantity')}
                  />
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={createArticleMutation.isPending || updateArticleMutation.isPending}>
                {selectedArticle ? 'Update' : 'Create'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Add Variant Dialog */}
        <Dialog open={variantOpen} onClose={() => setVariantOpen(false)} maxWidth="sm" fullWidth>
          <form onSubmit={handleSubmitVariant(onVariantSubmit)}>
            <DialogTitle>Add Variant to {selectedArticle?.articleName}</DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Color Name"
                    {...registerVariant('colorName', { required: 'Required' })}
                    error={!!variantErrors.colorName}
                    helperText={variantErrors.colorName?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Color Code (Optional)"
                    placeholder="#FF0000"
                    {...registerVariant('colorCode')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Size"
                    {...registerVariant('sizeName', { required: 'Required' })}
                    error={!!variantErrors.sizeName}
                    helperText={variantErrors.sizeName?.message as string}
                  />
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="caption" color="text.secondary">
                    * SKU and Barcode will be generated automatically
                  </Typography>
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setVariantOpen(false)}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={createVariantMutation.isPending}>
                Add Variant
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Details Dialog */}
        <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle>Article Details - {selectedArticle?.articleName}</DialogTitle>
          <DialogContent>
            {selectedArticle && (
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Article Number</Typography>
                  <Typography variant="body1" fontWeight="bold">{selectedArticle.articleNumber}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">Category</Typography>
                  <Typography variant="body1">{selectedArticle.category || '-'}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Divider />
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="caption" color="text.secondary">Description</Typography>
                  <Typography variant="body2">{selectedArticle.description || '-'}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Divider />
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="subtitle2" gutterBottom>
                    Variants ({selectedArticle.articleVariants?.length || 0})
                  </Typography>
                  {selectedArticle.articleVariants && selectedArticle.articleVariants.length > 0 ? (
                    <TableContainer component={Paper} variant="outlined">
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell><strong>SKU</strong></TableCell>
                            <TableCell><strong>Color</strong></TableCell>
                            <TableCell><strong>Size</strong></TableCell>
                            <TableCell><strong>Barcode</strong></TableCell>
                            <TableCell align="right"><strong>Stock</strong></TableCell>
                            <TableCell align="right"><strong>Produced</strong></TableCell>
                            <TableCell align="right"><strong>Sold</strong></TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {selectedArticle.articleVariants.map((variant: any) => (
                            <TableRow key={variant.id}>
                              <TableCell fontFamily="monospace">{variant.sku}</TableCell>
                              <TableCell>{variant.colorName}</TableCell>
                              <TableCell>{variant.sizeName}</TableCell>
                              <TableCell fontFamily="monospace">{variant.barcode}</TableCell>
                              <TableCell align="right">{variant.stockQty}</TableCell>
                              <TableCell align="right">{variant.producedQty}</TableCell>
                              <TableCell align="right">{variant.soldQty}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  ) : (
                    <Typography variant="body2" color="text.secondary">No variants</Typography>
                  )}
                </Grid>
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDetailsOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>

        {/* Article Ledger View */}
        {selectedArticle && (
          <ArticleLedgerView
            open={ledgerOpen}
            onClose={() => setLedgerOpen(false)}
            articleId={selectedArticle.id}
            articleName={selectedArticle.articleName}
            articleNumber={selectedArticle.articleNumber}
          />
        )}
      </Box>
    </DashboardLayout>
  );
}
