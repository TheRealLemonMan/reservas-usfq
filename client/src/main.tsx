import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/app.css';
import App from './App.tsx';
import { FondoDinamico } from './components/FondoDinamico';
import { FiltroCristalLiquido } from './components/FiltroCristalLiquido';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FondoDinamico />
    <FiltroCristalLiquido />
    <App />
  </StrictMode>
);
