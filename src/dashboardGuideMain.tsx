import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import DashboardGuideApp from './DashboardGuideApp';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DashboardGuideApp />
  </StrictMode>
);
