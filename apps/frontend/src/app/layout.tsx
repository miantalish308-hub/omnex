'use client';

import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SnackbarProvider } from 'notistack';
import { GlobalStyles } from '@mui/material';
import theme from '@/theme/theme';
import { useState } from 'react';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  }));

  return (
    <html lang="en">
      <body>
        <AppRouterCacheProvider>
          <ThemeProvider theme={theme}>
            <CssBaseline />
            <GlobalStyles
              styles={{
                '.MuiDialog-root': {
                  zIndex: '1300 !important',
                },
                '.MuiDialog-container': {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                },
                '.MuiDialog-paper': {
                  position: 'relative',
                  zIndex: 1300,
                  margin: 16,
                  maxHeight: 'calc(100% - 32px)',
                  display: 'flex',
                  flexDirection: 'column',
                },
                '.MuiDialogContent-root': {
                  flex: '1 1 auto',
                  overflowY: 'auto',
                  padding: '20px 24px',
                  position: 'relative',
                  '&:first-of-type': {
                    paddingTop: '20px',
                  },
                  '& .MuiGrid-container': {
                    margin: '0 !important',
                    width: '100% !important',
                  },
                  '& .MuiGrid-item': {
                    padding: '8px !important',
                  },
                  '& .MuiTextField-root': {
                    width: '100%',
                    marginBottom: 0,
                    marginTop: 0,
                    '& .MuiInputBase-root': {
                      position: 'relative',
                      zIndex: 1,
                    },
                    '& .MuiInputLabel-root': {
                      position: 'relative',
                      zIndex: 1,
                    },
                  },
                  '& .MuiFormControl-root': {
                    width: '100%',
                    position: 'relative',
                    zIndex: 1,
                  },
                },
                '.MuiDialogTitle-root': {
                  flex: '0 0 auto',
                  padding: '20px 24px 16px',
                },
                '.MuiDialogActions-root': {
                  flex: '0 0 auto',
                  padding: '8px 24px 20px',
                },
                '.MuiBackdrop-root': {
                  zIndex: '1299 !important',
                },
                'form': {
                  display: 'flex',
                  flexDirection: 'column',
                  height: '100%',
                  minHeight: 0,
                },
                '.MuiDialog form': {
                  display: 'flex',
                  flexDirection: 'column',
                  height: '100%',
                  overflow: 'hidden',
                },
              }}
            />
            <QueryClientProvider client={queryClient}>
              <SnackbarProvider maxSnack={3} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
                {children}
              </SnackbarProvider>
            </QueryClientProvider>
          </ThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}

