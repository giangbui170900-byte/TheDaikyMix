import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import ProductReportApp from './ProductReportApp';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProductReportApp />
  </StrictMode>
);
