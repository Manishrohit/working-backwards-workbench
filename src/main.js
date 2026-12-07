import { initApp } from './app.js';

const app = initApp();

// Only download the cloud code (Amplify, ~250 KB) when a backend has been deployed.
const outputs = import.meta.glob('/amplify_outputs.json');
const bar = document.getElementById('account');
if (Object.keys(outputs).length === 0) {
  bar.innerHTML = '<span class="muted-light">Private by design: your drafts stay in this browser</span>';
} else {
  import('./cloud.js')
    .then((m) => m.initCloud(app))
    .catch((e) => {
      console.error('Cloud unavailable; running local-only', e);
      bar.innerHTML = '<span class="muted-light">Private by design: your drafts stay in this browser</span>';
    });
}
