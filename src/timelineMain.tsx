import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import TimelineApp from './TimelineApp';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TimelineApp />
  </StrictMode>
);
