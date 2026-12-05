import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './Styles/Global.css';

document.addEventListener('contextmenu', (Event) => Event.preventDefault());

const RootElement = document.getElementById('Root');
if (!RootElement) throw new Error('Root element #Root was not found');

ReactDOM.createRoot(RootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
