'use client';

import { useState } from 'react';
import { 
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Card, CardContent, Chip, CircularProgress, IconButton,
  Switch, FormControlLabel, Checkbox, FormGroup, Alert, Tabs, Tab, Avatar
} from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { 
  Add as AddIcon, 
  Edit as EditIcon, 
  Delete as DeleteIcon,
  Lock as LockIcon,
  LockOpen as UnlockIcon,
  Security as SecurityIcon
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '@/lib/axios';
import { useForm, Controller } from 'react-hook-form';
import { useAuthStore } from '@/store/authStore';

// Define all modules and their permissions
const MODULES = [
  { id: 'dashboard', name: 'Dashboard', permissions: ['view'] },
  { id: 'yarn', name: 'Yarn Management', permissions: ['view', 'create', 'edit', 'delete'] },
  { id: 'fabric', name: 'Fabric Management', permissions: ['view', 'create', 'edit', 'delete'] },
  { id: 'articles', name: 'Articles & SKU', permissions: ['view', 'create', 'edit', 'delete'] },
  { id: 'sales', name: 'Sales Orders', permissions: ['view', 'create', 'edit', 'delete', 'approve'] },
  { id: 'entities', name: 'Customers & Vendors', permissions: ['view', 'create', 'edit', 'delete'] },
  { id: 'ledger', name: 'Ledger & Accounts', permissions: ['view', 'create', 'edit', 'delete', 'approve'] },
  { id: 'cheques', name: 'Cheque Management', permissions: ['view', 'create', 'edit', 'update_status'] },
  { id: 'reports', name: 'Reports', permissions: ['view', 'export'] },
  { id: 'production', name: 'Production', permissions: ['view', 'create', 'edit', 'delete'] },
  { id: 'barcode', name: 'Barcode & Scanning', permissions: ['view', 'generate', 'scan'] },
  { id: 'users', name: 'User Management', permissions: ['view', 'create', 'edit', 'delete', 'manage_permissions'] },
];

const USER_ROLES = [
  { value: 'ADMIN', label: 'Administrator', color: 'error' },
  { value: 'PRODUCTION_MANAGER', label: 'Production Manager', color: 'primary' },
  { value: 'STORE_MANAGER', label: 'Store Manager', color: 'info' },
  { value: 'CUTTING_SUPERVISOR', label: 'Cutting Supervisor', color: 'warning' },
  { value: 'PRINTING_EMBROIDERY_SUPERVISOR', label: 'Printing Supervisor', color: 'secondary' },
  { value: 'SALES_DISPATCH_MANAGER', label: 'Sales & Dispatch Manager', color: 'success' },
  { value: 'ACCOUNTS_FINANCE', label: 'Accounts & Finance', color: 'info' },
];

export default function UsersManagementPage() {
  const [open, setOpen] = useState(false);
  const [permissionsOpen, setPermissionsOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [tab, setTab] = useState(0);
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuthStore();
  const { register, handleSubmit, reset, control, watch, formState: { errors } } = useForm();
  const [selectedPermissions, setSelectedPermissions] = useState<any>({});

  // Check if current user is admin
  const isAdmin = currentUser?.roles?.includes('ADMIN') || currentUser?.role === 'ADMIN';

  const { data: users, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const response = await axios.get('/users');
      return response.data.data.users || [];
    },
    enabled: isAdmin,
  });

  const { data: activityLogs } = useQuery({
    queryKey: ['activity-logs'],
    queryFn: async () => {
      const response = await axios.get('/users/activity-logs');
      return response.data.data.logs || [];
    },
    enabled: isAdmin,
  });

  const createUserMutation = useMutation({
    mutationFn: async (data: any) => {
      return axios.post('/users', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setOpen(false);
      reset();
      alert('User created successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to create user'));
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ id, data }: any) => {
      return axios.patch(`/users/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setOpen(false);
      reset();
      alert('User updated successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to update user'));
    },
  });

  const updatePermissionsMutation = useMutation({
    mutationFn: async ({ id, permissions }: any) => {
      return axios.patch(`/users/${id}/permissions`, { permissions });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setPermissionsOpen(false);
      alert('Permissions updated successfully!');
    },
    onError: (error: any) => {
      alert('Error: ' + (error.response?.data?.message || 'Failed to update permissions'));
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: any) => {
      return axios.patch(`/users/${id}/toggle-active`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      alert('User status updated!');
    },
  });

  const onSubmit = (formData: any) => {
    // Ensure roles array is sent
    const submitData = {
      ...formData,
      roles: formData.roles || (formData.role ? [formData.role] : []),
    };
    // Remove single role field if roles array exists
    if (submitData.roles && submitData.roles.length > 0) {
      delete submitData.role;
    }
    
    if (selectedUser) {
      updateUserMutation.mutate({ id: selectedUser.id, data: submitData });
    } else {
      createUserMutation.mutate(submitData);
    }
  };

  const handleEditUser = (user: any) => {
    setSelectedUser(user);
    // Prepare user data with roles array
    const userData = {
      ...user,
      roles: user.roles || (user.role ? [user.role] : []),
    };
    reset(userData);
    setOpen(true);
  };

  const handleManagePermissions = (user: any) => {
    setSelectedUser(user);
    setSelectedPermissions(user.permissions || {});
    setPermissionsOpen(true);
  };

  const handlePermissionChange = (moduleId: string, permission: string, checked: boolean) => {
    setSelectedPermissions((prev: any) => ({
      ...prev,
      [moduleId]: {
        ...prev[moduleId],
        [permission]: checked,
      },
    }));
  };

  const handleSavePermissions = () => {
    updatePermissionsMutation.mutate({
      id: selectedUser.id,
      permissions: selectedPermissions,
    });
  };

  if (!isAdmin) {
    return (
      <DashboardLayout>
        <Card>
          <CardContent>
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <LockIcon sx={{ fontSize: 80, color: 'error.main', mb: 2 }} />
              <Typography variant="h5" gutterBottom color="error">
                Access Denied
              </Typography>
              <Typography variant="body1" color="text.secondary">
                You don't have permission to access user management.
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Contact your system administrator for access.
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom fontWeight="bold">
              User Management
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Create users and manage permissions for your team
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setSelectedUser(null);
              reset({});
              setOpen(true);
            }}
          >
            Create User
          </Button>
        </Box>

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">
                  Total Users
                </Typography>
                <Typography variant="h4" color="primary">
                  {users?.length || 0}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">
                  Active Users
                </Typography>
                <Typography variant="h4" color="success.main">
                  {users?.filter((u: any) => u.isActive).length || 0}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">
                  Inactive Users
                </Typography>
                <Typography variant="h4" color="error.main">
                  {users?.filter((u: any) => !u.isActive).length || 0}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="caption" color="text.secondary">
                  Administrators
                </Typography>
                <Typography variant="h4" color="warning.main">
                  {users?.filter((u: any) => 
                    (u.roles && u.roles.includes('ADMIN')) || u.role === 'ADMIN'
                  ).length || 0}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
          <Tab label="All Users" />
          <Tab label="Activity Logs" />
        </Tabs>

        {tab === 0 && (
          isLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell><strong>User</strong></TableCell>
                    <TableCell><strong>Email</strong></TableCell>
                    <TableCell><strong>Role</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Last Login</strong></TableCell>
                    <TableCell><strong>Created</strong></TableCell>
                    <TableCell><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {users?.map((user: any) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Avatar sx={{ bgcolor: 'primary.main' }}>
                            {user.firstName.charAt(0)}
                          </Avatar>
                          <Box>
                            <Typography variant="body2" fontWeight="bold">
                              {user.firstName} {user.lastName}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              ID: {user.id.slice(0, 8)}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {(user.roles || (user.role ? [user.role] : [])).map((role: string) => (
                            <Chip
                              key={role}
                              label={USER_ROLES.find(r => r.value === role)?.label || role}
                              size="small"
                              color={USER_ROLES.find(r => r.value === role)?.color as any || 'default'}
                            />
                          ))}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={user.isActive ? 'Active' : 'Inactive'}
                          size="small"
                          color={user.isActive ? 'success' : 'default'}
                          icon={user.isActive ? <UnlockIcon /> : <LockIcon />}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption">
                          {user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <IconButton
                            size="small"
                            onClick={() => handleEditUser(user)}
                            title="Edit User"
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleManagePermissions(user)}
                            title="Manage Permissions"
                          >
                            <SecurityIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            color={user.isActive ? 'error' : 'success'}
                            onClick={() => toggleActiveMutation.mutate({ id: user.id, isActive: !user.isActive })}
                            title={user.isActive ? 'Deactivate' : 'Activate'}
                          >
                            {user.isActive ? <LockIcon fontSize="small" /> : <UnlockIcon fontSize="small" />}
                          </IconButton>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )
        )}

        {tab === 1 && (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell><strong>User</strong></TableCell>
                  <TableCell><strong>Action</strong></TableCell>
                  <TableCell><strong>Module</strong></TableCell>
                  <TableCell><strong>Details</strong></TableCell>
                  <TableCell><strong>IP Address</strong></TableCell>
                  <TableCell><strong>Time</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {activityLogs?.map((log: any) => (
                  <TableRow key={log.id}>
                    <TableCell>{log.user?.firstName} {log.user?.lastName}</TableCell>
                    <TableCell>{log.action}</TableCell>
                    <TableCell>
                      <Chip label={log.module} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption">
                        {JSON.stringify(log.details || {})}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" fontFamily="monospace">
                        {log.ipAddress || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption">
                        {new Date(log.createdAt).toLocaleString()}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* Create/Edit User Dialog */}
        <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogTitle>
              {selectedUser ? 'Edit User' : 'Create New User'}
            </DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="First Name"
                    {...register('firstName', { required: 'Required' })}
                    error={!!errors.firstName}
                    helperText={errors.firstName?.message as string}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Last Name"
                    {...register('lastName', { required: 'Required' })}
                    error={!!errors.lastName}
                    helperText={errors.lastName?.message as string}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Email"
                    type="email"
                    {...register('email', { required: 'Required' })}
                    error={!!errors.email}
                    helperText={errors.email?.message as string}
                  />
                </Grid>
                {!selectedUser && (
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Password"
                      type="password"
                      {...register('password', { required: !selectedUser ? 'Required' : false, minLength: 6 })}
                      error={!!errors.password}
                      helperText={errors.password?.message as string || 'Minimum 6 characters'}
                    />
                  </Grid>
                )}
                <Grid item xs={12}>
                  <Controller
                    name="roles"
                    control={control}
                    rules={{ required: 'At least one role is required' }}
                    defaultValue={selectedUser?.roles || (selectedUser?.role ? [selectedUser.role] : [])}
                    render={({ field }) => (
                      <FormGroup>
                        <Typography variant="body2" sx={{ mb: 1, fontWeight: 'bold' }}>
                          Roles *
                        </Typography>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          {USER_ROLES.map((role) => (
                            <FormControlLabel
                              key={role.value}
                              control={
                                <Checkbox
                                  checked={field.value?.includes(role.value) || false}
                                  onChange={(e) => {
                                    const currentRoles = field.value || [];
                                    if (e.target.checked) {
                                      field.onChange([...currentRoles, role.value]);
                                    } else {
                                      field.onChange(currentRoles.filter((r: string) => r !== role.value));
                                    }
                                  }}
                                />
                              }
                              label={
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <Chip
                                    label={role.label}
                                    size="small"
                                    color={role.color as any}
                                    variant="outlined"
                                  />
                                </Box>
                              }
                            />
                          ))}
                        </Box>
                        {errors.roles && (
                          <Typography variant="caption" color="error" sx={{ mt: 0.5 }}>
                            {errors.roles.message as string}
                          </Typography>
                        )}
                      </FormGroup>
                    )}
                  />
                </Grid>
                <Grid item xs={12}>
                  <Controller
                    name="isActive"
                    control={control}
                    defaultValue={true}
                    render={({ field }) => (
                      <FormControlLabel
                        control={<Switch {...field} checked={field.value} />}
                        label="Active User"
                      />
                    )}
                  />
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button 
                type="submit" 
                variant="contained" 
                disabled={createUserMutation.isPending || updateUserMutation.isPending}
              >
                {selectedUser ? 'Update User' : 'Create User'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Permissions Management Dialog */}
        <Dialog open={permissionsOpen} onClose={() => setPermissionsOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle>
            Manage Permissions - {selectedUser?.firstName} {selectedUser?.lastName}
          </DialogTitle>
          <DialogContent>
            <Alert severity="info" sx={{ mb: 3 }}>
              Configure specific permissions for each module. Users can only access features they have permissions for.
            </Alert>
            <Grid container spacing={2}>
              {MODULES.map((module) => (
                <Grid item xs={12} key={module.id}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                        {module.name}
                      </Typography>
                      <FormGroup row>
                        {module.permissions.map((permission) => (
                          <FormControlLabel
                            key={permission}
                            control={
                              <Checkbox
                                checked={selectedPermissions[module.id]?.[permission] || false}
                                onChange={(e) => handlePermissionChange(module.id, permission, e.target.checked)}
                              />
                            }
                            label={permission.toUpperCase().replace('_', ' ')}
                          />
                        ))}
                      </FormGroup>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setPermissionsOpen(false)}>Cancel</Button>
            <Button 
              variant="contained" 
              onClick={handleSavePermissions}
              disabled={updatePermissionsMutation.isPending}
            >
              Save Permissions
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </DashboardLayout>
  );
}
