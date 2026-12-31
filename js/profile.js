// Profile data is kept separate from study data in storage.js.
import { loadProfile, saveProfile, PROFILE_AVATAR_COLORS } from './storage.js';

const DEFAULT_COLOR = PROFILE_AVATAR_COLORS[0];

let profile = loadProfile() || { name: 'Student', avatarColor: DEFAULT_COLOR };
let selectedAvatarColor = profile.avatarColor;

export function setupProfileFeatures({ createDefaultProfile = true } = {}) {
  connectProfileMenus();
  connectProfileModal();
  connectAboutModal();

  // A new user gets a usable default profile without seeing a setup popup.
  if (createDefaultProfile && !loadProfile()) saveProfile(profile);
  updateProfileDisplay();
}

function connectProfileMenus() {
  const avatarButton = document.querySelector('#profile-avatar');
  const profileDropdown = document.querySelector('#profile-dropdown');
  const settingsButton = document.querySelector('#settings-menu-trigger');
  const settingsDropdown = document.querySelector('#settings-dropdown');

  avatarButton.addEventListener('click', () => {
    const shouldOpen = profileDropdown.hidden;
    closeProfileMenus();
    profileDropdown.hidden = !shouldOpen;
    avatarButton.setAttribute('aria-expanded', String(shouldOpen));
  });

  settingsButton.addEventListener('click', () => {
    const shouldOpen = settingsDropdown.hidden;
    closeProfileMenus();
    settingsDropdown.hidden = !shouldOpen;
    settingsButton.setAttribute('aria-expanded', String(shouldOpen));
  });

  document.querySelector('#profile-edit-from-avatar').addEventListener('click', openProfileEditor);
  const settingsProfileButton = document.querySelector('#settings-edit-profile');
  settingsProfileButton?.addEventListener('click', openProfileEditor);

  document.addEventListener('click', event => {
    if (!event.target.closest('.topbar-right')) {
      profileDropdown.hidden = true;
      avatarButton.setAttribute('aria-expanded', 'false');
    }

    if (!event.target.closest('.profile')) {
      settingsDropdown.hidden = true;
      settingsButton.setAttribute('aria-expanded', 'false');
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      closeProfileMenus();
    }
  });
}

function openProfileEditor() {
  closeProfileMenus();
  selectedAvatarColor = PROFILE_AVATAR_COLORS.includes(profile.avatarColor)
    ? profile.avatarColor
    : DEFAULT_COLOR;
  document.querySelector('#profile-modal-title').textContent = 'Edit Profile';
  document.querySelector('#profile-modal-subtitle').textContent = 'Update your display name or avatar colour.';
  document.querySelector('#profile-name').value = profile.name;
  document.querySelector('#profile-cancel').hidden = false;
  document.querySelector('#profile-save').textContent = 'Save Changes';
  drawAvatarColors();
  showProfileModal();
}

function showProfileModal() {
  document.querySelector('#profile-error').textContent = '';
  document.querySelector('#profile-modal').hidden = false;
  document.querySelector('#profile-name').focus();
}

function drawAvatarColors() {
  const colorPicker = document.querySelector('#profile-colors');

  colorPicker.innerHTML = PROFILE_AVATAR_COLORS.map((color, index) => {
    const isSelected = color === selectedAvatarColor;
    return `
      <button type="button"
        class="profile-color-choice ${isSelected ? 'selected' : ''}"
        style="background:${color}"
        data-avatar-color="${color}"
        aria-label="Avatar colour ${index + 1}"
        aria-pressed="${isSelected}"></button>`;
  }).join('');

  colorPicker.querySelectorAll('[data-avatar-color]').forEach(button => {
    button.addEventListener('click', () => {
      selectedAvatarColor = button.dataset.avatarColor;
      drawAvatarColors();
    });
  });
}

function saveProfileFromForm(event) {
  event.preventDefault();

  const name = document.querySelector('#profile-name').value.trim();
  const error = document.querySelector('#profile-error');

  if (!name) {
    error.textContent = 'Please enter a display name.';
    return;
  }

  if (name.length > 30) {
    error.textContent = 'Your display name must be 30 characters or fewer.';
    return;
  }

  const updatedProfile = { name, avatarColor: selectedAvatarColor };
  if (!saveProfile(updatedProfile)) {
    error.textContent = 'The profile could not be saved. Please try again.';
    return;
  }

  profile = updatedProfile;
  updateProfileDisplay();
  closeProfileModal();
}

function updateProfileDisplay() {
  const initial = [...profile.name][0].toLocaleUpperCase();
  const topAvatar = document.querySelector('#profile-avatar');
  const sidebarAvatar = document.querySelector('.avatar');

  topAvatar.textContent = initial;
  topAvatar.style.backgroundColor = profile.avatarColor;
  topAvatar.style.color = '#ffffff';

  sidebarAvatar.textContent = initial;
  sidebarAvatar.style.backgroundColor = profile.avatarColor;
  sidebarAvatar.style.color = '#ffffff';

  document.querySelector('#profile-dropdown-name').textContent = profile.name;
  document.querySelector('.profile strong').textContent = profile.name;
}

function closeProfileModal() {
  document.querySelector('#profile-modal').hidden = true;
}

function connectProfileModal() {
  document.querySelector('#profile-form').addEventListener('submit', saveProfileFromForm);
  document.querySelector('#profile-cancel').addEventListener('click', closeProfileModal);

  document.querySelector('#profile-modal').addEventListener('click', event => {
    if (event.target.id === 'profile-modal') closeProfileModal();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeProfileModal();
  });
}

function connectAboutModal() {
  const aboutModal = document.querySelector('#about-modal');
  const closeAbout = () => { aboutModal.hidden = true; };

  document.querySelector('#about-open').addEventListener('click', () => {
    closeProfileMenus();
    aboutModal.hidden = false;
  });
  document.querySelector('#about-close').addEventListener('click', closeAbout);
  document.querySelector('#about-done').addEventListener('click', closeAbout);
  aboutModal.addEventListener('click', event => {
    if (event.target === aboutModal) closeAbout();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeAbout();
  });
}

function closeProfileMenus() {
  document.querySelector('#profile-dropdown').hidden = true;
  document.querySelector('#settings-dropdown').hidden = true;
  document.querySelector('#profile-avatar').setAttribute('aria-expanded', 'false');
  document.querySelector('#settings-menu-trigger').setAttribute('aria-expanded', 'false');
}
