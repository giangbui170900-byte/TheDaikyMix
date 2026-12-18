import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import AiWorkforceApp from './AiWorkforceApp';
import ErrorBoundary from './components/ErrorBoundary';
import {WorkspaceProvider} from './context/WorkspaceContext';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <WorkspaceProvider>
        <AiWorkforceApp />
      </WorkspaceProvider>
    </ErrorBoundary>
  </StrictMode>,
);
