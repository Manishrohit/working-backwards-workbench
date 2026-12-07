import { initApp } from './app.js';
import { initCloud } from './cloud.js';

const app = initApp();
initCloud(app).catch((e) => console.error('Cloud init failed; running local-only', e));
