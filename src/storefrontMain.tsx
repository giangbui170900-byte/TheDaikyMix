import {createRoot} from 'react-dom/client';
import StorefrontApp from './StorefrontApp.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <StorefrontApp />
  </ErrorBoundary>,
);
