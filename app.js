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

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const validColor = value => ['mint', 'peach', 'lilac', 'blue', 'rose'].includes(value) ? value : 'blue';
const nowIso = () => new Date().toISOString();
const daysAgoIso = days => new Date(Date.now() - days * 86400000).toISOString();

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

let tickets = [];
let activityLog = [];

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
  // Ticket, comment, activity, and dashboard persistence is handled by Spring Boot/MySQL.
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

async function downloadCsv() {
  const exportPageSize = 100;
  const exportQuery = new URLSearchParams(queryString(0, exportPageSize));
  const csvHeaders = ['Ticket', 'Subject', 'Requester', 'Category', 'Status', 'Priority', 'Assignee', 'Created', 'Description'];

  try {
    const firstPage = await apiGet(`/tickets?${exportQuery.toString()}`);
    const totalPages = Math.max(0, Number(firstPage.totalPages) || 0);
    const pages = [firstPage];

    for (let page = 1; page < totalPages; page++) {
      exportQuery.set('page', String(page));
      pages.push(await apiGet(`/tickets?${exportQuery.toString()}`));
    }

    const uniqueTickets = new Map();
    for (const page of pages) {
      for (const ticket of page.tickets || []) {
        if (ticket?.id !== undefined && ticket?.id !== null) uniqueTickets.set(String(ticket.id), ticket);
      }
    }

    const csvRows = [csvHeaders, ...[...uniqueTickets.values()].map(ticket => [
      `#${ticket.id}`,
      ticket.subject,
      ticket.requesterName || 'Requester',
      ticket.category,
      toTitle(ticket.status),
      toTitle(ticket.priority),
      ticket.assignedToName || 'Unassigned',
      formatDate(ticket.createdAt, { year: 'numeric', month: '2-digit', day: '2-digit' }),
      ticket.description
    ])];
    const csv = csvRows.map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `book-ticket-export-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(uniqueTickets.size ? `Exported ${uniqueTickets.size} ticket${uniqueTickets.size === 1 ? '' : 's'}` : 'No tickets match these filters. Empty CSV downloaded.');
  } catch (error) {
    showToast(error.message || 'Unable to export tickets. Please try again.', 'error');
  }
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

function setMobileNavigation(open) {
  const sidebar = $('#sidebar');
  const toggle = $('#mobile-menu');
  sidebar.classList.toggle('mobile-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}

function bindEvents() {
  $('#new-ticket-button').addEventListener('click', () => openTicketForm());
  $('#ticket-search').addEventListener('input', () => { currentPage = 1; renderTickets(); });
  ['status-filter', 'priority-filter', 'category-filter', 'sort-filter'].forEach(id => $(`#${id}`).addEventListener('change', () => {
    currentPage = 1;
    if (id === 'status-filter') setSelectedTab($(`#${id}`).value);
    renderBackendTickets();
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
    if (window.innerWidth <= 520 && !event.target.closest('#sidebar, #mobile-menu')) setMobileNavigation(false);
  });
  $('#mobile-menu').addEventListener('click', event => { event.stopPropagation(); setMobileNavigation(!$('#sidebar').classList.contains('mobile-open')); });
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


// Module 8: Spring Boot integration. Session storage is used only for the JWT
// and non-sensitive display details; tickets, comments, activity, and metrics
// are always read from the backend database.
const API_BASE_URL = window.BOOK_TICKET_API_BASE || 'http://localhost:8080/api';
const AUTH_STORAGE_KEY = 'book-ticket-auth';
let authSession = readSession();
let ticketPage = { page: 0, size: PAGE_SIZE_DEFAULT, totalRecords: 0, totalPages: 0, hasNext: false, hasPrevious: false };
let dashboardStatistics = null;
let searchDebounceId = null;
let ticketRequestSequence = 0;
let registering = false;

function readSession() {
  try { return JSON.parse(sessionStorage.getItem(AUTH_STORAGE_KEY)) || null; } catch { return null; }
}

function saveSession(response) {
  authSession = { token: response.accessToken, userId: response.userId, fullName: response.fullName, email: response.email, role: response.role };
  sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authSession));
}

function clearSession() {
  authSession = null;
  sessionStorage.removeItem(AUTH_STORAGE_KEY);
  resetBackendView();
}

function apiErrorMessage(data, fallback) {
  if (data?.fields) return Object.values(data.fields).join(' ');
  return data?.message || data?.error || fallback;
}

async function api(method, path, body) {
  const headers = { Accept: 'application/json' };
  const publicAuthRequest = path === '/auth/login' || path === '/auth/register';
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authSession?.token && !publicAuthRequest) headers.Authorization = `Bearer ${authSession.token}`;
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new Error('Unable to reach the Spring Boot backend. Start it on port 8080 and try again.');
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && !publicAuthRequest) {
    clearSession();
    showAuthDialog();
    throw new Error('Your session has expired. Please sign in again.');
  }
  if (!response.ok) throw new Error(apiErrorMessage(data, `Request failed (${response.status}).`));
  return data;
}

const apiGet = path => api('GET', path);
const apiPost = (path, body) => api('POST', path, body);
const apiPut = (path, body) => api('PUT', path, body);
const apiPatch = (path, body) => api('PATCH', path, body);
const apiDelete = path => api('DELETE', path);

function toTitle(value) { return String(value || '').toLowerCase().replace(/\b\w/g, char => char.toUpperCase()); }
function initials(name) { return String(name || 'Unassigned').split(/\s+/).slice(0, 2).map(word => word[0] || '').join('').toUpperCase() || '—'; }
function categoryKey(value) {
  const normalized = String(value || 'account').toLowerCase();
  if (normalized.includes('bill')) return 'billing';
  if (normalized.includes('bug')) return 'bug';
  if (normalized.includes('feature')) return 'feature';
  return 'account';
}
function normalizeApiTicket(ticket) {
  return {
    ...ticket,
    apiId: ticket.id,
    id: `#${ticket.id}`,
    requester: ticket.requesterName || 'Requester',
    initials: initials(ticket.requesterName), color: 'blue',
    assignee: ticket.assignedToName || 'Unassigned',
    category: categoryKey(ticket.category),
    status: toTitle(ticket.status), priority: toTitle(ticket.priority),
    comments: []
  };
}
function enumValue(value) { return String(value || '').toUpperCase(); }
function selectedValue(id) { const value = $(`#${id}`).value; return value === 'all' ? null : value; }
function currentAssigneeId() { return activeFilter.assignee || null; }
function queryString(page = currentPage, size = pageSize) {
  const sortMap = { newest: ['createdAt', 'DESC'], oldest: ['createdAt', 'ASC'], priority: ['priority', 'DESC'], subject: ['subject', 'ASC'] };
  const [sortBy, sortDirection] = sortMap[$('#sort-filter').value] || sortMap.newest;
  const params = new URLSearchParams({ page: String(page), size: String(size), sortBy, sortDirection });
  const search = $('#ticket-search').value.trim();
  const status = selectedValue('status-filter'); const priority = selectedValue('priority-filter'); const category = selectedValue('category-filter');
  if (search) params.set('search', search);
  if (status) params.set('status', enumValue(status));
  if (priority) params.set('priority', enumValue(priority));
  if (category) params.set('category', category);
  if (currentAssigneeId()) params.set('assignedTo', currentAssigneeId());
  return params.toString();
}

function normalizeTicketPage(response, requestedPage) {
  const totalRecords = Math.max(0, Number(response.totalRecords) || 0);
  const totalPages = Math.max(0, Number(response.totalPages) || 0);
  const responsePage = Number.isInteger(response.page) ? response.page : requestedPage;
  return {
    totalRecords,
    totalPages,
    page: totalRecords > 0 && totalPages > 0 ? Math.min(Math.max(0, responsePage), totalPages - 1) : 0,
    needsRefetch: totalRecords > 0 && totalPages > 0 && (requestedPage >= totalPages || responsePage >= totalPages)
  };
}

function getTicketPaginationControls(pageInfo) {
  const totalRecords = Math.max(0, Number(pageInfo.totalRecords) || 0);
  const totalPages = Math.max(0, Number(pageInfo.totalPages) || 0);
  const hasPages = totalRecords > 0 && totalPages > 0;
  const page = hasPages ? Math.min(Math.max(0, Number(pageInfo.page) || 0), totalPages - 1) : 0;
  return {
    page,
    hasPages,
    label: hasPages ? `Page ${page + 1} of ${totalPages}` : 'No results',
    previousDisabled: !hasPages || page === 0,
    nextDisabled: !hasPages || page + 1 >= totalPages
  };
}

async function loadTickets(allowOutOfRangeRefetch = true) {
  const requestSequence = ++ticketRequestSequence;
  const requestedPage = currentPage;
  $('#loading-state').classList.remove('hidden');
  try {
    const response = await apiGet(`/tickets?${queryString()}`);
    if (requestSequence !== ticketRequestSequence) return;
    setBackendConnection('API connected', true);
    const pageMetadata = normalizeTicketPage(response, requestedPage);
    if (pageMetadata.needsRefetch && allowOutOfRangeRefetch) {
      currentPage = pageMetadata.totalPages - 1;
      return await loadTickets(false);
    }
    currentPage = pageMetadata.page;
    tickets = (response.tickets || []).map(normalizeApiTicket);
    ticketPage = {
      ...response,
      page: currentPage,
      size: Math.max(1, Number(response.size) || pageSize),
      totalRecords: pageMetadata.totalRecords,
      totalPages: pageMetadata.totalPages,
      hasPrevious: pageMetadata.totalRecords > 0 && currentPage > 0,
      hasNext: pageMetadata.totalRecords > 0 && currentPage + 1 < pageMetadata.totalPages
    };
    selectedTicketIds = new Set([...selectedTicketIds].filter(id => tickets.some(ticket => String(ticket.apiId) === String(id))));
    renderBackendTickets();
  } catch (error) {
    if (requestSequence !== ticketRequestSequence) return;
    if (authSession?.token) setBackendConnection('API unavailable', false);
    showToast(error.message, 'error');
  }
  finally {
    if (requestSequence === ticketRequestSequence) $('#loading-state').classList.add('hidden');
  }
}

async function loadDashboard() {
  try {
    dashboardStatistics = await apiGet('/dashboard/statistics');
    renderBackendMetrics(); renderBackendActivity();
  } catch (error) { showToast(error.message, 'error'); }
}

function renderBackendMetrics() {
  const data = dashboardStatistics || { totalTickets: 0, openTickets: 0, pendingTickets: 0, closedTickets: 0, priorityStatistics: {}, ticketCreationTrend: [] };
  const total = data.totalTickets || 0;
  $('#metric-total').textContent = total; $('#metric-open').textContent = data.openTickets || 0; $('#metric-pending').textContent = data.pendingTickets || 0; $('#metric-closed').textContent = data.closedTickets || 0;
  const share = value => `${total ? Math.round(value / total * 100) : 0}%`;
  $('#metric-total-share').textContent = total ? '100%' : '0%'; $('#metric-open-share').textContent = share(data.openTickets); $('#metric-pending-share').textContent = share(data.pendingTickets); $('#metric-closed-share').textContent = share(data.closedTickets);
  $('#nav-total').textContent = total; $('#nav-open').textContent = data.openTickets || 0; $('#tab-total').textContent = total; $('#tab-open').textContent = data.openTickets || 0; $('#tab-pending').textContent = data.pendingTickets || 0; $('#tab-closed').textContent = data.closedTickets || 0;
  renderBackendActivityChart(data.ticketCreationTrend || []); renderBackendPriorityChart(data.priorityStatistics || {}, total);
}

function renderBackendActivityChart(trend) {
  const svg = $('#activity-chart'); const width = 720, height = 190, left = 35, right = 10, top = 11, bottom = 27;
  const counts = trend.map(point => point.count || 0); const total = counts.reduce((sum, count) => sum + count, 0); $('#weekly-total').textContent = total;
  const maxValue = Math.max(4, ...counts); const chartHeight = height - top - bottom; const chartWidth = width - left - right;
  const points = counts.map((value, index) => ({ x: left + (chartWidth / Math.max(1, counts.length - 1)) * index, y: top + chartHeight - (value / maxValue) * chartHeight, value }));
  if (!points.length) { svg.innerHTML = ''; return; }
  const linePath = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' '); const areaPath = `${linePath} L ${points.at(-1).x} ${height - bottom} L ${points[0].x} ${height - bottom} Z`;
  const labels = trend.map(point => formatDate(`${point.date}T00:00:00`, { weekday: 'short' }));
  const grid = [0, .5, 1].map(fraction => { const y = top + chartHeight * fraction; return `<line class="chart-gridline" x1="${left}" y1="${y}" x2="${width - right}" y2="${y}"/><text class="chart-axis-label" x="0" y="${y + 3}">${Math.round(maxValue * (1 - fraction))}</text>`; }).join('');
  const labelsHtml = points.map((point, index) => `<text class="chart-axis-label" text-anchor="middle" x="${point.x}" y="${height - 7}">${labels[index]}</text>`).join('');
  svg.innerHTML = `<defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#6975dc" stop-opacity=".17"/><stop offset="100%" stop-color="#6975dc" stop-opacity="0"/></linearGradient></defs>${grid}<path class="chart-area" d="${areaPath}"/><path class="chart-line" d="${linePath}"/>${points.map(point => `<circle class="chart-point" cx="${point.x}" cy="${point.y}" r="3.2"><title>${point.value} tickets</title></circle>`).join('')}${labelsHtml}`;
}

function renderBackendPriorityChart(statistics = {}, total = 0) {
  const colors = { urgent: '#c74e58', high: '#d99a45', normal: '#6775d6', low: '#81a3ce' }; const ordered = ['urgent', 'high', 'normal', 'low'];
  let position = 0; const stops = ordered.map(key => { const next = total ? position + ((statistics[key] || 0) / total * 100) : position; const stop = `${colors[key]} ${position}% ${next}%`; position = next; return stop; });
  $('#priority-total').textContent = total; $('#priority-donut').style.background = total ? `conic-gradient(${stops.join(',')})` : '#e8ebf1';
  $('#priority-legend').innerHTML = ordered.map(key => `<div class="priority-legend-item"><i style="background:${colors[key]}"></i><span>${toTitle(key)}</span><strong>${statistics[key] || 0}</strong></div>`).join('');
}

function renderBackendTickets() {
  const rows = $('#ticket-rows');
  rows.innerHTML = tickets.map(ticket => {
    const [glyph, glyphClass] = categoryGlyph(ticket.category); const disabledDelete = authSession?.role !== 'ADMIN' ? 'hidden' : '';
    return `<tr><td><input type="checkbox" data-select-ticket="${ticket.apiId}" ${selectedTicketIds.has(String(ticket.apiId)) ? 'checked' : ''}></td><td><div class="subject-cell"><span class="subject-glyph ${glyphClass}">${glyph}</span><button class="ticket-subject" data-action="open" data-ticket-id="${ticket.apiId}">${escapeHtml(ticket.subject)}<span class="ticket-key">${escapeHtml(ticket.id)}</span></button></div></td><td><div class="requester-cell"><span class="avatar ${ticket.color}">${escapeHtml(ticket.initials)}</span><span>${escapeHtml(ticket.requester)}</span></div></td><td><span class="category-pill">${escapeHtml(CATEGORY_NAMES[ticket.category])}</span></td><td><span class="status-badge ${statusClass(ticket.status)}">${escapeHtml(ticket.status)}</span></td><td><span class="priority-label priority-${ticket.priority.toLowerCase()}">${escapeHtml(ticket.priority)}</span></td><td><div class="assignee-cell"><span class="avatar mint">${escapeHtml(initials(ticket.assignee))}</span><span>${escapeHtml(ticket.assignee)}</span></div></td><td class="updated-cell">${escapeHtml(relativeTime(ticket.updatedAt))}</td><td class="row-actions"><button class="row-menu-button" data-action="menu" data-ticket-id="${ticket.apiId}" aria-label="Actions">···</button><div class="row-menu hidden"><button data-action="open" data-ticket-id="${ticket.apiId}">View details</button><button data-action="edit" data-ticket-id="${ticket.apiId}">Edit ticket</button><button class="menu-delete ${disabledDelete}" data-action="delete" data-ticket-id="${ticket.apiId}">Delete ticket</button></div></td></tr>`;
  }).join('');
  const empty = Number(ticketPage.totalRecords) === 0; $('#empty-state').classList.toggle('hidden', !empty);
  const start = ticketPage.totalRecords ? ticketPage.page * ticketPage.size + 1 : 0; const end = Math.min((ticketPage.page + 1) * ticketPage.size, ticketPage.totalRecords);
  $('#result-count').textContent = empty ? 'No tickets to show' : `Showing ${start}–${end} of ${ticketPage.totalRecords} tickets`;
  const pagination = getTicketPaginationControls(ticketPage);
  $('#page-label').textContent = pagination.label;
  $('#previous-page').disabled = pagination.previousDisabled;
  $('#next-page').disabled = pagination.nextDisabled;
  $('#select-page').checked = tickets.length > 0 && tickets.every(ticket => selectedTicketIds.has(String(ticket.apiId))); $('#selected-count').textContent = selectedTicketIds.size; $('#bulk-toolbar').classList.toggle('hidden', selectedTicketIds.size === 0);
}

function renderBackendActivity() {
  const activities = dashboardStatistics?.recentActivity || []; const list = $('#activity-list');
  list.innerHTML = activities.length ? activities.slice(0, 6).map(item => `<article class="activity-item"><span class="avatar blue">${escapeHtml(initials(item.actorName))}</span><div class="activity-copy"><p><strong>${escapeHtml(item.actorName)}</strong> ${escapeHtml(item.action.toLowerCase())} <strong>#${item.ticketId}</strong> · ${escapeHtml(item.ticketSubject)}</p><time>${escapeHtml(relativeTime(item.createdAt))}</time></div></article>`).join('') : '<p class="activity-empty">No recent activity yet.</p>';
}

function activeTicket(id) { return tickets.find(ticket => String(ticket.apiId) === String(id)); }

function updateProfileUi() {
  const name = authSession?.fullName || 'Guest';
  const role = authSession?.role === 'ADMIN' ? 'Workspace admin' : 'Support agent';
  $$('.user-chip span:not(.avatar)').forEach(element => { if (!element.classList.contains('chevron')) element.textContent = name; });
  $$('.profile-copy strong').forEach(element => element.textContent = name);
  $$('.profile-copy small').forEach(element => element.textContent = role);
  $('#user-chip').setAttribute('aria-label', `Account for ${name}`);
  const heading = $('#overview .page-heading h1');
  if (heading?.firstChild) heading.firstChild.textContent = `Good morning, ${name.split(/\s+/)[0]} `;
  $$('.avatar.blue').forEach(element => { if (element.closest('#comment-list')) return; element.textContent = initials(name); });
  const isAdmin = authSession?.role === 'ADMIN';
  $('#new-ticket-button').classList.toggle('hidden', !isAdmin);
  [...$('#bulk-action').options].forEach(option => {
    if (option.value === 'delete') option.hidden = !isAdmin;
  });
}

function setBackendConnection(label, connected = false) {
  const badge = $('#connection-state');
  badge.classList.toggle('connected', connected);
  badge.innerHTML = `<i></i>${escapeHtml(label)}`;
}

function resetBackendView() {
  ticketRequestSequence++;
  tickets = [];
  dashboardStatistics = null;
  ticketPage = { page: 0, size: pageSize, totalRecords: 0, totalPages: 0, hasNext: false, hasPrevious: false };
  currentPage = 0;
  selectedTicketIds.clear();
  updateProfileUi();
  renderBackendMetrics();
  renderBackendTickets();
  renderBackendActivity();
  setBackendConnection('Sign in to connect');
}

function showAuthDialog() {
  if (!$('#auth-modal').open) $('#auth-modal').showModal();
}

function toggleAuthMode() {
  registering = !registering;
  $('#auth-eyebrow').textContent = registering ? 'CREATE ACCOUNT' : 'WELCOME BACK';
  $('#auth-title').textContent = registering ? 'Create your support account' : 'Sign in to Book Ticket';
  $('#auth-submit').textContent = registering ? 'Create account' : 'Sign in';
  $('#auth-switch').textContent = registering ? 'I already have an account' : 'Create an account';
  $('.auth-name').classList.toggle('hidden', !registering);
  $('#auth-form').elements.fullName.required = registering;
  $('#auth-form').elements.password.autocomplete = registering ? 'new-password' : 'current-password';
  $('#auth-error').classList.add('hidden');
}

function setFormError(id, message) {
  const field = $(id); field.textContent = message; field.classList.remove('hidden');
}

function populateAssigneeOptions(select, selectedId = null) {
  const agents = new Map();
  tickets.forEach(ticket => { if (ticket.assignedToId && ticket.assignedToName) agents.set(String(ticket.assignedToId), ticket.assignedToName); });
  if (selectedId && !agents.has(String(selectedId))) agents.set(String(selectedId), activeTicket(detailTicketId)?.assignee || 'Assigned agent');
  select.innerHTML = '<option value="">Unassigned</option>' + [...agents.entries()].map(([id, name]) => `<option value="${escapeHtml(id)}">${escapeHtml(name)}</option>`).join('');
  select.value = selectedId == null ? '' : String(selectedId);
}

async function openBackendTicketDetails(ticketId) {
  try {
    const source = activeTicket(ticketId);
    const response = await apiGet(`/tickets/${encodeURIComponent(ticketId)}`);
    const ticket = normalizeApiTicket(response); tickets = tickets.map(item => String(item.apiId) === String(ticketId) ? ticket : item);
    detailTicketId = ticket.apiId;
    $('#detail-id').textContent = `#${ticket.apiId}`; $('#detail-title').textContent = ticket.subject; $('#detail-description-text').textContent = ticket.description || 'No description was provided for this ticket.';
    $('#detail-requester').innerHTML = `<span class="avatar blue">${escapeHtml(initials(ticket.requester))}</span><span><strong>${escapeHtml(ticket.requester)}</strong><small>${escapeHtml(CATEGORY_NAMES[ticket.category])} · Created ${escapeHtml(formatDate(ticket.createdAt, { month: 'short', day: 'numeric', year: 'numeric' }))}</small></span>`;
    $('#detail-status').value = ticket.status; $('#detail-priority').value = ticket.priority; populateAssigneeOptions($('#detail-assignee'), ticket.assignedToId);
    const agentMode = authSession?.role !== 'ADMIN';
    $('#detail-assignee').disabled = agentMode; $('#delete-ticket-button').classList.toggle('hidden', agentMode); $('#edit-ticket-button').classList.toggle('hidden', false);
    $('#detail-modal').showModal();
    await Promise.all([loadComments(ticket.apiId), loadTicketActivity(ticket.apiId)]);
  } catch (error) { showToast(error.message, 'error'); }
}

async function loadComments(ticketId) {
  try {
    const comments = await apiGet(`/tickets/${encodeURIComponent(ticketId)}/comments`);
    const ticket = activeTicket(ticketId); if (ticket) ticket.comments = comments;
    $('#comment-count').textContent = `${comments.length} ${comments.length === 1 ? 'reply' : 'replies'}`;
    $('#comment-list').innerHTML = comments.length ? comments.map(comment => `<article class="comment"><span class="avatar blue">${escapeHtml(initials(comment.authorName))}</span><div class="comment-body"><div class="comment-meta"><strong>${escapeHtml(comment.authorName)}</strong><time>${escapeHtml(relativeTime(comment.createdAt))}</time></div><p>${escapeHtml(comment.message)}</p></div></article>`).join('') : '<p class="comment-empty">No replies yet. Add the first reply below.</p>';
  } catch (error) { $('#comment-list').innerHTML = `<p class="comment-empty">${escapeHtml(error.message)}</p>`; }
}

async function loadTicketActivity(ticketId) {
  try {
    const activities = await apiGet(`/tickets/${encodeURIComponent(ticketId)}/activity`);
    $('#detail-activity-list').innerHTML = activities.length ? activities.map(item => `<article class="activity-item"><span class="avatar blue">${escapeHtml(initials(item.userName))}</span><div class="activity-copy"><p><strong>${escapeHtml(item.userName)}</strong> ${escapeHtml(item.action)}${item.oldValue || item.newValue ? ` — ${escapeHtml(item.oldValue || '—')} → ${escapeHtml(item.newValue || '—')}` : ''}</p><time>${escapeHtml(relativeTime(item.createdAt))}</time></div></article>`).join('') : '<p class="comment-empty">No activity yet.</p>';
  } catch (error) { $('#detail-activity-list').innerHTML = `<p class="comment-empty">${escapeHtml(error.message)}</p>`; }
}

async function refreshBackendData() { await Promise.all([loadTickets(), loadDashboard()]); }

async function saveTicketForm(event) {
  event.preventDefault(); const form = event.currentTarget; const raw = Object.fromEntries(new FormData(form).entries());
  const payload = { subject: raw.subject.trim(), description: raw.description.trim(), category: raw.category, assignedToId: raw.assigneeId ? Number(raw.assigneeId) : null };
  if (!payload.subject || !payload.description) return setFormError('#form-error', 'Subject and description are required.');
  $('#form-error').classList.add('hidden');
  try {
    if (editingTicketId) await apiPut(`/tickets/${editingTicketId}`, payload);
    else await apiPost('/tickets', payload);
    const wasEditing = Boolean(editingTicketId);
    $('#ticket-modal').close(); editingTicketId = null; currentPage = 0; await refreshBackendData(); showToast(wasEditing ? 'Ticket updated' : 'Ticket created');
  } catch (error) { setFormError('#form-error', error.message); }
}

function openBackendTicketForm(ticket = null) {
  editingTicketId = ticket?.apiId || null; const form = $('#ticket-form'); form.reset(); $('#form-error').classList.add('hidden');
  $('#form-title').textContent = ticket ? 'Edit ticket' : 'Create a ticket'; $('#form-eyebrow').textContent = ticket ? `EDIT #${ticket.apiId}` : 'NEW REQUEST';
  form.elements.subject.value = ticket?.subject || ''; form.elements.description.value = ticket?.description || ''; form.elements.category.value = ticket?.category || 'account';
  form.elements.requester.closest('.form-field').classList.add('hidden'); form.elements.requester.required = false;
  form.elements.priority.closest('.form-field').classList.add('hidden'); form.elements.assignee.closest('.form-field').classList.add('hidden');
  let assigneeInput = form.elements.assigneeId;
  if (!assigneeInput) { assigneeInput = document.createElement('select'); assigneeInput.name = 'assigneeId'; assigneeInput.className = 'hidden'; form.append(assigneeInput); }
  populateAssigneeOptions(assigneeInput, ticket?.assignedToId); assigneeInput.classList.toggle('hidden', authSession?.role !== 'ADMIN');
  $('#ticket-modal').showModal();
}

async function deleteBackendTickets(ids) {
  try { for (const id of ids) await apiDelete(`/tickets/${encodeURIComponent(id)}`); selectedTicketIds.clear(); $('#detail-modal').close(); await refreshBackendData(); showToast(`${ids.length} ticket${ids.length === 1 ? '' : 's'} deleted`); }
  catch (error) { showToast(error.message, 'error'); }
}

async function patchTicket(ticketId, endpoint, payload, successMessage) {
  try { await apiPatch(`/tickets/${ticketId}/${endpoint}`, payload); await refreshBackendData(); const refreshed = activeTicket(ticketId); if (refreshed && $('#detail-modal').open) await openBackendTicketDetails(ticketId); showToast(successMessage); }
  catch (error) { showToast(error.message, 'error'); await openBackendTicketDetails(ticketId); }
}

function bindBackendEvents() {
  $('#auth-switch').addEventListener('click', toggleAuthMode);
  $('#auth-form').addEventListener('submit', async event => {
    event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); $('#auth-error').classList.add('hidden');
    try { const result = registering ? await apiPost('/auth/register', values) : await apiPost('/auth/login', { email: values.email, password: values.password }); saveSession(result); $('#auth-modal').close(); updateProfileUi(); await refreshBackendData(); showToast(registering ? 'Account created' : 'Signed in'); }
    catch (error) { setFormError('#auth-error', error.message); }
  });
  $('#new-ticket-button').addEventListener('click', () => openBackendTicketForm());
  $('#export-button').addEventListener('click', downloadCsv);
  $('#ticket-search').addEventListener('input', () => { window.clearTimeout(searchDebounceId); searchDebounceId = window.setTimeout(() => { currentPage = 0; loadTickets(); }, 300); });
  ['status-filter', 'priority-filter', 'category-filter', 'sort-filter'].forEach(id => $(`#${id}`).addEventListener('change', () => { currentPage = 0; loadTickets(); }));
  $('#page-size').addEventListener('change', event => { pageSize = Number(event.target.value) || PAGE_SIZE_DEFAULT; currentPage = 0; loadTickets(); });
  $('#previous-page').addEventListener('click', () => { if (ticketPage.hasPrevious) { currentPage--; loadTickets(); } }); $('#next-page').addEventListener('click', () => { if (ticketPage.hasNext) { currentPage++; loadTickets(); } });
  $$('.ticket-tab').forEach(button => button.addEventListener('click', () => { $('#status-filter').value = button.dataset.statusTab === 'all' ? 'all' : button.dataset.statusTab; setSelectedTab(button.dataset.statusTab); currentPage = 0; loadTickets(); }));
  $('#reset-filters').addEventListener('click', () => { $('#ticket-search').value = ''; $('#status-filter').value = 'all'; $('#priority-filter').value = 'all'; $('#category-filter').value = 'all'; $('#sort-filter').value = 'newest'; currentPage = 0; loadTickets(); });
  $('#ticket-rows').addEventListener('click', event => { const button = event.target.closest('[data-action]'); if (!button) return; const id = button.dataset.ticketId; if (button.dataset.action === 'open') openBackendTicketDetails(id); if (button.dataset.action === 'edit') openBackendTicketForm(activeTicket(id)); if (button.dataset.action === 'delete') askConfirmation({ title: 'Delete this ticket?', message: 'This ticket will be permanently removed.', action: () => deleteBackendTickets([id]) }); if (button.dataset.action === 'menu') { button.nextElementSibling.classList.toggle('hidden'); } });
  $('#ticket-rows').addEventListener('change', event => { const input = event.target.closest('[data-select-ticket]'); if (!input) return; input.checked ? selectedTicketIds.add(String(input.dataset.selectTicket)) : selectedTicketIds.delete(String(input.dataset.selectTicket)); renderBackendTickets(); });
  $('#select-page').addEventListener('change', event => { tickets.forEach(ticket => event.target.checked ? selectedTicketIds.add(String(ticket.apiId)) : selectedTicketIds.delete(String(ticket.apiId))); renderBackendTickets(); });
  $('#ticket-form').addEventListener('submit', saveTicketForm);
  $('#detail-status').addEventListener('change', event => patchTicket(detailTicketId, 'status', { status: enumValue(event.target.value) }, 'Status updated'));
  $('#detail-priority').addEventListener('change', event => patchTicket(detailTicketId, 'priority', { priority: enumValue(event.target.value) }, 'Priority updated'));
  $('#detail-assignee').addEventListener('change', event => { if (event.target.value) patchTicket(detailTicketId, 'assign', { assignedToId: Number(event.target.value) }, 'Assignee updated'); });
  $('#edit-ticket-button').addEventListener('click', () => { const ticket = activeTicket(detailTicketId); $('#detail-modal').close(); openBackendTicketForm(ticket); });
  $('#delete-ticket-button').addEventListener('click', () => askConfirmation({ title: 'Delete this ticket?', message: 'This ticket will be permanently removed.', action: () => deleteBackendTickets([detailTicketId]) }));
  $('#comment-form').addEventListener('submit', async event => { event.preventDefault(); const message = $('#comment-input').value.trim(); if (!message) return; try { await apiPost(`/tickets/${detailTicketId}/comments`, { message }); $('#comment-input').value = ''; await Promise.all([loadComments(detailTicketId), loadTicketActivity(detailTicketId), loadDashboard()]); showToast('Reply added'); } catch (error) { showToast(error.message, 'error'); } });
  $('#confirm-action').addEventListener('click', async () => { const action = pendingConfirmAction; pendingConfirmAction = null; $('#confirm-modal').close(); if (action) await action(); });
  $('#bulk-action').addEventListener('change', async event => { const [kind, value] = event.target.value.split(':'); event.target.value = ''; const ids = [...selectedTicketIds]; if (!kind || !ids.length) return; if (kind === 'delete') return askConfirmation({ title: `Delete ${ids.length} tickets?`, message: 'Selected tickets will be permanently removed.', action: () => deleteBackendTickets(ids) }); try { for (const id of ids) await apiPatch(`/tickets/${id}/${kind === 'status' ? 'status' : 'priority'}`, { [kind]: enumValue(value) }); selectedTicketIds.clear(); await refreshBackendData(); showToast(`${ids.length} tickets updated`); } catch (error) { showToast(error.message, 'error'); } });
  $('#clear-selection').addEventListener('click', () => { selectedTicketIds.clear(); renderBackendTickets(); });
  $('#priority-details').addEventListener('click', () => { $('#priority-filter').value = 'Urgent'; currentPage = 0; loadTickets(); $('#tickets').scrollIntoView({ behavior: 'smooth' }); });
  $$('.nav-link').forEach(link => link.addEventListener('click', () => {
    $$('.nav-link').forEach(item => item.classList.remove('active'));
    link.classList.add('active');
    if (link.dataset.view === 'overview') {
      activeFilter = { nav: '', assignee: '', priority: '' };
      $('#status-filter').value = 'all'; $('#priority-filter').value = 'all'; $('#category-filter').value = 'all'; $('#ticket-search').value = '';
      setSelectedTab('all'); currentPage = 0; loadTickets();
      return;
    }
    if (link.dataset.navAssignee) {
      activeFilter = { nav: '', assignee: authSession?.role === 'AGENT' ? String(authSession.userId) : '', priority: '' };
      $('#status-filter').value = 'all'; $('#priority-filter').value = 'all'; $('#category-filter').value = 'all'; $('#ticket-search').value = '';
    } else if (link.dataset.navPriority) {
      activeFilter = { nav: '', assignee: '', priority: link.dataset.navPriority };
      $('#priority-filter').value = link.dataset.navPriority; $('#status-filter').value = 'all'; $('#category-filter').value = 'all'; $('#ticket-search').value = '';
    } else if (link.dataset.navCategory) {
      activeFilter = { nav: '', assignee: '', priority: '' };
      $('#category-filter').value = link.dataset.navCategory; $('#status-filter').value = 'all'; $('#priority-filter').value = 'all'; $('#ticket-search').value = '';
    } else if (link.dataset.navFilter) {
      activeFilter = { nav: '', assignee: '', priority: '' };
      $('#status-filter').value = link.dataset.navFilter === 'all' ? 'all' : link.dataset.navFilter;
      $('#priority-filter').value = 'all'; $('#category-filter').value = 'all'; $('#ticket-search').value = '';
      setSelectedTab(link.dataset.navFilter === 'all' ? 'all' : link.dataset.navFilter);
    }
    if (link.dataset.navAssignee || link.dataset.navPriority || link.dataset.navCategory || link.dataset.navFilter) {
      currentPage = 0; loadTickets();
    }
  }));
  $('#notifications-button').addEventListener('click', event => {
    event.stopPropagation();
    const popover = $('#top-popover');
    const activities = dashboardStatistics?.recentActivity || [];
    popover.dataset.kind = 'activity';
    popover.innerHTML = `<h3>Recent activity</h3>${activities.length ? activities.slice(0, 4).map(item => `<p><strong>${escapeHtml(item.actorName)}</strong> ${escapeHtml(item.action.toLowerCase())} <strong>#${item.ticketId}</strong> · ${escapeHtml(relativeTime(item.createdAt))}</p>`).join('') : '<p>No recent activity yet.</p>'}<button class="text-button" data-popover-action="activity">Open activity log →</button>`;
    popover.classList.toggle('hidden');
  });
  $('#top-popover').addEventListener('click', event => {
    if (event.target.closest('[data-popover-action="activity"]')) { $('#top-popover').classList.add('hidden'); $('#recent-activity').scrollIntoView({ behavior: 'smooth' }); }
  });
  $('#mobile-menu').addEventListener('click', event => { event.stopPropagation(); setMobileNavigation(!$('#sidebar').classList.contains('mobile-open')); });
  document.addEventListener('click', event => {
    if (!event.target.closest('#top-popover, #notifications-button')) $('#top-popover').classList.add('hidden');
    if (!event.target.closest('.row-actions')) $$('.row-menu').forEach(menu => menu.classList.add('hidden'));
    if (window.innerWidth <= 520 && !event.target.closest('#sidebar, #mobile-menu')) setMobileNavigation(false);
  });
  window.addEventListener('hashchange', setPageFromHash);
  $('#clear-activity').classList.add('hidden');
  $('#profile-menu').addEventListener('click', () => { clearSession(); showAuthDialog(); });
  $('#user-chip').addEventListener('click', () => { clearSession(); showAuthDialog(); });
  $$('[data-close]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.close).close()));
}

async function initializeBackend() {
  $('#date-label').textContent = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase();
  $('#page-size').value = String(PAGE_SIZE_DEFAULT); currentPage = 0; bindBackendEvents(); updateProfileUi();
  if (!authSession?.token) { resetBackendView(); showAuthDialog(); return; }
  setBackendConnection('Connecting…');
  await refreshBackendData();
}

initializeBackend();
