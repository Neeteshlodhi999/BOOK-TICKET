const STORAGE_KEY = 'book-ticket-tickets';
const ACTIVITY_KEY = 'book-ticket-activity';
const PAGE_SIZE_DEFAULT = 6;
const TEAM = {
  'Jordan Lee': { initials: 'JL', color: 'mint' },
  'Alex Morgan': { initials: 'AM', color: 'peach' },
  'Sam Kim': { initials: 'SK', color: 'lilac' }
};
const STATUS_VALUES = ['Open', 'Pending', 'Closed'];
const PRIORITY_VALUES = ['Urgent', 'High', 'Normal', 'Low'];
const PRIORITY_RANK = { Urgent: 0, High: 1, Normal: 2, Low: 3 };
const CATEGORY_NAMES = { account: 'Account', billing: 'Billing', bug: 'Bug report', feature: 'Feature request' };
const CATEGORY_GLYPHS = { account: ['⌑', 'glyph-violet'], billing: ['＄', 'glyph-amber'], bug: ['⌘', 'glyph-blue'], feature: ['✦', 'glyph-green'] };

const seededTickets = [
  { id: 'RL-2048', subject: 'Unable to reset my password', requester: 'Olivia Rhye', initials: 'OR', color: 'peach', status: 'Open', priority: 'Urgent', assignee: 'Jordan Lee', category: 'account', description: 'I tried the password reset link, but it expired before I could finish. Could you send a new one?', age: 0.08 },
  { id: 'RL-2047', subject: 'Question about my latest invoice', requester: 'Phoenix Baker', initials: 'PB', color: 'lilac', status: 'Open', priority: 'High', assignee: 'Alex Morgan', category: 'billing', description: 'I need help understanding the additional charge on my latest invoice.', age: 0.3 },
  { id: 'RL-2046', subject: 'App crashes when uploading files', requester: 'Lana Steiner', initials: 'LS', color: 'blue', status: 'Pending', priority: 'High', assignee: 'Sam Kim', category: 'bug', description: 'The app closes whenever I upload a large file. It happens on every attempt.', age: 1 },
  { id: 'RL-2045', subject: 'Can I change my subscription plan?', requester: 'Demi Wilkinson', initials: 'DW', color: 'mint', status: 'Open', priority: 'Normal', assignee: 'Jordan Lee', category: 'billing', description: 'I would like to move to the annual plan. Please let me know how to do that.', age: 5 },
  { id: 'RL-2044', subject: 'Feature request: dark mode', requester: 'Candice Wu', initials: 'CW', color: 'peach', status: 'Pending', priority: 'Low', assignee: 'Alex Morgan', category: 'feature', description: 'A dark theme would make the dashboard easier to use in the evening.', age: 8 },
  { id: 'RL-2043', subject: 'Export report is missing columns', requester: 'Natali Craig', initials: 'NC', color: 'lilac', status: 'Closed', priority: 'Normal', assignee: 'Sam Kim', category: 'bug', description: 'The CSV export is missing the owner and created date columns.', age: 25 },
  { id: 'RL-2042', subject: 'Two-factor code not arriving', requester: 'Drew Cano', initials: 'DC', color: 'blue', status: 'Open', priority: 'Urgent', assignee: 'Jordan Lee', category: 'account', description: 'I cannot sign in because the two-factor verification code never arrives.', age: 30 },
  { id: 'RL-2041', subject: 'Update the email on my account', requester: 'Andi Lane', initials: 'AL', color: 'mint', status: 'Pending', priority: 'Low', assignee: 'Alex Morgan', category: 'account', description: 'Please change the email address associated with my account.', age: 47 },
  { id: 'RL-2040', subject: 'Payment was charged twice', requester: 'Kate Morrison', initials: 'KM', color: 'peach', status: 'Open', priority: 'High', assignee: 'Sam Kim', category: 'billing', description: 'I see two identical charges for this month on my card statement.', age: 52 },
  { id: 'RL-2039', subject: 'Invite link has expired', requester: 'Abraham W', initials: 'AW', color: 'lilac', status: 'Open', priority: 'Normal', assignee: 'Jordan Lee', category: 'account', description: 'The invitation link for my teammate says it has expired.', age: 74 },
  { id: 'RL-2038', subject: 'Dashboard takes a long time to load', requester: 'Eleanor Pena', initials: 'EP', color: 'blue', status: 'Open', priority: 'Normal', assignee: 'Sam Kim', category: 'bug', description: 'The dashboard takes more than a minute to load most mornings.', age: 110 },
  { id: 'RL-2037', subject: 'Requesting a copy of my data', requester: 'Robert Fox', initials: 'RF', color: 'mint', status: 'Open', priority: 'Low', assignee: 'Alex Morgan', category: 'account', description: 'Please provide a downloadable copy of the information in my account.', age: 145 }
];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const validColor = value => ['mint', 'peach', 'lilac', 'blue', 'rose'].includes(value) ? value : 'blue';
const nowIso = () => new Date().toISOString();
const daysAgoIso = days => new Date(Date.now() - days * 86400000).toISOString();

function readStorage(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function normalizeTicket(ticket, index = 0) {
  const createdAt = ticket.createdAt || daysAgoIso(((index * 2) % 7) + 0.1);
  return {
    ...ticket,
    createdAt,
    updatedAt: ticket.updatedAt || createdAt,
    color: validColor(ticket.color),
    comments: Array.isArray(ticket.comments) ? ticket.comments : [],
    category: CATEGORY_NAMES[ticket.category] ? ticket.category : 'account',
    status: STATUS_VALUES.includes(ticket.status) ? ticket.status : 'Open',
    priority: PRIORITY_VALUES.includes(ticket.priority) ? ticket.priority : 'Normal',
    assignee: TEAM[ticket.assignee] ? ticket.assignee : 'Jordan Lee'
  };
}

let tickets = readStorage(STORAGE_KEY, null);
if (!Array.isArray(tickets) || tickets.length === 0) tickets = seededTickets.map(({ age, ...ticket }, index) => ({ ...ticket, createdAt: daysAgoIso(age), updatedAt: daysAgoIso(age), comments: [] }));
tickets = tickets.map(normalizeTicket);
let activityLog = readStorage(ACTIVITY_KEY, null);
if (!Array.isArray(activityLog)) {
  activityLog = [
    { id: 'seed-1', actor: 'Jordan Lee', type: 'replied', ticketId: 'RL-2048', subject: 'Unable to reset my password', createdAt: daysAgoIso(0.04) },
    { id: 'seed-2', actor: 'Alex Morgan', type: 'assigned', ticketId: 'RL-2047', subject: 'Question about my latest invoice', createdAt: daysAgoIso(0.2) },
    { id: 'seed-3', actor: 'Sam Kim', type: 'updated', ticketId: 'RL-2046', subject: 'App crashes when uploading files', createdAt: daysAgoIso(0.7) },
    { id: 'seed-4', actor: 'Jamie Davis', type: 'created', ticketId: 'RL-2045', subject: 'Can I change my subscription plan?', createdAt: daysAgoIso(1.1) }
  ];
}

let apiAvailable = false;
let currentPage = 1;
let pageSize = PAGE_SIZE_DEFAULT;
let editingTicketId = null;
let detailTicketId = null;
let selectedTicketIds = new Set();
let pendingConfirmAction = null;
let activeFilter = { nav: '', assignee: '', priority: '' };
const toastRegion = $('#toast-region');

function persistState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify(activityLog));
  } catch {
    showToast('Browser storage is unavailable. Your changes may not persist.', 'error');
  }
}

function setApiState(connected) {
  apiAvailable = connected;
  const badge = $('#connection-state');
  badge.classList.toggle('connected', connected);
  badge.innerHTML = `<i></i>${connected ? 'API connected' : 'Local storage'}`;
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed with ${response.status}`);
  return data;
}

async function syncApi(url, options) {
  if (!apiAvailable) return null;
  try {
    return await apiRequest(url, options);
  } catch {
    setApiState(false);
    showToast('API connection lost. Changes are saved in this browser.', 'error');
    return null;
  }
}

async function loadRemoteTickets() {
  try {
    const health = await apiRequest('/api/health');
    if (health.database !== 'connected') return;
    const remoteTickets = await apiRequest('/api/tickets');
    if (!Array.isArray(remoteTickets) || remoteTickets.length === 0) return;
    tickets = remoteTickets.map(normalizeTicket);
    setApiState(true);
    persistState();
    renderDashboard();
  } catch {
    setApiState(false);
  } finally {
    $('#loading-state').classList.add('hidden');
  }
}

function formatDate(value, options = { month: 'short', day: 'numeric' }) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en', options).format(date);
}

function relativeTime(value) {
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return formatDate(value);
}

function statusClass(status) {
  return ({ Open: 'status-open', Pending: 'status-pending', Closed: 'status-closed' })[status] || 'status-closed';
}

function categoryGlyph(category) {
  return CATEGORY_GLYPHS[category] || CATEGORY_GLYPHS.account;
}

function getFilteredTickets() {
  const query = $('#ticket-search').value.trim().toLowerCase();
  const status = $('#status-filter').value;
  const priority = $('#priority-filter').value;
  const category = $('#category-filter').value;
  const sort = $('#sort-filter').value;
  const filtered = tickets.filter(ticket => {
    if (status !== 'all' && ticket.status !== status) return false;
    if (priority !== 'all' && ticket.priority !== priority) return false;
    if (category !== 'all' && ticket.category !== category) return false;
    if (activeFilter.assignee && ticket.assignee !== activeFilter.assignee) return false;
    if (query && !`${ticket.id} ${ticket.subject} ${ticket.requester} ${ticket.assignee} ${ticket.description}`.toLowerCase().includes(query)) return false;
    return true;
  });
  filtered.sort((a, b) => {
    if (sort === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
    if (sort === 'priority') return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) || (new Date(b.createdAt) - new Date(a.createdAt));
    if (sort === 'subject') return a.subject.localeCompare(b.subject);
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
  return filtered;
}

function renderMetrics() {
  const total = tickets.length;
  const count = status => tickets.filter(ticket => ticket.status === status).length;
  $('#metric-total').textContent = total;
  $('#metric-open').textContent = count('Open');
  $('#metric-pending').textContent = count('Pending');
  $('#metric-closed').textContent = count('Closed');
  const share = value => `${total ? Math.round(value / total * 100) : 0}%`;
  $('#metric-total-share').textContent = total ? '100%' : '0%';
  $('#metric-open-share').textContent = share(count('Open'));
  $('#metric-pending-share').textContent = share(count('Pending'));
  $('#metric-closed-share').textContent = share(count('Closed'));
  $('#nav-total').textContent = total;
  $('#nav-open').textContent = count('Open');
  $('#tab-total').textContent = total;
  $('#tab-open').textContent = count('Open');
  $('#tab-pending').textContent = count('Pending');
  $('#tab-closed').textContent = count('Closed');
  renderActivityChart();
  renderPriorityChart();
}

function renderActivityChart() {
  const svg = $('#activity-chart');
  const width = 720, height = 190, left = 35, right = 10, top = 11, bottom = 27;
  const dates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return date;
  });
  const counts = dates.map(day => tickets.filter(ticket => {
    const date = new Date(ticket.createdAt);
    return date.getFullYear() === day.getFullYear() && date.getMonth() === day.getMonth() && date.getDate() === day.getDate();
  }).length);
  const total = counts.reduce((sum, value) => sum + value, 0);
  $('#weekly-total').textContent = total;
  const maxValue = Math.max(4, ...counts);
  const chartHeight = height - top - bottom;
  const chartWidth = width - left - right;
  const points = counts.map((value, index) => ({
    x: left + (chartWidth / (counts.length - 1)) * index,
    y: top + chartHeight - (value / maxValue) * chartHeight,
    value
  }));
  const linePath = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ');
  const areaPath = `${linePath} L ${points.at(-1).x} ${height - bottom} L ${points[0].x} ${height - bottom} Z`;
  const labels = dates.map(date => new Intl.DateTimeFormat('en', { weekday: 'short' }).format(date));
  const grid = [0, .5, 1].map(fraction => {
    const y = top + chartHeight * fraction;
    const label = Math.round(maxValue * (1 - fraction));
    return `<line class="chart-gridline" x1="${left}" y1="${y}" x2="${width - right}" y2="${y}"/><text class="chart-axis-label" x="0" y="${y + 3}">${label}</text>`;
  }).join('');
  const xLabels = points.map((point, index) => `<text class="chart-axis-label" text-anchor="middle" x="${point.x}" y="${height - 7}">${labels[index]}</text>`).join('');
  const circles = points.map(point => `<circle class="chart-point" cx="${point.x}" cy="${point.y}" r="3.2"><title>${point.value} ticket${point.value === 1 ? '' : 's'}</title></circle>`).join('');
  svg.innerHTML = `<defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#6975dc" stop-opacity=".17"/><stop offset="100%" stop-color="#6975dc" stop-opacity="0"/></linearGradient></defs>${grid}<path class="chart-area" d="${areaPath}"/><path class="chart-line" d="${linePath}"/>${circles}${xLabels}`;
}

function renderPriorityChart() {
  const colors = { Urgent: '#c74e58', High: '#d99a45', Normal: '#6775d6', Low: '#81a3ce' };
  const counts = Object.fromEntries(PRIORITY_VALUES.map(priority => [priority, tickets.filter(ticket => ticket.priority === priority).length]));
  const total = tickets.length;
  $('#priority-total').textContent = total;
  const stops = [];
  let position = 0;
  for (const priority of PRIORITY_VALUES) {
    const next = total ? position + counts[priority] / total * 100 : position;
    stops.push(`${colors[priority]} ${position}% ${next}%`);
    position = next;
  }
  $('#priority-donut').style.background = total ? `conic-gradient(${stops.join(',')})` : '#e8ebf1';
  $('#priority-legend').innerHTML = PRIORITY_VALUES.map(priority => `<div class="priority-legend-item"><i style="background:${colors[priority]}"></i><span>${priority}</span><strong>${counts[priority]}</strong></div>`).join('');
}

function renderTickets() {
  const filtered = getFilteredTickets();
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  currentPage = Math.min(currentPage, pageCount);
  const start = (currentPage - 1) * pageSize;
  const pageTickets = filtered.slice(start, start + pageSize);
  const rows = $('#ticket-rows');
  rows.innerHTML = pageTickets.map(ticket => {
    const agent = TEAM[ticket.assignee] || TEAM['Jordan Lee'];
    const [glyph, glyphClass] = categoryGlyph(ticket.category);
    return `<tr data-row-ticket="${escapeHtml(ticket.id)}">
      <td><input type="checkbox" data-select-ticket="${escapeHtml(ticket.id)}" aria-label="Select ${escapeHtml(ticket.id)}" ${selectedTicketIds.has(ticket.id) ? 'checked' : ''}></td>
      <td><div class="subject-cell"><span class="subject-glyph ${glyphClass}">${glyph}</span><button class="ticket-subject" data-action="open" data-ticket-id="${escapeHtml(ticket.id)}">${escapeHtml(ticket.subject)}<span class="ticket-key">${escapeHtml(ticket.id)}</span></button></div></td>
      <td><div class="requester-cell"><span class="avatar ${validColor(ticket.color)}">${escapeHtml(ticket.initials)}</span><span>${escapeHtml(ticket.requester)}</span></div></td>
      <td><span class="category-pill">${CATEGORY_NAMES[ticket.category]}</span></td>
      <td><span class="status-badge ${statusClass(ticket.status)}">${ticket.status}</span></td>
      <td><span class="priority-label priority-${ticket.priority.toLowerCase()}">${ticket.priority}</span></td>
      <td><div class="assignee-cell"><span class="avatar ${agent.color}">${agent.initials}</span><span>${escapeHtml(ticket.assignee)}</span></div></td>
      <td class="updated-cell">${escapeHtml(relativeTime(ticket.updatedAt))}</td>
      <td class="row-actions"><button class="row-menu-button" data-action="menu" data-ticket-id="${escapeHtml(ticket.id)}" aria-expanded="false" aria-label="Actions for ${escapeHtml(ticket.id)}">···</button><div class="row-menu hidden"><button data-action="open" data-ticket-id="${escapeHtml(ticket.id)}">View details</button><button data-action="edit" data-ticket-id="${escapeHtml(ticket.id)}">Edit ticket</button><button class="menu-delete" data-action="delete" data-ticket-id="${escapeHtml(ticket.id)}">Delete ticket</button></div></td>
    </tr>`;
  }).join('');

  const empty = filtered.length === 0;
  $('#empty-state').classList.toggle('hidden', !empty);
  $('#result-count').textContent = empty ? 'No tickets to show' : `Showing ${start + 1}–${Math.min(start + pageSize, filtered.length)} of ${filtered.length} tickets`;
  $('#page-label').textContent = `Page ${currentPage} of ${pageCount}`;
  $('#previous-page').disabled = currentPage <= 1;
  $('#next-page').disabled = currentPage >= pageCount;
  $('#select-page').checked = pageTickets.length > 0 && pageTickets.every(ticket => selectedTicketIds.has(ticket.id));
  $('#select-page').indeterminate = pageTickets.some(ticket => selectedTicketIds.has(ticket.id)) && !$('#select-page').checked;
  $('#selected-count').textContent = selectedTicketIds.size;
  $('#bulk-toolbar').classList.toggle('hidden', selectedTicketIds.size === 0);
}

function renderActivity() {
  const list = $('#activity-list');
  if (!activityLog.length) {
    list.innerHTML = '<p class="activity-empty">No recent activity. Updates you make will appear here.</p>';
    return;
  }
  list.innerHTML = activityLog.slice(0, 6).map(item => {
    const avatar = TEAM[item.actor] || { initials: 'JD', color: 'blue' };
    const action = item.type === 'created' ? 'created' : item.type === 'replied' ? 'replied to' : item.type === 'deleted' ? 'deleted' : item.type === 'assigned' ? 'assigned' : 'updated';
    const ticketText = item.type === 'deleted' ? `<strong>${escapeHtml(item.ticketId)}</strong> · ${escapeHtml(item.subject)}` : `<strong>${escapeHtml(item.ticketId)}</strong> · ${escapeHtml(item.subject)}`;
    return `<article class="activity-item"><span class="avatar ${avatar.color}">${avatar.initials}</span><div class="activity-copy"><p><strong>${escapeHtml(item.actor)}</strong> ${action} ${ticketText}${item.detail ? ` — ${escapeHtml(item.detail)}` : ''}</p><time datetime="${escapeHtml(item.createdAt)}">${escapeHtml(relativeTime(item.createdAt))}</time></div></article>`;
  }).join('');
}

function renderDashboard() {
  renderMetrics();
  renderTickets();
  renderActivity();
}

function showToast(message, kind = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${kind === 'error' ? 'error' : ''}`;
  toast.textContent = message;
  toast.setAttribute('role', 'status');
  toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 3200);
}

function recordActivity(type, ticket, detail = '') {
  activityLog.unshift({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, actor: 'Jamie Davis', type, ticketId: ticket.id, subject: ticket.subject, detail, createdAt: nowIso() });
  activityLog = activityLog.slice(0, 40);
}

function setFilterState({ status = 'all', priority = 'all', category = 'all', assignee = '', nav = '' } = {}) {
  $('#status-filter').value = status;
  $('#priority-filter').value = priority;
  $('#category-filter').value = category;
  activeFilter = { nav, assignee, priority: nav === 'urgent' ? 'Urgent' : '' };
  currentPage = 1;
  $$('.nav-link').forEach(link => link.classList.remove('active'));
  renderTickets();
}

function setSelectedTab(status) {
  $$('.ticket-tab').forEach(button => {
    const selected = button.dataset.statusTab === status;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-selected', String(selected));
  });
}

function openTicketForm(ticket = null) {
  editingTicketId = ticket?.id || null;
  const form = $('#ticket-form');
  form.reset();
  $('#form-error').classList.add('hidden');
  $('#form-title').textContent = ticket ? 'Edit ticket' : 'Create a ticket';
  $('#form-eyebrow').textContent = ticket ? `EDIT ${ticket.id}` : 'NEW REQUEST';
  form.elements.subject.value = ticket?.subject || '';
  form.elements.requester.value = ticket?.requester || '';
  form.elements.category.value = ticket?.category || 'account';
  form.elements.priority.value = ticket?.priority || 'Normal';
  form.elements.assignee.value = ticket?.assignee || 'Jordan Lee';
  form.elements.description.value = ticket?.description || '';
  $('#ticket-modal').showModal();
  form.elements.subject.focus();
}

function openTicketDetails(ticketId) {
  const ticket = tickets.find(item => item.id === ticketId);
  if (!ticket) return;
  detailTicketId = ticketId;
  $('#detail-id').textContent = ticket.id;
  $('#detail-title').textContent = ticket.subject;
  $('#detail-description-text').textContent = ticket.description || 'No description was provided for this ticket.';
  const color = validColor(ticket.color);
  $('#detail-requester').innerHTML = `<span class="avatar ${color}">${escapeHtml(ticket.initials)}</span><span><strong>${escapeHtml(ticket.requester)}</strong><small>${CATEGORY_NAMES[ticket.category]} · Created ${escapeHtml(formatDate(ticket.createdAt, { month: 'short', day: 'numeric', year: 'numeric' }))}</small></span>`;
  $('#detail-status').value = ticket.status;
  $('#detail-priority').value = ticket.priority;
  $('#detail-assignee').value = ticket.assignee;
  renderComments(ticket);
  $('#detail-modal').showModal();
}

function renderComments(ticket) {
  const comments = ticket.comments || [];
  $('#comment-count').textContent = `${comments.length} ${comments.length === 1 ? 'reply' : 'replies'}`;
  $('#comment-list').innerHTML = comments.length ? comments.map(comment => `<article class="comment"><span class="avatar blue">${escapeHtml(comment.initials || 'JD')}</span><div class="comment-body"><div class="comment-meta"><strong>${escapeHtml(comment.author || 'Jamie Davis')}</strong><time>${escapeHtml(comment.time || relativeTime(comment.createdAt) || 'Just now')}</time></div><p>${escapeHtml(comment.text)}</p></div></article>`).join('') : '<p class="comment-empty">No replies yet. Add the first reply below.</p>';
}

function askConfirmation({ title, message, confirmText = 'Delete', action }) {
  $('#confirm-title').textContent = title;
  $('#confirm-message').textContent = message;
  $('#confirm-action').textContent = confirmText;
  pendingConfirmAction = action;
  $('#confirm-modal').showModal();
}

async function deleteTickets(ids) {
  const removed = tickets.filter(ticket => ids.includes(ticket.id));
  if (!removed.length) return;
  for (const ticket of removed) {
    recordActivity('deleted', ticket);
    await syncApi(`/api/tickets/${encodeURIComponent(ticket.id)}`, { method: 'DELETE' });
  }
  tickets = tickets.filter(ticket => !ids.includes(ticket.id));
  ids.forEach(id => selectedTicketIds.delete(id));
  persistState();
  renderDashboard();
  if ($('#detail-modal').open) $('#detail-modal').close();
  showToast(`${removed.length} ticket${removed.length === 1 ? '' : 's'} deleted`);
}

async function updateTicket(ticket, changes, activityDetail = '') {
  Object.assign(ticket, changes, { updatedAt: nowIso() });
  recordActivity(changes.status ? 'updated' : changes.assignee ? 'assigned' : 'updated', ticket, activityDetail);
  await syncApi(`/api/tickets/${encodeURIComponent(ticket.id)}`, { method: 'PATCH', body: JSON.stringify(changes) });
  persistState();
  renderDashboard();
}

function downloadCsv() {
  const rows = [['Ticket', 'Subject', 'Requester', 'Category', 'Status', 'Priority', 'Assignee', 'Created', 'Description'], ...getFilteredTickets().map(ticket => [ticket.id, ticket.subject, ticket.requester, CATEGORY_NAMES[ticket.category], ticket.status, ticket.priority, ticket.assignee, formatDate(ticket.createdAt, { year: 'numeric', month: '2-digit', day: '2-digit' }), ticket.description])];
  const csv = rows.map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `book-ticket-export-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Ticket export downloaded');
}

function togglePopover(kind) {
  const popover = $('#top-popover');
  if (!popover.classList.contains('hidden') && popover.dataset.kind === kind) {
    popover.classList.add('hidden');
    return;
  }
  popover.dataset.kind = kind;
  if (kind === 'activity') {
    popover.innerHTML = `<h3>Recent activity</h3>${activityLog.length ? activityLog.slice(0, 4).map(item => `<p><strong>${escapeHtml(item.actor)}</strong> ${item.type === 'created' ? 'created' : item.type === 'replied' ? 'replied to' : 'updated'} ${escapeHtml(item.ticketId)} · ${escapeHtml(relativeTime(item.createdAt))}</p>`).join('') : '<p>No recent activity yet.</p>'}<button class="text-button" data-popover-action="activity">Open activity log →</button>`;
  } else {
    popover.innerHTML = '<h3>Jamie Davis</h3><p>Workspace administrator · Northstar Studio</p><p>Ticket data is saved in this browser and synced to the API when connected.</p>';
  }
  popover.classList.remove('hidden');
}

function setPageFromHash() {
  const current = location.hash.replace('#', '');
  $('#breadcrumb-page').textContent = current === 'tickets' ? 'Tickets' : current === 'analytics' ? 'Reports' : 'Overview';
}

function bindEvents() {
  $('#new-ticket-button').addEventListener('click', () => openTicketForm());
  $('#ticket-search').addEventListener('input', () => { currentPage = 1; renderTickets(); });
  ['status-filter', 'priority-filter', 'category-filter', 'sort-filter'].forEach(id => $(`#${id}`).addEventListener('change', () => {
    currentPage = 1;
    if (id === 'status-filter') setSelectedTab($(`#${id}`).value);
    renderTickets();
  }));
  $('#page-size').addEventListener('change', event => { pageSize = Number(event.target.value) || PAGE_SIZE_DEFAULT; currentPage = 1; renderTickets(); });
  $('#previous-page').addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderTickets(); } });
  $('#next-page').addEventListener('click', () => { const pages = Math.max(1, Math.ceil(getFilteredTickets().length / pageSize)); if (currentPage < pages) { currentPage++; renderTickets(); } });
  $('#select-page').addEventListener('change', event => {
    const filtered = getFilteredTickets();
    const pageTickets = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    pageTickets.forEach(ticket => event.target.checked ? selectedTicketIds.add(ticket.id) : selectedTicketIds.delete(ticket.id));
    renderTickets();
  });
  $('#ticket-rows').addEventListener('change', event => {
    const checkbox = event.target.closest('[data-select-ticket]');
    if (!checkbox) return;
    if (checkbox.checked) selectedTicketIds.add(checkbox.dataset.selectTicket);
    else selectedTicketIds.delete(checkbox.dataset.selectTicket);
    renderTickets();
  });
  $('#ticket-rows').addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) {
      if (!event.target.closest('.row-actions')) $$('.row-menu').forEach(menu => menu.classList.add('hidden'));
      return;
    }
    const ticket = tickets.find(item => item.id === button.dataset.ticketId);
    const action = button.dataset.action;
    if (action === 'menu') {
      const menu = button.nextElementSibling;
      const willOpen = menu.classList.contains('hidden');
      $$('.row-menu').forEach(item => item.classList.add('hidden'));
      menu.classList.toggle('hidden', !willOpen);
      button.setAttribute('aria-expanded', String(willOpen));
      return;
    }
    if (action === 'open' && ticket) openTicketDetails(ticket.id);
    if (action === 'edit' && ticket) openTicketForm(ticket);
    if (action === 'delete' && ticket) askConfirmation({ title: 'Delete this ticket?', message: `${ticket.id} · ${ticket.subject} will be permanently removed.`, action: () => deleteTickets([ticket.id]) });
  });
  $$('.ticket-tab').forEach(button => button.addEventListener('click', () => {
    const status = button.dataset.statusTab;
    activeFilter = { nav: '', assignee: '', priority: '' };
    $('#status-filter').value = status;
    $$('.nav-link').forEach(link => link.classList.remove('active'));
    setSelectedTab(status);
    currentPage = 1;
    renderTickets();
  }));
  $$('.nav-link').forEach(link => link.addEventListener('click', event => {
    const status = link.dataset.navFilter;
    const assignee = link.dataset.navAssignee;
    const priority = link.dataset.navPriority;
    const category = link.dataset.navCategory;
    const view = link.dataset.view;
    if (!status && !assignee && !priority && !category && !view) return;
    event.preventDefault();
    $$('.nav-link').forEach(item => item.classList.toggle('active', item === link));
    if (view === 'analytics') { location.hash = 'analytics'; setPageFromHash(); $('#analytics').scrollIntoView({ behavior: 'smooth' }); return; }
    if (view === 'overview') { activeFilter = { nav: '', assignee: '', priority: '' }; $('#status-filter').value = 'all'; $('#priority-filter').value = 'all'; $('#category-filter').value = 'all'; $('#ticket-search').value = ''; setSelectedTab('all'); location.hash = 'overview'; }
    else if (assignee) { activeFilter = { nav: '', assignee, priority: '' }; $('#status-filter').value = 'all'; setSelectedTab('all'); location.hash = 'tickets'; }
    else if (priority) { activeFilter = { nav: '', assignee: '', priority }; $('#priority-filter').value = priority; $('#status-filter').value = 'all'; setSelectedTab('all'); location.hash = 'tickets'; }
    else if (category) { activeFilter = { nav: '', assignee: '', priority: '' }; $('#category-filter').value = category; $('#status-filter').value = 'all'; setSelectedTab('all'); location.hash = 'tickets'; }
    else { activeFilter = { nav: status === 'Open' ? 'open' : '', assignee: '', priority: '' }; $('#status-filter').value = status; setSelectedTab(status === 'all' ? 'all' : status); location.hash = 'tickets'; }
    currentPage = 1;
    renderTickets();
    if (status || assignee || priority || category) $('#tickets').scrollIntoView({ behavior: 'smooth', block: 'start' });
    setPageFromHash();
  }));
  $('#reset-filters').addEventListener('click', () => {
    $('#ticket-search').value = '';
    $('#status-filter').value = 'all'; $('#priority-filter').value = 'all'; $('#category-filter').value = 'all';
    activeFilter = { nav: '', assignee: '', priority: '' }; setSelectedTab('all'); currentPage = 1; renderTickets();
  });
  $('#ticket-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    values.subject = values.subject.trim(); values.requester = values.requester.trim(); values.description = values.description.trim();
    const error = $('#form-error');
    if (!values.subject || !values.requester) { error.textContent = 'Subject and requester are required.'; error.classList.remove('hidden'); return; }
    if (values.subject.length > 120 || values.requester.length > 80 || values.description.length > 3000) { error.textContent = 'Please shorten one or more fields and try again.'; error.classList.remove('hidden'); return; }
    error.classList.add('hidden');
    if (editingTicketId) {
      const ticket = tickets.find(item => item.id === editingTicketId);
      const previousAssignee = ticket.assignee;
      const changes = { subject: values.subject, requester: values.requester, description: values.description, category: values.category, priority: values.priority, assignee: values.assignee };
      if (values.requester !== ticket.requester) {
        changes.initials = values.requester.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
        changes.color = ticket.color;
      }
      Object.assign(ticket, changes, { updatedAt: nowIso() });
      recordActivity(previousAssignee !== ticket.assignee ? 'assigned' : 'updated', ticket, previousAssignee !== ticket.assignee ? `assigned to ${ticket.assignee}` : 'ticket details changed');
      await syncApi(`/api/tickets/${encodeURIComponent(ticket.id)}`, { method: 'PATCH', body: JSON.stringify(changes) });
      showToast('Ticket updated');
    } else {
      const highestId = Math.max(2048, ...tickets.map(ticket => Number(ticket.id.replace('RL-', '')) || 0));
      const initials = values.requester.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'CU';
      const draft = normalizeTicket({ id: `RL-${highestId + 1}`, ...values, initials, color: 'blue', status: 'Open', createdAt: nowIso(), updatedAt: nowIso(), comments: [] });
      const remote = await syncApi('/api/tickets', { method: 'POST', body: JSON.stringify(values) });
      const created = remote ? normalizeTicket(remote) : draft;
      tickets.unshift(created);
      recordActivity('created', created);
      showToast('Ticket created');
    }
    currentPage = 1;
    persistState();
    renderDashboard();
    $('#ticket-modal').close();
    editingTicketId = null;
  });
  $('#detail-status').addEventListener('change', event => {
    const ticket = tickets.find(item => item.id === detailTicketId);
    if (ticket && ticket.status !== event.target.value) updateTicket(ticket, { status: event.target.value }, `status changed to ${event.target.value}`).then(() => showToast('Status updated'));
  });
  $('#detail-priority').addEventListener('change', event => {
    const ticket = tickets.find(item => item.id === detailTicketId);
    if (ticket && ticket.priority !== event.target.value) updateTicket(ticket, { priority: event.target.value }, `priority changed to ${event.target.value}`).then(() => showToast('Priority updated'));
  });
  $('#detail-assignee').addEventListener('change', event => {
    const ticket = tickets.find(item => item.id === detailTicketId);
    if (ticket && ticket.assignee !== event.target.value) updateTicket(ticket, { assignee: event.target.value }, `assigned to ${event.target.value}`).then(() => showToast('Assignee updated'));
  });
  $('#edit-ticket-button').addEventListener('click', () => {
    const ticket = tickets.find(item => item.id === detailTicketId);
    if (!ticket) return;
    $('#detail-modal').close(); openTicketForm(ticket);
  });
  $('#delete-ticket-button').addEventListener('click', () => {
    const ticket = tickets.find(item => item.id === detailTicketId);
    if (!ticket) return;
    askConfirmation({ title: 'Delete this ticket?', message: `${ticket.id} · ${ticket.subject} will be permanently removed.`, action: () => deleteTickets([ticket.id]) });
  });
  $('#comment-form').addEventListener('submit', async event => {
    event.preventDefault();
    const ticket = tickets.find(item => item.id === detailTicketId);
    const input = $('#comment-input'); const text = input.value.trim();
    if (!ticket || !text) return;
    const remote = await syncApi(`/api/tickets/${encodeURIComponent(ticket.id)}/comments`, { method: 'POST', body: JSON.stringify({ text }) });
    const comment = remote || { author: 'Jamie Davis', initials: 'JD', text, time: 'Just now', createdAt: nowIso() };
    ticket.comments.push(comment); ticket.updatedAt = nowIso(); input.value = '';
    recordActivity('replied', ticket);
    persistState(); renderComments(ticket); renderDashboard(); showToast('Reply added');
  });
  $('#confirm-action').addEventListener('click', async () => {
    const action = pendingConfirmAction; pendingConfirmAction = null; $('#confirm-modal').close();
    if (action) await action();
  });
  $('#bulk-action').addEventListener('change', async event => {
    const value = event.target.value;
    event.target.value = '';
    if (!value || selectedTicketIds.size === 0) return;
    const ids = [...selectedTicketIds];
    if (value === 'delete') {
      askConfirmation({ title: `Delete ${ids.length} tickets?`, message: 'Selected tickets and their conversation history will be permanently removed.', action: () => deleteTickets(ids) });
      return;
    }
    const [field, nextValue] = value.split(':');
    const changes = { [field]: nextValue };
    for (const ticket of tickets.filter(item => selectedTicketIds.has(item.id))) {
      Object.assign(ticket, changes, { updatedAt: nowIso() });
      recordActivity('updated', ticket, `${field} changed to ${nextValue}`);
      await syncApi(`/api/tickets/${encodeURIComponent(ticket.id)}`, { method: 'PATCH', body: JSON.stringify(changes) });
    }
    selectedTicketIds.clear(); persistState(); renderDashboard(); showToast(`${ids.length} tickets updated`);
  });
  $('#clear-selection').addEventListener('click', () => { selectedTicketIds.clear(); renderTickets(); });
  $('#export-button').addEventListener('click', downloadCsv);
  $('#priority-details').addEventListener('click', () => { setFilterState({ priority: 'Urgent', nav: 'urgent' }); $('#priority-filter').value = 'Urgent'; $('#tickets').scrollIntoView({ behavior: 'smooth' }); });
  $('#clear-activity').addEventListener('click', () => askConfirmation({ title: 'Clear recent activity?', message: 'This removes the activity feed from this browser. Your tickets will not be changed.', confirmText: 'Clear activity', action: async () => { activityLog = []; persistState(); renderActivity(); showToast('Activity cleared'); } }));
  $('#notifications-button').addEventListener('click', event => { event.stopPropagation(); togglePopover('activity'); });
  $('#user-chip').addEventListener('click', event => { event.stopPropagation(); togglePopover('account'); });
  $('#profile-menu').addEventListener('click', () => togglePopover('account'));
  $('#top-popover').addEventListener('click', event => {
    if (event.target.closest('[data-popover-action="activity"]')) { $('#top-popover').classList.add('hidden'); $('#recent-activity').scrollIntoView({ behavior: 'smooth' }); }
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('#top-popover, #notifications-button, #user-chip, #profile-menu')) $('#top-popover').classList.add('hidden');
    if (!event.target.closest('.row-actions')) $$('.row-menu').forEach(menu => { menu.classList.add('hidden'); menu.previousElementSibling?.setAttribute('aria-expanded', 'false'); });
    if (window.innerWidth <= 520 && !event.target.closest('#sidebar, #mobile-menu')) $('#sidebar').classList.remove('mobile-open');
  });
  $('#mobile-menu').addEventListener('click', event => { event.stopPropagation(); $('#sidebar').classList.toggle('mobile-open'); });
  $$('[data-close]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.close).close()));
  $$('.modal').forEach(dialog => dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); }));
  window.addEventListener('hashchange', setPageFromHash);
}

function initialize() {
  $('#date-label').textContent = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase();
  $('#page-size').value = String(PAGE_SIZE_DEFAULT);
  $('#loading-state').classList.remove('hidden');
  renderDashboard();
  bindEvents();
  setPageFromHash();
  loadRemoteTickets();
}

initialize();
