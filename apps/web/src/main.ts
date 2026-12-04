import './ui/styles/app.css';
import { createApp } from './app';

const canvas = document.getElementById('sky');
const ui = document.getElementById('app');
if (canvas instanceof HTMLCanvasElement && ui) {
  createApp(canvas, ui);
}
