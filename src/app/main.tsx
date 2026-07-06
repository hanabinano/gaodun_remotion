import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles.css';
import {App} from './App';

const remotionStaticBase = import.meta.env.BASE_URL.replace(/\/$/, '');

if (remotionStaticBase) {
  (window as Window & {remotion_staticBase: string}).remotion_staticBase =
    remotionStaticBase;
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
