import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './styles/index.css'

// Load the AdSense script only in production and only when a publisher id is
// configured (VITE_ADSENSE_CLIENT, e.g. ca-pub-1234567890123456). Keeps dev
// builds clean and makes ads a pure config switch. See docs/ADSENSE_SETUP.md.
const ADSENSE_CLIENT = import.meta.env.VITE_ADSENSE_CLIENT as string | undefined;
if (import.meta.env.PROD && ADSENSE_CLIENT) {
  const s = document.createElement('script');
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
  s.async = true;
  s.crossOrigin = 'anonymous';
  document.head.appendChild(s);
}

createRoot(document.getElementById("root")!).render(<App />);
