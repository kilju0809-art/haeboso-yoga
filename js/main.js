// 공개 사이트에는 이메일 대신 FormSubmit의 인증된 임의 문자열을 사용하세요.
const CONFIG = {
  githubUsername: 'kilju0809-art',
  formSubmitId: ''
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

const typingText = $('.typing-text');
const fullTitle = typingText.textContent;
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const characters = Array.from(fullTitle);
  let position = 0;
  typingText.textContent = '';
  typingText.classList.add('is-typing');
  const typeNext = () => {
    typingText.textContent = characters.slice(0, ++position).join('');
    if (position < characters.length) window.setTimeout(typeNext, 95);
    else typingText.classList.remove('is-typing');
  };
  window.setTimeout(typeNext, 200);
}

const githubForm = $('#github-form');
const usernameInput = $('#github-user');
const projectGrid = $('#project-grid');
let repositories = [];
let requestNumber = 0;
let selectedLanguage = 'all';
const filters = $('#project-filters');
const footerGithub = $('#footer-github');
const updateGithubLink = (username) => {
  footerGithub.href = `https://github.com/${encodeURIComponent(username)}`;
  footerGithub.hidden = false;
};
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
const languageOf = (repository) => repository.language || '언어 미지정';
const renderFiltered = () => {
  const visible = selectedLanguage === 'all' ? repositories :
    repositories.filter((repository) => languageOf(repository) === selectedLanguage);
  renderRepositories(visible);
  filters.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.language === selectedLanguage));
  });
};
const buildFilters = () => {
  filters.replaceChildren();
  const languages = [...new Set(repositories.map(languageOf))].sort((a, b) => a.localeCompare(b));
  selectedLanguage = 'all';
  ['all', ...languages].forEach((language) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter-button';
    button.dataset.language = language;
    button.textContent = language === 'all' ? '모든 언어' : language;
    button.setAttribute('aria-pressed', String(language === 'all'));
    button.addEventListener('click', () => {
      selectedLanguage = language;
      renderFiltered();
    });
    filters.append(button);
  });
  filters.hidden = !repositories.length;
};
const loadRepositories = async (username) => {
  const currentRequest = ++requestNumber;
  filters.hidden = true;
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
    buildFilters();
    renderFiltered();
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
let sending = false;
contactForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (sending) return;
  const results = fields.map(validateField);
  const invalidIndex = results.indexOf(false);
  if (invalidIndex !== -1) {
    status.textContent = '표시된 항목을 확인해 주세요.';
    fields[invalidIndex].focus();
    return;
  }
  const [name, email, message] = fields.map((field) => field.value.trim());
  if (!CONFIG.formSubmitId) {
    status.textContent = '문의 전송 설정을 준비하고 있습니다.';
    return;
  }
  const submit = contactForm.querySelector('button[type="submit"]');
  sending = true;
  submit.disabled = true;
  status.textContent = '문의를 보내고 있어요…';
  try {
    const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(CONFIG.formSubmitId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ name, email, message, _subject: '[해보소 문의]' })
    });
    const result = await response.json();
    if (!response.ok || ![true, 'true'].includes(result.success)) throw new Error('Submission failed');
    contactForm.reset();
    fields.forEach((field) => field.removeAttribute('aria-invalid'));
    status.textContent = '문의가 접수되었습니다. 감사합니다.';
  } catch {
    status.textContent = '전송하지 못했습니다. 잠시 후 다시 시도해 주세요.';
  } finally {
    sending = false;
    submit.disabled = false;
  }
});
