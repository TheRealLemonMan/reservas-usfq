import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/liquid-glass.css';
import './styles/app.css';
import App from './App.tsx';
import { FondoDinamico } from './components/FondoDinamico';
import { FondoFluido } from './components/FondoFluido';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FondoFluido />
    <FondoDinamico />
    <App />
  </StrictMode>
);
