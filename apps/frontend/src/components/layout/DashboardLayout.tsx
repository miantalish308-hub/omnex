'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  Typography,
  Divider,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Menu,
  MenuItem,
  Collapse,
  CircularProgress,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  Inventory as InventoryIcon,
  ContentCut as ContentCutIcon,
  ColorLens as ColorLensIcon,
  LocalShipping as LocalShippingIcon,
  ShoppingCart as ShoppingCartIcon,
  AccountBalance as AccountBalanceIcon,
  Assessment as AssessmentIcon,
  QrCode as QrCodeIcon,
  Settings as SettingsIcon,
  ExpandLess,
  ExpandMore,
  Logout as LogoutIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import { useAuthStore } from '@/store/authStore';

const drawerWidth = 280;

interface MenuItem {
  title: string;
  icon: React.ReactElement;
  path?: string;
  children?: { title: string; path: string }[];
}

const menuItems: MenuItem[] = [
  {
    title: 'Dashboard',
    icon: <DashboardIcon />,
    path: '/dashboard',
  },
  {
    title: 'Material & Production',
    icon: <InventoryIcon />,
    children: [
      { title: 'Yarn Management', path: '/yarn' },
      { title: 'Knitting', path: '/knitting' },
      { title: 'Dyeing', path: '/dyeing' },
      { title: 'Fabric Store', path: '/fabric' },
      { title: 'Articles & SKU', path: '/articles' },
      { title: 'Cutting', path: '/cutting' },
      { title: 'Printing & Embroidery', path: '/printing' },
      { title: 'Bundling', path: '/bundling' },
    ],
  },
  {
    title: 'Sales & Dispatch',
    icon: <ShoppingCartIcon />,
    children: [
      { title: 'Sales Orders', path: '/sales' },
      { title: 'Dispatch', path: '/dispatch' },
      { title: 'Shipments', path: '/shipments' },
    ],
  },
  {
    title: 'Barcode & Scanning',
    icon: <QrCodeIcon />,
    children: [
      { title: 'Barcode Generator', path: '/barcode/generate' },
      { title: 'Barcode Scanner', path: '/barcode/scan' },
      { title: 'Stock Movement', path: '/barcode/stock-movement' },
    ],
  },
  {
    title: 'Finance & Ledger',
    icon: <AccountBalanceIcon />,
    children: [
      { title: 'Customers & Vendors', path: '/entities' },
      { title: 'Ledger', path: '/ledger' },
      { title: 'Payments', path: '/payments' },
      { title: 'Cheques', path: '/cheques' },
      { title: 'Daily Report', path: '/finance/daily' },
    ],
  },
  {
    title: 'Reports',
    icon: <AssessmentIcon />,
    children: [
      { title: 'Yarn Report', path: '/reports/yarn' },
      { title: 'Wastage Report', path: '/reports/wastage' },
      { title: 'Fabric Report', path: '/reports/fabric' },
      { title: 'Cutting Report', path: '/reports/cutting' },
      { title: 'Sales Report', path: '/reports/sales' },
      { title: 'Ledger Report', path: '/reports/ledger' },
    ],
  },
  {
    title: 'Settings',
    icon: <SettingsIcon />,
    children: [
      { title: 'Users', path: '/settings/users' },
      { title: 'Profile', path: '/settings/profile' },
    ],
  },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, clearAuth, isAuthenticated, token, _hasHydrated } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [openMenus, setOpenMenus] = useState<{ [key: string]: boolean }>({});

  // Check authentication after hydration
  useEffect(() => {
    if (_hasHydrated && (!isAuthenticated || !token)) {
      console.log('Not authenticated, redirecting to login...');
      router.push('/login');
    }
  }, [_hasHydrated, isAuthenticated, token, router]);

  // Show loading while hydrating or checking auth
  if (!_hasHydrated || !isAuthenticated || !token) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleProfileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    clearAuth();
    router.push('/login');
  };

  const handleMenuClick = (title: string) => {
    setOpenMenus((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  };

  const handleNavigate = (path: string) => {
    router.push(path);
    if (mobileOpen) {
      setMobileOpen(false);
    }
  };

  const drawer = (
    <Box>
      <Toolbar sx={{ bgcolor: 'primary.main', color: 'white' }}>
        <Typography variant="h6" noWrap component="div" fontWeight="bold">
          Omnex ERP
        </Typography>
      </Toolbar>
      <Divider />
      <List>
        {menuItems.map((item) => (
          <Box key={item.title}>
            <ListItem disablePadding>
              <ListItemButton
                onClick={() => {
                  if (item.path) {
                    handleNavigate(item.path);
                  } else {
                    handleMenuClick(item.title);
                  }
                }}
              >
                <ListItemIcon>{item.icon}</ListItemIcon>
                <ListItemText primary={item.title} />
                {item.children && (
                  openMenus[item.title] ? <ExpandLess /> : <ExpandMore />
                )}
              </ListItemButton>
            </ListItem>
            {item.children && (
              <Collapse in={openMenus[item.title]} timeout="auto" unmountOnExit>
                <List component="div" disablePadding>
                  {item.children.map((child) => (
                    <ListItemButton
                      key={child.title}
                      sx={{ pl: 4 }}
                      onClick={() => handleNavigate(child.path)}
                    >
                      <ListItemText primary={child.title} />
                    </ListItemButton>
                  ))}
                </List>
              </Collapse>
            )}
          </Box>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar
        position="fixed"
        sx={{
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            Garment Manufacturing ERP
          </Typography>
          <IconButton color="inherit" onClick={handleProfileMenuOpen}>
            <Avatar sx={{ width: 32, height: 32, bgcolor: 'secondary.main' }}>
              {user?.firstName?.charAt(0)}
            </Avatar>
          </IconButton>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleProfileMenuClose}
          >
            <MenuItem disabled>
              <Typography variant="body2">
                {user?.firstName} {user?.lastName}
              </Typography>
            </MenuItem>
            <MenuItem disabled>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                {(user?.roles || (user?.role ? [user.role] : [])).map((role: string) => (
                  <Typography key={role} variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>
                    {role}
                  </Typography>
                ))}
              </Box>
            </MenuItem>
            <Divider />
            <MenuItem onClick={() => { handleProfileMenuClose(); handleNavigate('/settings/profile'); }}>
              <ListItemIcon>
                <PersonIcon fontSize="small" />
              </ListItemIcon>
              Profile
            </MenuItem>
            <MenuItem onClick={handleLogout}>
              <ListItemIcon>
                <LogoutIcon fontSize="small" />
              </ListItemIcon>
              Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>
      <Box
        component="nav"
        sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          minHeight: '100vh',
          bgcolor: 'background.default',
        }}
      >
        <Toolbar />
        {children}
      </Box>
    </Box>
  );
}

