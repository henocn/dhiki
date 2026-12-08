import '@fontsource-variable/bricolage-grotesque/opsz.css';
import '@fontsource-variable/figtree/wght.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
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
