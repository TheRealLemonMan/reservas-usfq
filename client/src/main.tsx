import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/app.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <div className="fondo-ambiental" aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </div>
    <App />
  </StrictMode>
);
