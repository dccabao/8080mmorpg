import { createRoot } from 'react-dom/client';
import { boot } from './app';
import './styles.css';
import { App } from './ui/App';

createRoot(document.getElementById('root')!).render(<App />);
void boot();
