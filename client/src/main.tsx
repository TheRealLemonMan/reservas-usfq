import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/liquid-glass.css';
import './styles/app.css';
import App from './App.tsx';
import { FondoDinamico } from './components/FondoDinamico';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FondoDinamico />
    <App />
  </StrictMode>
);
