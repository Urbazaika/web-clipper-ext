const DEFAULT_SETTINGS = {
  badgeColor: '#1f1f1f',
  maxItems: 50,
  autoMarkRead: true
};

export async function getClips() {
  const { clips = [] } = await chrome.storage.local.get({ clips: [] });
  return clips;
}

export async function addClip(data) {
  const clips = await getClips();
  const settings = await getSettings();

  const duplicate = clips.find(
    (c) => c.url === data.url && c.text === data.text
  );
  if (duplicate) {
    return { added: false, reason: 'duplicate' };
  }

  const newClip = {
    id: crypto.randomUUID(),
    type: data.type,
    text: data.text || '',
    title: data.title || '',
    url: data.url || '',
    createdAt: new Date().toISOString(),
    read: false
  };

  const updated = [newClip, ...clips];

  if (updated.length > settings.maxItems) {
    updated.splice(settings.maxItems);
  }

  await chrome.storage.local.set({ clips: updated });
  return { added: true, clip: newClip };
}

export async function removeClip(id) {
  const clips = await getClips();
  const filtered = clips.filter((c) => c.id !== id);
  await chrome.storage.local.set({ clips: filtered });
}

export async function toggleClipRead(id) {
  const clips = await getClips();
  const clip = clips.find((c) => c.id === id);
  if (clip) {
    clip.read = !clip.read;
    await chrome.storage.local.set({ clips });
  }
}

export async function clearReadClips() {
  const clips = await getClips();
  const unread = clips.filter((c) => !c.read);
  await chrome.storage.local.set({ clips: unread });
}

export async function getSettings() {
  const { settings } = await chrome.storage.sync.get({ settings: DEFAULT_SETTINGS });
  return { ...DEFAULT_SETTINGS, ...settings };
}

export async function saveSettings(newSettings) {
  const current = await getSettings();
  const merged = { ...current, ...newSettings };
  await chrome.storage.sync.set({ settings: merged });
  return merged;
}