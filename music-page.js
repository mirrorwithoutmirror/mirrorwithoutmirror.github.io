// src/music-page.js

/**
 * Toggles between sections (releases, tracks, video)
 * @param {string} name - The name of the section to show ('releases', 'tracks', or 'video')
 */
export function toggleSection(name) {
  const sections = ['releases', 'tracks', 'video'];
  if (!sections.includes(name)) {
    console.error(`Invalid section name: ${name}. Must be one of: ${sections.join(', ')}`);
    return;
  }

  // Hide all sections
  document.querySelectorAll('.music-section').forEach(section => {
    section.classList.remove('active');
  });

  // Show selected section
  const targetSection = document.getElementById(`${name}-section`);
  if (targetSection) {
    targetSection.classList.add('active');
  }

  // Update sidebar buttons
  document.querySelectorAll('.section-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.dataset.section === name) {
      btn.classList.add('active');
    }
  });

  // Smooth scroll to top of content area
  const contentArea = document.querySelector('.music-content');
  if (contentArea) {
    contentArea.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/**
 * Initializes the section navigation event listeners
 */
export function initSectionNavigation() {
  const buttons = document.querySelectorAll('.section-btn');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      const sectionName = btn.dataset.section;
      if (sectionName) {
        toggleSection(sectionName);
      }
    });
  });
}
