import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/manrope';
import './index.css';
import router from './routers/routes';
import SnackbarProvider from './contexts/SnackbarContext';
import Preferences from './contexts/Preferences';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Preferences>
      <SnackbarProvider>
        <RouterProvider router={router} />
      </SnackbarProvider>
    </Preferences>
  </StrictMode>,
);
