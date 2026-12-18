import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import TechnicalManualApp from './TechnicalManualApp';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TechnicalManualApp />
  </StrictMode>
);
