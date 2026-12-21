import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
// Fonts are bundled with the site (no Google Fonts request), so the security policy can stay "self only".
import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource/manrope/300.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/500.css';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/700.css';
import App from './App';
import './index.css';

/**
 * Anti-clickjacking: GitHub Pages can't send X-Frame-Options / frame-ancestors headers,
 * so refuse to run inside another site's frame and offer a link to open the real site instead.
 */
function isFramed() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

const root = document.getElementById('root')!;
if (isFramed()) {
  const a = document.createElement('a');
  a.href = window.location.href;
  a.target = '_top';
  a.rel = 'noopener';
  a.textContent = 'Open SAARAN Ceramics in a new window';
  a.style.cssText = 'display:block;padding:40px;font:16px system-ui;text-align:center;color:#A66F4D';
  root.replaceChildren(a);
} else {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}>
        <App />
      </BrowserRouter>
    </React.StrictMode>,
  );
}
