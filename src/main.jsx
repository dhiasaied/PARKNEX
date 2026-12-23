import { createRoot } from 'react-dom/client';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import './styles/base.css';
import './styles/site.css';
import './styles/drawer.css';
import './styles/panel.css';
import App from './App.jsx';

// Bay numbers and signs are painted on canvases, so their font has to be ready first.
const fonts = ['600', '700', '800'].map((w) => document.fonts.load(`${w} 40px "Barlow Condensed"`));
Promise.allSettled(fonts).then(() => createRoot(document.getElementById('root')).render(<App />));
