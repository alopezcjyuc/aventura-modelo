import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import '@aventura/design-tokens/tokens.css';
import '../fonts.css';
import { registerServiceWorker } from '../pwa';
import './parent.css';

const container = document.getElementById('parent-root');
if (container) {
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

registerServiceWorker();
