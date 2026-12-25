import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Only register Service Worker over HTTPS or localhost so offline single-file HTML works safely
if (
  typeof window !== 'undefined' &&
  (window.location.protocol === 'https:' ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1')
) {
  registerSW({immediate: true});
}

createRoot(document.getElementById('root')!).render(<App />);
