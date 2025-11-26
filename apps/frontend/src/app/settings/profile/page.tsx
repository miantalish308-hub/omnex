'use client';

import { Box, Typography, Card, CardContent } from '@mui/material';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuthStore } from '@/store/authStore';

export default function ProfilePage() {
  const { user } = useAuthStore();

  return (
    <DashboardLayout>
      <Box>
        <Typography variant="h4" gutterBottom fontWeight="bold">
          My Profile
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          View and update your profile information
        </Typography>
        
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              User Information
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" color="text.secondary">Name</Typography>
              <Typography variant="body1" gutterBottom>
                {user?.firstName} {user?.lastName}
              </Typography>
              
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>Email</Typography>
              <Typography variant="body1" gutterBottom>
                {user?.email}
              </Typography>
              
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>Roles</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                {(user?.roles || (user?.role ? [user.role] : [])).map((role: string) => (
                  <Typography key={role} variant="body1" component="span" sx={{ 
                    px: 1.5, 
                    py: 0.5, 
                    bgcolor: 'primary.lighter', 
                    borderRadius: 1,
                    fontWeight: 'medium'
                  }}>
                    {role}
                  </Typography>
                ))}
              </Box>
              
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>User ID</Typography>
              <Typography variant="body1" gutterBottom fontFamily="monospace">
                {user?.id}
              </Typography>
            </Box>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent>
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="body1" color="text.secondary">
                🔄 Profile editing and password change features coming soon!
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </DashboardLayout>
  );
}

