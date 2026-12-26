import { defineVisAnimaElement } from '@vis-anima/player';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';
import '@fontsource/saira-semi-condensed/latin-500.css';
import '@fontsource/saira-semi-condensed/latin-ext-500.css';
import '@fontsource/saira-semi-condensed/latin-600.css';
import '@fontsource/saira-semi-condensed/latin-ext-600.css';
import '@fontsource/saira-semi-condensed/latin-700.css';
import '@fontsource/saira-semi-condensed/latin-ext-700.css';
import './styles.css';

defineVisAnimaElement();

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element.');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
