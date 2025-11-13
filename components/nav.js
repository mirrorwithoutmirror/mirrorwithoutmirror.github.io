// src/components/nav.js

export function createNav() {
  const currentPath = window.location.pathname;
  const currentFile = currentPath.split('/').pop() || 'index.html';

  const links = [
    { label: 'MAIN', href: '/', file: 'index.html' }, 
    { label: 'ART', href: '/art.html', file: 'art.html' },
    { label: 'AR', href: '/ar.html', file: 'ar.html' },
    { label: 'MUSIC', href: '/music.html', file: 'music.html' },
    { label: 'GAMES IDEAS', href: '/generator.html', file: 'generator.html' }, 
    { label: 'BLOG', href: '/blog.html', file: 'blog.html' },
    { label: 'CONTACT', href: '/contact.html', file: 'contact.html' }
];

  const navHTML = `
    <nav class="global-nav">
      <ul class="nav-list">
        ${links.map(link => {
          const isActive = currentFile === link.file || 
                          (link.file === 'index.html' && (currentPath === '/' || currentPath.endsWith('/') || currentFile === ''));
          return `
            <li>
              <a href="${link.href}" class="${isActive ? 'active' : ''}">${link.label}</a>
            </li>
          `;
        }).join('')}
      </ul>
      <button class="nav-toggle" aria-label="Toggle menu">
        <span></span>
        <span></span>
        <span></span>
      </button>
    </nav>
  `;

  return navHTML;
}

export function initNav() {
  // Mobile menu toggle
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.global-nav');
  
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      nav.classList.toggle('open');
    });
  }
}

