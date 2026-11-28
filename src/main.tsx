import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource-variable/archivo/wght.css";
import "./styles.css";
import "./cinematic.css";
import "./motion.css";
import "./brand-experience.css";
import "./interactive-sections.css";
import "./wave-faq.css";
import "./service-catalog.css";
import "./inner-pages.css";
import App from "./App";
import { installPreloadRecovery } from './preload-recovery';

const showInitializationFailure = installPreloadRecovery();

async function start() {
  // Download only the page family being visited; the existing HTML stays readable.
  const { default: content } = window.location.pathname === '/' ? await import('./HomePage') : await import('./InnerPages');
  const root = document.getElementById('root')!;
  const app = <React.StrictMode><App content={content}/></React.StrictMode>;
  if (root.hasChildNodes()) ReactDOM.hydrateRoot(root, app);
  else ReactDOM.createRoot(root).render(app);
}
void start().catch(error => {
  console.error('NasyrTech could not initialize its page interactions.', error);
  showInitializationFailure();
});

import "./showcase.css";

import "./visual-refresh.css";
import './catalog-pages.css';
import './service-refinement.css';
import './brand-intro.css';
import './performance.css';
