// Formspree 대시보드의 Integration에서 발급한 폼 ID를 입력하세요.
const CONFIG = {
  githubUsername: 'kilju0809-art',
  formspreeId: 'mgayneao'
};

// 화면에 영향을 주는 상태를 한곳에서 관리합니다.
const STATE = {
  theme: 'light',
  menuOpen: false,
  scrollY: 0,
  projects: { items: [], requestId: 0, language: 'all', status: 'idle' },
  contact: { status: 'idle', errors: {} }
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
  STATE.theme = theme;
  document.documentElement.dataset.theme = theme;
  const dark = theme === 'dark';
  themeButton.querySelector('span').textContent = dark ? '☀' : '☾';
  themeButton.setAttribute('aria-label', dark ? '라이트 모드로 전환' : '다크 모드로 전환');
  themeButton.setAttribute('aria-pressed', String(dark));
};
const savedTheme = readStorage('haeboso-theme');
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
applyTheme(savedTheme === 'dark' || savedTheme === 'light' ? savedTheme :
  (systemTheme.matches ? 'dark' : 'light'));
systemTheme.addEventListener('change', (event) => {
  const preference = readStorage('haeboso-theme');
  if (preference !== 'dark' && preference !== 'light') applyTheme(event.matches ? 'dark' : 'light');
});
themeButton.addEventListener('click', () => {
  const theme = STATE.theme === 'dark' ? 'light' : 'dark';
  applyTheme(theme);
  writeStorage('haeboso-theme', theme);
});

const menuButton = $('.menu-toggle');
const navLinks = $('#nav-links');
const closeMenu = () => {
  STATE.menuOpen = false;
  navLinks.classList.remove('active');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', '메뉴 열기');
};
menuButton.addEventListener('click', () => {
  STATE.menuOpen = !STATE.menuOpen;
  navLinks.classList.toggle('active', STATE.menuOpen);
  menuButton.setAttribute('aria-expanded', String(STATE.menuOpen));
  menuButton.setAttribute('aria-label', STATE.menuOpen ? '메뉴 닫기' : '메뉴 열기');
});
navLinks.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && STATE.menuOpen) {
    closeMenu();
    menuButton.focus();
  }
});
document.addEventListener('click', (event) => {
  if (STATE.menuOpen && !$('.nav-actions').contains(event.target)) closeMenu();
});
$('.nav-actions').addEventListener('focusout', (event) => {
  if (STATE.menuOpen && !event.currentTarget.contains(event.relatedTarget)) closeMenu();
});
window.matchMedia('(min-width: 768px)').addEventListener('change', closeMenu);

const header = $('.site-header');
const backToTop = $('.back-to-top');
const updateScroll = () => {
  STATE.scrollY = window.scrollY;
  header.classList.toggle('scrolled', STATE.scrollY >= 60);
  backToTop.hidden = STATE.scrollY < 300;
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
const filters = $('#project-filters');
const footerGithub = $('#footer-github');
const updateGithubLink = (username) => {
  footerGithub.href = `https://github.com/${encodeURIComponent(username)}`;
  footerGithub.hidden = false;
};
const showProjectState = (message, retry = false, phase = 'empty') => {
  STATE.projects.status = phase;
  projectGrid.replaceChildren();
  const state = document.createElement('div');
  state.className = 'project-state';
  state.classList.toggle('is-loading', phase === 'loading');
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
  STATE.projects.status = 'success';
  projectGrid.innerHTML = items.map(({ name, description, language, stargazers_count, owner, default_branch }) => {
    const url = `https://github.com/${encodeURIComponent(owner.login)}/${encodeURIComponent(name)}`;
    const codeUrl = default_branch ? `${url}/tree/${encodeURIComponent(default_branch)}` : url;
    return `<article class="repo-card"><h3><a href="${url}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)} ↗</a></h3><p>${escapeHtml(description || '설명이 없는 저장소입니다.')}</p><small>${escapeHtml(language || '언어 미지정')} · ★ ${Number(stargazers_count) || 0}</small><div class="source-links"><a href="${codeUrl}" target="_blank" rel="noopener noreferrer">코드 보기 ↗</a></div></article>`;
  }).join('');
};
const languageOf = (repository) => repository.language || '언어 미지정';
const renderFiltered = () => {
  const visible = STATE.projects.language === 'all' ? STATE.projects.items :
    STATE.projects.items.filter((repository) => languageOf(repository) === STATE.projects.language);
  renderRepositories(visible);
  filters.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.language === STATE.projects.language));
  });
};
const buildFilters = () => {
  filters.replaceChildren();
  const languages = [...new Set(STATE.projects.items.map(languageOf))].sort((a, b) => a.localeCompare(b));
  STATE.projects.language = 'all';
  ['all', ...languages].forEach((language) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter-button';
    button.dataset.language = language;
    button.textContent = language === 'all' ? '모든 언어' : language;
    button.setAttribute('aria-pressed', String(language === 'all'));
    filters.append(button);
  });
  filters.hidden = !STATE.projects.items.length;
};
// 동적으로 만들어지는 필터 버튼의 클릭을 부모에서 한 번만 처리합니다.
filters.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-language]');
  if (!button || !filters.contains(button)) return;
  STATE.projects.language = button.dataset.language;
  renderFiltered();
});
const loadRepositories = async (username) => {
  const currentRequest = ++STATE.projects.requestId;
  filters.hidden = true;
  if (!/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(username)) {
    projectGrid.setAttribute('aria-busy', 'false');
    showProjectState('올바른 GitHub 아이디를 입력해 주세요.', false, 'error');
    return;
  }
  projectGrid.setAttribute('aria-busy', 'true');
  showProjectState('프로젝트를 불러오는 중입니다…', false, 'loading');
  try {
    const response = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=12`);
    if (!response.ok) throw new Error(`GitHub API: ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('Unexpected response');
    if (currentRequest !== STATE.projects.requestId) return;
    STATE.projects.items = data.filter(({ fork }) => !fork);
    buildFilters();
    renderFiltered();
    updateGithubLink(username);
    writeStorage('haeboso-github-user', username);
  } catch {
    if (currentRequest === STATE.projects.requestId) showProjectState('프로젝트를 불러올 수 없습니다. 아이디와 네트워크를 확인해 주세요.', true, 'error');
  } finally {
    if (currentRequest === STATE.projects.requestId) projectGrid.setAttribute('aria-busy', 'false');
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
const setContactStatus = (phase, message) => {
  STATE.contact.status = phase;
  status.textContent = message;
};
const validateField = (field) => {
  const value = field.value.trim();
  let message = '';
  if (!value) message = '필수 항목을 입력해 주세요.';
  else if (field.id === 'name' && (value.length < 2 || value.length > 50 || !/^[가-힣A-Za-z]+(?: +[가-힣A-Za-z]+)*$/.test(value))) {
    message = '이름은 한글 또는 영어 2~50자로 입력해 주세요. 숫자와 특수문자는 사용할 수 없습니다.';
  }
  else if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) message = '올바른 이메일 주소를 입력해 주세요.';
  $(`#${field.id}-error`).textContent = message;
  STATE.contact.errors[field.id] = message;
  field.setAttribute('aria-invalid', String(Boolean(message)));
  return !message;
};
fields.forEach((field) => {
  field.addEventListener('input', (event) => {
    if (STATE.contact.status !== 'sending') setContactStatus('idle', '');
    if (!event.isComposing) validateField(field);
  });
  field.addEventListener('compositionend', () => validateField(field));
  field.addEventListener('blur', () => validateField(field));
});
contactForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (STATE.contact.status === 'sending') return;
  const results = fields.map(validateField);
  const invalidIndex = results.indexOf(false);
  if (invalidIndex !== -1) {
    setContactStatus('invalid', '표시된 항목을 확인해 주세요.');
    fields[invalidIndex].focus();
    return;
  }
  const [name, email, message] = fields.map((field) => field.value.trim());
  if (!CONFIG.formspreeId) {
    setContactStatus('unconfigured', '문의 전송 설정을 준비하고 있습니다.');
    return;
  }
  const submit = contactForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  setContactStatus('sending', '문의를 보내고 있어요…');
  try {
    const response = await fetch(`https://formspree.io/f/${encodeURIComponent(CONFIG.formspreeId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ name, email, message, _subject: '[해보소 문의]' })
    });
    if (!response.ok) throw new Error('Submission failed');
    contactForm.reset();
    STATE.contact.errors = {};
    fields.forEach((field) => {
      field.removeAttribute('aria-invalid');
      document.getElementById(`${field.id}-error`).textContent = '';
    });
    setContactStatus('success', '문의가 접수되었습니다. 감사합니다.');
  } catch {
    setContactStatus('error', '전송하지 못했습니다. 잠시 후 다시 시도해 주세요.');
  } finally {
    submit.disabled = false;
  }
});
