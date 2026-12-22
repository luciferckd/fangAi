import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/manrope';
import './index.css';
import router from './routers/routes';
import SnackbarProvider from './contexts/SnackbarContext';

document.documentElement.dataset.theme =
  localStorage.getItem('fang_theme') || 'light';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SnackbarProvider>
      <RouterProvider router={router} />
    </SnackbarProvider>
  </StrictMode>,
);
