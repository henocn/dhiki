import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource-variable/fraunces/opsz-italic.css';
import '@fontsource-variable/figtree/wght.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App.jsx';
import { ToastsProvider } from './components/Toasts.jsx';
import { UrgenceProvider } from './components/urgence/UrgenceContext.jsx';
import './styles/index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ToastsProvider>
        <UrgenceProvider>
          <App />
        </UrgenceProvider>
      </ToastsProvider>
    </BrowserRouter>
  </StrictMode>,
);
