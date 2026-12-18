import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import SupplierRfqApp from './SupplierRfqApp';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SupplierRfqApp />
  </StrictMode>
);
