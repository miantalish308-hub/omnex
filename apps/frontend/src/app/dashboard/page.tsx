'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Paper,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  LinearProgress,
  Button,
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Inventory as InventoryIcon,
  ShoppingCart as ShoppingCartIcon,
  AccountBalance as AccountBalanceIcon,
  People as PeopleIcon,
  LocalShipping as ShippingIcon,
  Warning as WarningIcon,
  Logout as LogoutIcon,
} from '@mui/icons-material';
import { useAuthStore } from '@/store/authStore';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useQuery } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82ca9d'];

export default function DashboardPage() {
  const router = useRouter();
  const { isAuthenticated, _hasHydrated, user, clearAuth } = useAuthStore();

  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) {
      router.push('/login');
    }
  }, [_hasHydrated, isAuthenticated, router]);

  // Fetch dashboard statistics
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const response = await axios.get('/dashboard/stats');
      return response.data.data || {};
    },
  });

  // Fetch sales chart data
  const { data: salesChart } = useQuery({
    queryKey: ['sales-chart'],
    queryFn: async () => {
      const response = await axios.get('/dashboard/sales-chart');
      return response.data.data || [];
    },
  });

  // Fetch recent activities
  const { data: activities } = useQuery({
    queryKey: ['recent-activities'],
    queryFn: async () => {
      const response = await axios.get('/dashboard/activities');
      return response.data.data || [];
    },
  });

  if (!_hasHydrated || !isAuthenticated) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (isLoading) {
    return (
      <DashboardLayout>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress />
        </Box>
      </DashboardLayout>
    );
  }

  // Mock data if API not ready
  const mockStats = {
    totalSales: stats?.totalSales || 2456000,
    salesGrowth: stats?.salesGrowth || 12.5,
    totalOrders: stats?.totalOrders || 145,
    ordersGrowth: stats?.ordersGrowth || 8.3,
    totalInventory: stats?.totalInventory || 45000,
    inventoryValue: stats?.inventoryValue || 3250000,
    cashBalance: stats?.cashBalance || 850000,
    bankBalance: stats?.bankBalance || 4250000,
    pendingOrders: stats?.pendingOrders || 23,
    lowStockItems: stats?.lowStockItems || 12,
    pendingPayments: stats?.pendingPayments || 8,
    activeCustomers: stats?.activeCustomers || 67,
  };

  const mockSalesData = salesChart || [
    { month: 'Jan', sales: 185000, orders: 45 },
    { month: 'Feb', sales: 220000, orders: 52 },
    { month: 'Mar', sales: 195000, orders: 48 },
    { month: 'Apr', sales: 265000, orders: 63 },
    { month: 'May', sales: 310000, orders: 71 },
    { month: 'Jun', sales: 295000, orders: 68 },
  ];

  const mockInventoryData = [
    { name: 'Yarn', value: 35, stock: 12500 },
    { name: 'Fabric', value: 28, stock: 8200 },
    { name: 'Finished Goods', value: 22, stock: 3400 },
    { name: 'WIP', value: 15, stock: 2100 },
  ];

  const mockActivities = activities || [
    { user: 'Admin User', action: 'Created Sales Order', module: 'Sales', time: '5 mins ago', type: 'success' },
    { user: 'Store Manager', action: 'Updated Inventory', module: 'Inventory', time: '12 mins ago', type: 'info' },
    { user: 'Accounts', action: 'Recorded Payment', module: 'Finance', time: '25 mins ago', type: 'success' },
    { user: 'Production Manager', action: 'Started Production Batch', module: 'Production', time: '1 hour ago', type: 'warning' },
    { user: 'Sales Manager', action: 'Added New Customer', module: 'CRM', time: '2 hours ago', type: 'info' },
  ];

  const handleLogout = () => {
    clearAuth();
    router.push('/login');
  };

  return (
    <DashboardLayout>
      <Box>
        {/* Welcome Header */}
        <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              Welcome back, {user?.firstName}! 👋
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Here's what's happening with your business today.
            </Typography>
          </Box>
          <Button
            variant="outlined"
            color="error"
            startIcon={<LogoutIcon />}
            onClick={handleLogout}
            sx={{ mt: 1 }}
          >
            Logout
          </Button>
        </Box>

        {/* Key Metrics Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          {/* Sales Card */}
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ height: '100%', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Box>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Total Sales
                    </Typography>
                    <Typography variant="h4" fontWeight="bold">
                      Rs {(mockStats.totalSales / 100000).toFixed(1)}L
                    </Typography>
                  </Box>
                  <ShoppingCartIcon sx={{ fontSize: 40, opacity: 0.8 }} />
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <TrendingUpIcon fontSize="small" />
                  <Typography variant="body2">
                    +{mockStats.salesGrowth}% from last month
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Orders Card */}
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ height: '100%', background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', color: 'white' }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Box>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Total Orders
                    </Typography>
                    <Typography variant="h4" fontWeight="bold">
                      {mockStats.totalOrders}
                    </Typography>
                  </Box>
                  <ShippingIcon sx={{ fontSize: 40, opacity: 0.8 }} />
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <TrendingUpIcon fontSize="small" />
                  <Typography variant="body2">
                    +{mockStats.ordersGrowth}% from last month
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Inventory Card */}
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ height: '100%', background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', color: 'white' }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Box>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Inventory Value
                    </Typography>
                    <Typography variant="h4" fontWeight="bold">
                      Rs {(mockStats.inventoryValue / 100000).toFixed(1)}L
                    </Typography>
                  </Box>
                  <InventoryIcon sx={{ fontSize: 40, opacity: 0.8 }} />
                </Box>
                <Typography variant="body2">
                  {mockStats.totalInventory} items in stock
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Balance Card */}
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ height: '100%', background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', color: 'white' }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Box>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Total Balance
                    </Typography>
                    <Typography variant="h4" fontWeight="bold">
                      Rs {((mockStats.cashBalance + mockStats.bankBalance) / 100000).toFixed(1)}L
                    </Typography>
                  </Box>
                  <AccountBalanceIcon sx={{ fontSize: 40, opacity: 0.8 }} />
                </Box>
                <Typography variant="body2">
                  Cash: Rs {(mockStats.cashBalance / 1000).toFixed(0)}K | Bank: Rs {(mockStats.bankBalance / 100000).toFixed(1)}L
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Charts Row */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          {/* Sales Trend Chart */}
          <Grid item xs={12} md={8}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom fontWeight="bold">
                  Sales & Orders Trend
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={mockSalesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip />
                    <Legend />
                    <Line yAxisId="left" type="monotone" dataKey="sales" stroke="#8884d8" strokeWidth={2} name="Sales (Rs)" />
                    <Line yAxisId="right" type="monotone" dataKey="orders" stroke="#82ca9d" strokeWidth={2} name="Orders" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>

          {/* Inventory Distribution */}
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom fontWeight="bold">
                  Inventory Distribution
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={mockInventoryData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {mockInventoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Alerts & Activities Row */}
        <Grid container spacing={3}>
          {/* Quick Alerts */}
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom fontWeight="bold">
                  Quick Alerts
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Paper sx={{ p: 2, bgcolor: 'warning.lighter', border: '1px solid', borderColor: 'warning.main' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <WarningIcon color="warning" />
                      <Typography variant="subtitle2" fontWeight="bold">
                        Low Stock Items
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {mockStats.lowStockItems} items are running low on stock
                    </Typography>
                  </Paper>

                  <Paper sx={{ p: 2, bgcolor: 'info.lighter', border: '1px solid', borderColor: 'info.main' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <ShippingIcon color="info" />
                      <Typography variant="subtitle2" fontWeight="bold">
                        Pending Orders
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {mockStats.pendingOrders} orders awaiting processing
                    </Typography>
                  </Paper>

                  <Paper sx={{ p: 2, bgcolor: 'error.lighter', border: '1px solid', borderColor: 'error.main' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <AccountBalanceIcon color="error" />
                      <Typography variant="subtitle2" fontWeight="bold">
                        Pending Payments
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {mockStats.pendingPayments} payments pending clearance
                    </Typography>
                  </Paper>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Recent Activities */}
          <Grid item xs={12} md={8}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom fontWeight="bold">
                  Recent Activities
                </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell><strong>User</strong></TableCell>
                        <TableCell><strong>Action</strong></TableCell>
                        <TableCell><strong>Module</strong></TableCell>
                        <TableCell><strong>Time</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {mockActivities.map((activity, index) => (
                        <TableRow key={index}>
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
                                {activity.user.charAt(0)}
                              </Avatar>
                              {activity.user}
                            </Box>
                          </TableCell>
                          <TableCell>{activity.action}</TableCell>
                          <TableCell>
                            <Chip label={activity.module} size="small" variant="outlined" />
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" color="text.secondary">
                              {activity.time}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </DashboardLayout>
  );
}
