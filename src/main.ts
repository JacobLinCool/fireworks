import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
import { game } from './lib/game.svelte';
import { router } from './lib/router.svelte';

router.start();
game.start();
mount(App, { target: document.getElementById('app')! });
