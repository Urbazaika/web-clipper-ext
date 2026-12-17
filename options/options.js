import { getSettings, saveSettings } from '../utils/storage.js';

const form = document.getElementById('settings-form');
const badgeColorInput = document.getElementById('badge-color');
const maxItemsInput = document.getElementById('max-items');
const autoMarkReadInput = document.getElementById('auto-mark-read');
const message = document.getElementById('message');

async function loadSettings() {
  const settings = await getSettings();
  badgeColorInput.value = settings.badgeColor;
  maxItemsInput.value = settings.maxItems;
  autoMarkReadInput.checked = settings.autoMarkRead;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  await saveSettings({
    badgeColor: badgeColorInput.value,
    maxItems: parseInt(maxItemsInput.value, 10),
    autoMarkRead: autoMarkReadInput.checked
  });
  message.style.display = 'block';
  setTimeout(() => {
    message.style.display = 'none';
  }, 2000);
});

loadSettings();