// 배포 전에 본인의 GitHub 아이디와 문의 이메일을 입력하세요.
const CONFIG = {
  githubUsername: '',
  contactEmail: ''
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const readStorage = (key) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const writeStorage = (key, value) => {
  try { localStorage.setItem(key, value); } catch { /* 저장이 차단된 환경에서도 계속 동작 */ }
};

const themeButton = $('.theme-toggle');
const applyTheme = (theme) => {
  document.documentElement.dataset.theme = theme;
  const dark = theme === 'dark';
  themeButton.querySelector('span').textContent = dark ? '☀' : '☾';
  themeButton.setAttribute('aria-label', dark ? '라이트 모드로 전환' : '다크 모드로 전환');
  themeButton.setAttribute('aria-pressed', String(dark));
};
const savedTheme = readStorage('haeboso-theme');
applyTheme(savedTheme === 'dark' || savedTheme === 'light' ? savedTheme :
  (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
themeButton.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(theme);
  writeStorage('haeboso-theme', theme);
});

const menuButton = $('.menu-toggle');
const navLinks = $('#nav-links');
const closeMenu = () => {
  navLinks.classList.remove('active');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', '메뉴 열기');
};
menuButton.addEventListener('click', () => {
  const open = navLinks.classList.toggle('active');
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
});
navLinks.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && navLinks.classList.contains('active')) {
    closeMenu();
    menuButton.focus();
  }
});
window.matchMedia('(min-width: 768px)').addEventListener('change', closeMenu);

const header = $('.site-header');
const backToTop = $('.back-to-top');
const updateScroll = () => {
  header.classList.toggle('scrolled', window.scrollY >= 60);
  backToTop.hidden = window.scrollY < 300;
};
window.addEventListener('scroll', updateScroll, { passive: true });
updateScroll();
backToTop.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (isIntersecting) {
        target.classList.add('is-visible');
        observer.unobserve(target);
      }
    });
  }, { threshold: 0.2 });
  $$('.reveal').forEach((element) => observer.observe(element));
}
$('#year').textContent = new Date().getFullYear();

const githubForm = $('#github-form');
const usernameInput = $('#github-user');
const projectGrid = $('#project-grid');
let repositories = [];
let requestNumber = 0;
const footerGithub = $('#footer-github');
const updateGithubLink = (username) => {
  footerGithub.href = `https://github.com/${encodeURIComponent(username)}`;
  footerGithub.hidden = false;
};
if (CONFIG.contactEmail) {
  const footerEmail = $('#footer-email');
  footerEmail.href = `mailto:${CONFIG.contactEmail}`;
  footerEmail.hidden = false;
}
const showProjectState = (message, retry = false) => {
  projectGrid.replaceChildren();
  const state = document.createElement('div');
  state.className = 'project-state';
  const description = document.createElement('p');
  description.textContent = message;
  state.append(description);
  if (retry) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button secondary retry-button';
    button.textContent = '다시 시도';
    button.addEventListener('click', () => loadRepositories(usernameInput.value.trim()));
    state.append(button);
  }
  projectGrid.append(state);
};
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);
const renderRepositories = (items) => {
  if (!items.length) {
    showProjectState('표시할 프로젝트가 없습니다.');
    return;
  }
  projectGrid.innerHTML = items.map(({ name, description, language, stargazers_count, owner }) => {
    const url = `https://github.com/${encodeURIComponent(owner.login)}/${encodeURIComponent(name)}`;
    return `<article class="repo-card"><h3><a href="${url}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)} ↗</a></h3><p>${escapeHtml(description || '설명이 없는 저장소입니다.')}</p><small>${escapeHtml(language || '언어 미지정')} · ★ ${Number(stargazers_count) || 0}</small></article>`;
  }).join('');
};
const loadRepositories = async (username) => {
  const currentRequest = ++requestNumber;
  if (!/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(username)) {
    projectGrid.setAttribute('aria-busy', 'false');
    showProjectState('올바른 GitHub 아이디를 입력해 주세요.');
    return;
  }
  projectGrid.setAttribute('aria-busy', 'true');
  showProjectState('프로젝트를 불러오는 중입니다…');
  try {
    const response = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=12`);
    if (!response.ok) throw new Error(`GitHub API: ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('Unexpected response');
    if (currentRequest !== requestNumber) return;
    repositories = data.filter(({ fork }) => !fork);
    renderRepositories(repositories);
    updateGithubLink(username);
    writeStorage('haeboso-github-user', username);
  } catch {
    if (currentRequest === requestNumber) showProjectState('프로젝트를 불러올 수 없습니다. 아이디와 네트워크를 확인해 주세요.', true);
  } finally {
    if (currentRequest === requestNumber) projectGrid.setAttribute('aria-busy', 'false');
  }
};
githubForm.addEventListener('submit', (event) => {
  event.preventDefault();
  loadRepositories(usernameInput.value.trim());
});
usernameInput.value = CONFIG.githubUsername || readStorage('haeboso-github-user') || '';
if (usernameInput.value) loadRepositories(usernameInput.value);

const contactForm = $('#contact-form');
const fields = ['name', 'email', 'message'].map((id) => $(`#${id}`));
const status = $('#form-status');
const validateField = (field) => {
  const value = field.value.trim();
  let message = '';
  if (!value) message = '필수 항목을 입력해 주세요.';
  else if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) message = '올바른 이메일 주소를 입력해 주세요.';
  $(`#${field.id}-error`).textContent = message;
  field.setAttribute('aria-invalid', String(Boolean(message)));
  return !message;
};
fields.forEach((field) => field.addEventListener('input', () => {
  status.textContent = '';
  if (field.hasAttribute('aria-invalid')) validateField(field);
}));
contactForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const results = fields.map(validateField);
  const invalidIndex = results.indexOf(false);
  if (invalidIndex !== -1) {
    status.textContent = '표시된 항목을 확인해 주세요.';
    fields[invalidIndex].focus();
    return;
  }
  const [name, email, message] = fields.map((field) => field.value.trim());
  const body = `이름: ${name}\n이메일: ${email}\n\n${message}`;
  if (CONFIG.contactEmail) {
    const subject = encodeURIComponent(`[해보소요가 문의] ${name}`);
    status.textContent = '이메일 앱에서 내용을 확인한 후 전송해 주세요.';
    window.location.href = `mailto:${CONFIG.contactEmail}?subject=${subject}&body=${encodeURIComponent(body)}`;
  } else {
    status.textContent = '문의 내용이 준비되었습니다. 현재 수신 이메일이 설정되지 않아 전송되지 않았습니다.';
  }
});
