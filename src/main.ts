import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
import { game } from './lib/game.svelte';
import { i18n } from './lib/i18n.svelte';
import { router } from './lib/router.svelte';

router.start();
game.start();
await i18n.start();
mount(App, { target: document.getElementById('app')! });
