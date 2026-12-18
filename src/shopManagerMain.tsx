import {createRoot} from 'react-dom/client';
import ShopManagerApp from './ShopManagerApp.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import {WorkspaceProvider} from './context/WorkspaceContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <WorkspaceProvider>
      <ShopManagerApp />
    </WorkspaceProvider>
  </ErrorBoundary>,
);
