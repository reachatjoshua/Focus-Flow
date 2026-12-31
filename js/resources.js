import { loadResources, saveResources } from './storage.js';

const RESOURCE_TYPES = ['YouTube', 'Online PDF', 'Website', 'Google Drive', 'Online Course', 'Other'];

export function setupResources(data) {
  let resources = loadResources();
  let activeFilter = 'all';
  let editingResourceId = '';
  let typeWasChangedManually = false;

  const list = document.querySelector('#resource-list');
  const subjectFilters = document.querySelector('#resource-filters');
  const modal = document.querySelector('#resource-modal');
  const form = document.querySelector('#resource-form');
  const titleInput = document.querySelector('#resource-title');
  const urlInput = document.querySelector('#resource-url');
  const subjectInput = document.querySelector('#resource-subject');
  const typeInput = document.querySelector('#resource-type');
  const descriptionInput = document.querySelector('#resource-description');

  function getSubjectName(subjectId) {
    return data.subjects.find(subject => subject.id === subjectId)?.name || 'Other';
  }

  function subjectExists(subjectId) {
    return data.subjects.some(subject => subject.id === subjectId);
  }

  function buildFilters() {
    const filterOptions = [
      { id: 'all', label: 'All' },
      { id: 'favourites', label: 'Favourites' },
      ...data.subjects.map(subject => ({ id: `subject:${subject.id}`, label: subject.name })),
      { id: 'other', label: 'Other' }
    ];

    subjectFilters.innerHTML = filterOptions.map(option => `
      <button class="resource-filter ${activeFilter === option.id ? 'selected' : ''}"
        type="button" data-resource-filter="${escapeAttribute(option.id)}"
        aria-pressed="${activeFilter === option.id}">${escapeHtml(option.label)}</button>`).join('');

    subjectFilters.querySelectorAll('[data-resource-filter]').forEach(button => {
      button.addEventListener('click', () => {
        activeFilter = button.dataset.resourceFilter;
        render();
      });
    });
  }

  function buildSubjectOptions(selectedId = '') {
    subjectInput.innerHTML = '<option value="">Other (no subject)</option>' + data.subjects
      .map(subject => `<option value="${escapeAttribute(subject.id)}">${escapeHtml(subject.name)}</option>`)
      .join('');
    subjectInput.value = subjectExists(selectedId) ? selectedId : '';
  }

  function getVisibleResources() {
    return resources.filter(resource => {
      const matchesFilter = activeFilter === 'all'
        || (activeFilter === 'favourites' && resource.isFavourite)
        || (activeFilter === 'other' && !subjectExists(resource.subjectId))
        || activeFilter === `subject:${resource.subjectId}`;
      return matchesFilter;
    });
  }

  function render() {
    buildFilters();
    const visibleResources = getVisibleResources();
    list.innerHTML = visibleResources.length
      ? visibleResources.map(renderResource).join('')
      : `<div class="resource-empty"><strong>${resources.length ? 'No resources match this view.' : 'Your resource library is empty.'}</strong><span>${resources.length ? 'Try another search or filter.' : 'Add a learning link to keep it close by.'}</span></div>`;

    list.querySelectorAll('[data-resource-favourite]').forEach(button => {
      button.addEventListener('click', () => toggleFavourite(button.dataset.resourceFavourite));
    });
    list.querySelectorAll('[data-resource-menu]').forEach(button => {
      button.addEventListener('click', () => toggleRowMenu(button));
    });
    list.querySelectorAll('[data-resource-edit]').forEach(button => {
      button.addEventListener('click', () => openEditor(button.dataset.resourceEdit));
    });
    list.querySelectorAll('[data-resource-delete]').forEach(button => {
      button.addEventListener('click', () => deleteResource(button.dataset.resourceDelete));
    });
  }

  function renderResource(resource) {
    const subjectName = getSubjectName(resource.subjectId);
    return `
      <article class="resource-row">
        <button class="resource-star ${resource.isFavourite ? 'is-favourite' : ''}" type="button"
          data-resource-favourite="${escapeAttribute(resource.id)}"
          aria-label="${resource.isFavourite ? 'Remove from' : 'Add to'} favourites" aria-pressed="${resource.isFavourite}">★</button>
        <div class="resource-main">
          <a class="resource-title" href="${escapeAttribute(resource.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(resource.title)}</a>
          <div class="resource-meta"><span>${escapeHtml(resource.type)}</span><span>${escapeHtml(subjectName)}</span></div>
          ${resource.description ? `<p class="resource-description">${escapeHtml(resource.description)}</p>` : ''}
        </div>
        <a class="resource-open" href="${escapeAttribute(resource.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escapeAttribute(resource.title)} in a new tab">↗</a>
        <div class="resource-row-menu-wrap">
          <button class="resource-menu-button" type="button" data-resource-menu="${escapeAttribute(resource.id)}" aria-label="Resource options" aria-expanded="false">···</button>
          <div class="resource-row-menu" hidden>
            <button type="button" data-resource-edit="${escapeAttribute(resource.id)}">Edit</button>
            <button type="button" data-resource-delete="${escapeAttribute(resource.id)}">Delete</button>
          </div>
        </div>
      </article>`;
  }

  function openEditor(resourceId = '') {
    editingResourceId = resourceId;
    const resource = resources.find(item => item.id === resourceId);
    document.querySelector('#resource-modal-title').textContent = resource ? 'Edit resource' : 'Add a resource';
    document.querySelector('#resource-save').textContent = resource ? 'Save changes' : 'Add resource';
    titleInput.value = resource?.title || '';
    urlInput.value = resource?.url || '';
    descriptionInput.value = resource?.description || '';
    buildSubjectOptions(resource?.subjectId || '');
    typeInput.value = RESOURCE_TYPES.includes(resource?.type) ? resource.type : 'Other';
    typeWasChangedManually = Boolean(resource);
    document.querySelector('#resource-error').textContent = '';
    closeRowMenus();
    modal.hidden = false;
    titleInput.focus();
  }

  function closeEditor() {
    modal.hidden = true;
    form.reset();
    editingResourceId = '';
    typeWasChangedManually = false;
  }

  function saveResource(event) {
    event.preventDefault();
    const title = titleInput.value.trim();
    const url = normalizeHttpUrl(urlInput.value);
    const error = document.querySelector('#resource-error');

    if (!title) {
      error.textContent = 'Please enter a resource title.';
      titleInput.focus();
      return;
    }
    if (!url) {
      error.textContent = 'Enter a valid web address starting with http:// or https://.';
      urlInput.focus();
      return;
    }

    const existing = resources.find(item => item.id === editingResourceId);
    const timestamp = new Date().toISOString();
    const resource = {
      id: existing?.id || crypto.randomUUID(),
      title,
      url,
      subjectId: subjectExists(subjectInput.value) ? subjectInput.value : '',
      type: typeInput.value,
      description: descriptionInput.value.trim(),
      isFavourite: existing?.isFavourite || false,
      createdAt: existing?.createdAt || timestamp,
      updatedAt: timestamp
    };
    const nextResources = existing
      ? resources.map(item => item.id === existing.id ? resource : item)
      : [resource, ...resources];

    if (!saveResources(nextResources)) {
      error.textContent = 'Could not save this resource. Check browser storage and try again.';
      return;
    }

    resources = nextResources;
    closeEditor();
    render();
  }

  function toggleFavourite(resourceId) {
    updateResource(resourceId, resource => ({ ...resource, isFavourite: !resource.isFavourite }));
  }

  function updateResource(resourceId, update) {
    const nextResources = resources.map(resource => resource.id === resourceId
      ? { ...update(resource), updatedAt: new Date().toISOString() }
      : resource);
    if (saveResources(nextResources)) {
      resources = nextResources;
      render();
    }
  }

  function deleteResource(resourceId) {
    const resource = resources.find(item => item.id === resourceId);
    if (!resource || !window.confirm(`Delete “${resource.title}” from your resources?`)) return;
    const nextResources = resources.filter(item => item.id !== resourceId);
    if (saveResources(nextResources)) {
      resources = nextResources;
      render();
    }
  }

  function toggleRowMenu(button) {
    const menu = button.nextElementSibling;
    const wasOpen = !menu.hidden;
    closeRowMenus();
    menu.hidden = wasOpen;
    button.setAttribute('aria-expanded', String(!wasOpen));
  }

  function closeRowMenus() {
    list.querySelectorAll('.resource-row-menu').forEach(menu => { menu.hidden = true; });
    list.querySelectorAll('[data-resource-menu]').forEach(button => button.setAttribute('aria-expanded', 'false'));
  }

  function suggestType(url) {
    try {
      const parsedUrl = new URL(url);
      const host = parsedUrl.hostname.toLowerCase().replace(/^www\./, '');
      if (host === 'youtube.com' || host === 'youtu.be' || host.endsWith('.youtube.com')) return 'YouTube';
      if (host === 'drive.google.com' || host === 'docs.google.com') return 'Google Drive';
      if (parsedUrl.pathname.toLowerCase().endsWith('.pdf')) return 'Online PDF';
      return 'Website';
    } catch {
      return 'Website';
    }
  }

  function normalizeHttpUrl(value) {
    try {
      const parsedUrl = new URL(value.trim());
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') return '';
      return parsedUrl.href;
    } catch {
      return '';
    }
  }

  document.querySelector('#resource-add').addEventListener('click', () => openEditor());
  document.querySelector('#resource-modal-close').addEventListener('click', closeEditor);
  document.querySelector('#resource-cancel').addEventListener('click', closeEditor);
  modal.addEventListener('click', event => { if (event.target === modal) closeEditor(); });
  form.addEventListener('submit', saveResource);
  typeInput.addEventListener('change', () => { typeWasChangedManually = true; });
  urlInput.addEventListener('input', () => {
    if (urlInput.value.trim() && !typeWasChangedManually) typeInput.value = suggestType(urlInput.value.trim());
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.resource-row-menu-wrap')) closeRowMenus();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      closeEditor();
      closeRowMenus();
    }
  });

  render();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function escapeAttribute(value) {
  return escapeHtml(value);
}
