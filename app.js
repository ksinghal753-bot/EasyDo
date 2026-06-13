/* ═══════════════════════════════════════════════════
   EasyDo — app.js  |  All Application Logic
   ═══════════════════════════════════════════════════ */

'use strict';

// ═══════════════════ STATE ═══════════════════

let currentUser    = null;   // { username, name, email, password, photo, bio }
let tasks          = [];     // array of task objects
let currentSection = 'dashboard';
let calendarDate   = new Date();
let calSelectedDate= null;
let confirmCallback= null;
let sidebarCollapsed = false;
let mobileSidebarOpen = false;

// ═══════════════════ STORAGE HELPERS ═══════════════════

function storageKey(key) {
  return currentUser ? `easydo_${currentUser.username}_${key}` : `easydo_${key}`;
}

function saveUsers(users) {
  localStorage.setItem('easydo_users', JSON.stringify(users));
}

function getUsers() {
  return JSON.parse(localStorage.getItem('easydo_users') || '{}');
}

function saveTasks() {
  localStorage.setItem(storageKey('tasks'), JSON.stringify(tasks));
}

function loadTasks() {
  tasks = JSON.parse(localStorage.getItem(storageKey('tasks')) || '[]');
}

function saveSettings(settings) {
  localStorage.setItem(storageKey('settings'), JSON.stringify(settings));
}

function getSettings() {
  return JSON.parse(localStorage.getItem(storageKey('settings')) || '{}');
}

function saveSetting(key, value) {
  const s = getSettings();
  s[key] = value;
  saveSettings(s);
}

// ═══════════════════ INIT ═══════════════════

document.addEventListener('DOMContentLoaded', () => {
  updateDateTime();
  setInterval(updateDateTime, 60000);

  // Check if logged in
  const saved = localStorage.getItem('easydo_current_user');
  if (saved) {
    currentUser = JSON.parse(saved);
    enterApp();
  }

  // Set today's date as default for task due date
  const today = new Date().toISOString().split('T')[0];
  const taskDueInput = document.getElementById('task-due');
  if (taskDueInput) taskDueInput.value = today;
});

// ═══════════════════ DATETIME ═══════════════════

function updateDateTime() {
  const now = new Date();
  const days   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  const dayEl  = document.getElementById('day-name');
  const dateEl = document.getElementById('date-full');
  if (dayEl)  dayEl.textContent  = days[now.getDay()];
  if (dateEl) dateEl.textContent = `${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;

  // Dashboard greeting
  const hour = now.getHours();
  let greeting = 'Good morning';
  if (hour >= 12 && hour < 17) greeting = 'Good afternoon';
  else if (hour >= 17)          greeting = 'Good evening';

  const greetEl = document.getElementById('dashboard-greeting');
  if (greetEl) greetEl.textContent = `${greeting}, ${currentUser ? currentUser.name || currentUser.username : 'there'}! Ready to conquer today?`;

  // Today subtitle
  const todaySubEl = document.getElementById('today-subtitle');
  if (todaySubEl) todaySubEl.textContent = `Tasks due today — ${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()}`;
}

// ═══════════════════ AUTH TABS ═══════════════════

function switchAuthTab(tab) {
  const loginForm  = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const tabLogin   = document.getElementById('tab-login');
  const tabSignup  = document.getElementById('tab-signup');

  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    signupForm.classList.add('hidden');
    tabLogin.classList.add('active');
    tabSignup.classList.remove('active');
  } else {
    loginForm.classList.add('hidden');
    signupForm.classList.remove('hidden');
    tabLogin.classList.remove('active');
    tabSignup.classList.add('active');
  }
}

function togglePassword(inputId, btn) {
  const inp = document.getElementById(inputId);
  if (inp.type === 'password') { inp.type = 'text'; btn.textContent = '🙈'; }
  else                          { inp.type = 'password'; btn.textContent = '👁'; }
}

// ═══════════════════ LOGIN / SIGNUP ═══════════════════

function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  const errEl    = document.getElementById('login-error');
  errEl.textContent = '';

  const users = getUsers();

  if (!users[username]) {
    errEl.textContent = '❌ Username not found. Please sign up first.';
    return;
  }
  if (users[username].password !== btoa(password)) {
    errEl.textContent = '❌ Incorrect password. Please try again.';
    return;
  }

  currentUser = users[username];
  localStorage.setItem('easydo_current_user', JSON.stringify(currentUser));
  enterApp();
}

function handleSignup(e) {
  e.preventDefault();
  const name     = document.getElementById('signup-name').value.trim();
  const username = document.getElementById('signup-username').value.trim();
  const email    = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;
  const confirm  = document.getElementById('signup-confirm').value;
  const errEl    = document.getElementById('signup-error');
  errEl.textContent = '';

  if (username.length < 3) { errEl.textContent = '❌ Username must be at least 3 characters.'; return; }
  if (password.length < 6) { errEl.textContent = '❌ Password must be at least 6 characters.'; return; }
  if (password !== confirm) { errEl.textContent = '❌ Passwords do not match.'; return; }

  const users = getUsers();
  if (users[username]) { errEl.textContent = '❌ Username already taken. Choose another.'; return; }

  const newUser = { username, name: name || username, email, password: btoa(password), photo: '', bio: '' };
  users[username] = newUser;
  saveUsers(users);

  currentUser = newUser;
  localStorage.setItem('easydo_current_user', JSON.stringify(currentUser));
  enterApp();
}

function handleGoogleLogin() {
  // Simulate Google login
  const googleUser = {
    username: 'google_user',
    name: 'Google User',
    email: 'user@gmail.com',
    password: btoa('google123'),
    photo: '',
    bio: 'Signed in with Google'
  };
  const users = getUsers();
  if (!users[googleUser.username]) {
    users[googleUser.username] = googleUser;
    saveUsers(users);
  } else {
    Object.assign(googleUser, users[googleUser.username]);
  }
  currentUser = googleUser;
  localStorage.setItem('easydo_current_user', JSON.stringify(currentUser));
  showToast('✅ Signed in with Google!');
  enterApp();
}

function handleLogout() {
  showConfirm('🚪', 'Log Out?', 'Are you sure you want to log out?', () => {
    localStorage.removeItem('easydo_current_user');
    currentUser = null;
    tasks = [];
    document.getElementById('app').classList.add('hidden');
    document.getElementById('login-page').classList.remove('hidden');
    // Reset forms
    document.getElementById('login-form').reset();
    document.getElementById('signup-form').reset();
    document.getElementById('login-error').textContent = '';
    document.getElementById('signup-error').textContent = '';
    switchAuthTab('login');
    showToast('👋 Logged out successfully!');
  });
}

function showForgotModal() {
  showToast('💡 Password reset link would be sent to your email!');
}

// ═══════════════════ ENTER APP ═══════════════════

function enterApp() {
  document.getElementById('login-page').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');

  loadTasks();
  applyUserSettings();
  updateUserUI();
  updateDateTime();
  openSection('dashboard');
  renderAll();
}

function applyUserSettings() {
  const s = getSettings();
  if (s.theme) {
    document.documentElement.setAttribute('data-theme', s.theme);
  }
  // Apply toggle states
  if (s['2fa'] !== undefined)       safeCheck('toggle-2fa', s['2fa']);
  if (s.profileVisible !== undefined) safeCheck('toggle-profile-vis', s.profileVisible);
  if (s.taskShare !== undefined)    safeCheck('toggle-task-share', s.taskShare);
  if (s.analytics !== undefined)    safeCheck('toggle-analytics', s.analytics);
  if (s.reminders !== undefined)    safeCheck('toggle-reminders', s.reminders);
  if (s.dailySummary !== undefined) safeCheck('toggle-summary', s.dailySummary);
  if (s.achievements !== undefined) safeCheck('toggle-achievements', s.achievements);
}

function safeCheck(id, val) {
  const el = document.getElementById(id);
  if (el) el.checked = val;
}

function updateUserUI() {
  if (!currentUser) return;

  const displayName = currentUser.name || currentUser.username;
  const initial     = (displayName[0] || 'U').toUpperCase();

  // Sidebar
  setText('sidebar-username', displayName);
  setText('sidebar-avatar-initial', initial);
  setAvatar('sidebar-avatar-img', 'sidebar-avatar-initial', currentUser.photo);

  // Topbar
  setText('topbar-avatar-initial', initial);
  setAvatar('topbar-avatar-img', 'topbar-avatar-initial', currentUser.photo);

  // Settings profile
  setText('settings-avatar-initial', initial);
  setAvatar('settings-avatar-img', 'settings-avatar-initial', currentUser.photo);

  const profileName = document.getElementById('profile-name');
  const profileUser = document.getElementById('profile-username');
  const profileEmail= document.getElementById('profile-email');
  const profileBio  = document.getElementById('profile-bio');
  if (profileName)  profileName.value  = currentUser.name || '';
  if (profileUser)  profileUser.value  = currentUser.username || '';
  if (profileEmail) profileEmail.value = currentUser.email || '';
  if (profileBio)   profileBio.value   = currentUser.bio || '';
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function setAvatar(imgId, initId, photoData) {
  const img  = document.getElementById(imgId);
  const init = document.getElementById(initId);
  if (!img || !init) return;
  if (photoData) {
    img.src = photoData;
    img.style.display = 'block';
    init.style.display = 'none';
  } else {
    img.style.display = 'none';
    init.style.display = 'block';
  }
}

// ═══════════════════ SECTION NAVIGATION ═══════════════════

function openSection(name) {
  // Close mobile sidebar if open
  if (mobileSidebarOpen) toggleSidebar();

  currentSection = name;

  // Hide all sections
  document.querySelectorAll('.content-section').forEach(s => s.classList.add('hidden'));

  // Show target
  const target = document.getElementById(`section-${name}`);
  if (target) target.classList.remove('hidden');

  // Update nav active state
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const navEl = document.getElementById(`nav-${name}`);
  if (navEl) navEl.classList.add('active');

  // Render content for the section
  switch (name) {
    case 'dashboard': renderDashboard(); break;
    case 'all-tasks': renderAllTasks(); break;
    case 'today':     renderTodayTasks(); break;
    case 'priority':  renderPriorityTasks(); break;
    case 'completed': renderCompletedTasks(); break;
    case 'calendar':  renderCalendar(); break;
    case 'settings':  renderSettings(); break;
  }
}

// ═══════════════════ RENDER ALL ═══════════════════

function renderAll() {
  updateBadges();
  updateStats();
  switch (currentSection) {
    case 'dashboard': renderDashboard(); break;
    case 'all-tasks': renderAllTasks(); break;
    case 'today':     renderTodayTasks(); break;
    case 'priority':  renderPriorityTasks(); break;
    case 'completed': renderCompletedTasks(); break;
    case 'calendar':  renderCalendar(); break;
  }
}

function updateBadges() {
  const today = todayStr();
  const active    = tasks.filter(t => !t.completed);
  const todayT    = tasks.filter(t => !t.completed && t.due === today);
  const priorityT = tasks.filter(t => !t.completed && t.priority === 'high');
  const completedT= tasks.filter(t => t.completed);

  setText('badge-all',       active.length);
  setText('badge-today',     todayT.length);
  setText('badge-priority',  priorityT.length);
  setText('badge-completed', completedT.length);
}

function updateStats() {
  const total    = tasks.length;
  const todayT   = tasks.filter(t => t.due === todayStr() && !t.completed).length;
  const priorityT= tasks.filter(t => t.priority === 'high' && !t.completed).length;
  const completedT= tasks.filter(t => t.completed).length;
  const pct      = total > 0 ? Math.round((completedT / total) * 100) : 0;

  setText('stat-total',     total);
  setText('stat-today',     todayT);
  setText('stat-priority',  priorityT);
  setText('stat-completed', completedT);
  setText('progress-percent', `${pct}%`);
  setText('progress-sub', `${completedT} of ${total} tasks completed`);

  const bar = document.getElementById('progress-bar-fill');
  if (bar) bar.style.width = `${pct}%`;
}

// ═══════════════════ DASHBOARD ═══════════════════

function renderDashboard() {
  updateStats();
  const list = document.getElementById('dashboard-task-list');
  const empty= document.getElementById('dashboard-empty');
  if (!list) return;

  const recent = [...tasks].sort((a,b) => b.createdAt - a.createdAt).slice(0, 5);

  list.innerHTML = '';
  if (recent.length === 0) {
    list.appendChild(empty || createEmptyState('📝','No tasks yet!','Start by adding your first task.'));
    return;
  }
  if (empty) empty.remove();
  recent.forEach(t => list.appendChild(createTaskCard(t)));
}

// ═══════════════════ ALL TASKS ═══════════════════

function renderAllTasks() {
  const search   = (document.getElementById('search-tasks')?.value || '').toLowerCase();
  const category = document.getElementById('filter-category')?.value || '';
  const priority = document.getElementById('filter-priority')?.value || '';
  const sort     = document.getElementById('filter-sort')?.value || 'newest';

  let filtered = tasks.filter(t => {
    const matchSearch   = !search   || t.title.toLowerCase().includes(search) || (t.desc||'').toLowerCase().includes(search);
    const matchCategory = !category || t.category === category;
    const matchPriority = !priority || t.priority === priority;
    return matchSearch && matchCategory && matchPriority;
  });

  // Sort
  filtered.sort((a, b) => {
    if (sort === 'newest')   return b.createdAt - a.createdAt;
    if (sort === 'oldest')   return a.createdAt - b.createdAt;
    if (sort === 'due')      return (a.due || 'z').localeCompare(b.due || 'z');
    if (sort === 'priority') return (b.priority === 'high') - (a.priority === 'high');
    return 0;
  });

  renderTaskList('all-task-list', 'all-tasks-empty', filtered);
}

function filterTasks() {
  renderAllTasks();
}

// ═══════════════════ TODAY TASKS ═══════════════════

function renderTodayTasks() {
  const today = todayStr();
  const todayTasks = tasks.filter(t => t.due === today && !t.completed);
  renderTaskList('today-task-list', 'today-empty', todayTasks);
}

// ═══════════════════ PRIORITY TASKS ═══════════════════

function renderPriorityTasks() {
  const priorityTasks = tasks.filter(t => t.priority === 'high' && !t.completed);
  renderTaskList('priority-task-list', 'priority-empty', priorityTasks);
}

// ═══════════════════ COMPLETED TASKS ═══════════════════

function renderCompletedTasks() {
  const completedTasks = tasks.filter(t => t.completed);
  renderTaskList('completed-task-list', 'completed-empty', completedTasks);
}

function clearCompleted() {
  const count = tasks.filter(t => t.completed).length;
  if (count === 0) { showToast('No completed tasks to clear.'); return; }
  showConfirm('🗑️', 'Clear All Completed?', `This will permanently delete ${count} completed tasks.`, () => {
    tasks = tasks.filter(t => !t.completed);
    saveTasks();
    renderAll();
    showToast('✅ Completed tasks cleared!');
  });
}

// ═══════════════════ TASK LIST RENDERER ═══════════════════

function renderTaskList(listId, emptyId, taskArray) {
  const list = document.getElementById(listId);
  if (!list) return;
  list.innerHTML = '';

  if (taskArray.length === 0) {
    const emptyEl = document.getElementById(emptyId);
    if (emptyEl) list.appendChild(emptyEl.cloneNode(true));
    return;
  }

  taskArray.forEach(t => list.appendChild(createTaskCard(t)));
}

// ═══════════════════ TASK CARD CREATOR ═══════════════════

function createTaskCard(task) {
  const card = document.createElement('div');
  card.className = `task-card ${task.priority === 'high' ? 'priority-task' : ''} ${task.completed ? 'completed-task' : ''}`;
  card.dataset.id = task.id;

  const today   = todayStr();
  const isToday = task.due === today;
  const isOver  = task.due && task.due < today && !task.completed;
  const dueCls  = isOver ? 'task-due overdue' : (isToday ? 'task-due today' : 'task-due');
  const dueIcon = isOver ? '⚠️' : (isToday ? '📌' : '📅');

  const tagCls  = `task-tag tag-${task.category || 'other'}`;

  card.innerHTML = `
    <div class="task-checkbox-wrap">
      <div class="task-checkbox ${task.completed ? 'checked' : ''}"
           onclick="toggleComplete('${task.id}')"
           title="${task.completed ? 'Mark as incomplete' : 'Mark as complete'}">
        ${task.completed ? '✓' : ''}
      </div>
    </div>
    <div class="task-body">
      <div class="task-title-row">
        <span class="task-title ${task.completed ? 'done' : ''}">${escHtml(task.title)}</span>
        <span class="task-star ${task.priority === 'high' ? 'starred' : ''}"
              onclick="togglePriority('${task.id}')"
              title="${task.priority === 'high' ? 'Remove priority' : 'Mark as priority'}">
          ${task.priority === 'high' ? '⭐' : '☆'}
        </span>
      </div>
      ${task.desc ? `<div class="task-desc">${escHtml(task.desc)}</div>` : ''}
      <div class="task-meta">
        <span class="${tagCls}">${task.category || 'other'}</span>
        ${task.due ? `<span class="${dueCls}">${dueIcon} ${formatDate(task.due)}</span>` : ''}
      </div>
    </div>
    <div class="task-actions">
      <button class="task-action-btn" onclick="openEditTask('${task.id}')" title="Edit task">✏️</button>
      <button class="task-action-btn delete" onclick="deleteTask('${task.id}')" title="Delete task">🗑️</button>
    </div>
  `;

  return card;
}

function escHtml(str) {
  return (str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

// ═══════════════════ TASK CRUD ═══════════════════

function openAddTaskModal() {
  const modal = document.getElementById('task-modal-overlay');
  const title = document.getElementById('task-modal-title');
  const btn   = document.getElementById('task-save-btn');
  const editId= document.getElementById('task-edit-id');

  if (title) title.textContent = 'Add New Task';
  if (btn)   btn.textContent   = 'Add Task';
  if (editId) editId.value = '';

  // Clear form
  document.getElementById('task-title').value  = '';
  document.getElementById('task-desc').value   = '';
  document.getElementById('task-due').value    = todayStr();
  document.getElementById('task-category').value = 'personal';
  document.querySelector('input[name="task-priority"][value="normal"]').checked = true;

  modal.classList.remove('hidden');
  document.getElementById('task-title').focus();
}

function openEditTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  const modal = document.getElementById('task-modal-overlay');
  const title = document.getElementById('task-modal-title');
  const btn   = document.getElementById('task-save-btn');
  const editId= document.getElementById('task-edit-id');

  if (title) title.textContent = 'Edit Task';
  if (btn)   btn.textContent   = 'Save Changes';
  if (editId) editId.value = id;

  document.getElementById('task-title').value  = task.title;
  document.getElementById('task-desc').value   = task.desc || '';
  document.getElementById('task-due').value    = task.due || todayStr();
  document.getElementById('task-category').value = task.category || 'personal';
  const priorityInput = document.querySelector(`input[name="task-priority"][value="${task.priority || 'normal'}"]`);
  if (priorityInput) priorityInput.checked = true;

  modal.classList.remove('hidden');
  document.getElementById('task-title').focus();
}

function closeTaskModal(e) {
  if (e && e.target !== document.getElementById('task-modal-overlay')) return;
  document.getElementById('task-modal-overlay').classList.add('hidden');
}

function saveTask(e) {
  e.preventDefault();

  const title    = document.getElementById('task-title').value.trim();
  const desc     = document.getElementById('task-desc').value.trim();
  const due      = document.getElementById('task-due').value;
  const category = document.getElementById('task-category').value;
  const priority = document.querySelector('input[name="task-priority"]:checked')?.value || 'normal';
  const editId   = document.getElementById('task-edit-id').value;

  if (!title) { showToast('❌ Task title is required!'); return; }

  if (editId) {
    // Edit existing
    const idx = tasks.findIndex(t => t.id === editId);
    if (idx !== -1) {
      tasks[idx] = { ...tasks[idx], title, desc, due, category, priority };
      showToast('✏️ Task updated!');
    }
  } else {
    // New task
    const newTask = {
      id:        Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title,
      desc,
      due,
      category,
      priority,
      completed: false,
      createdAt: Date.now()
    };
    tasks.unshift(newTask);
    showToast('✅ Task added!');
  }

  saveTasks();
  document.getElementById('task-modal-overlay').classList.add('hidden');
  renderAll();
}

function toggleComplete(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  if (task.completed) showToast('🎉 Task completed!');
  renderAll();
}

function togglePriority(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.priority = task.priority === 'high' ? 'normal' : 'high';
  saveTasks();
  showToast(task.priority === 'high' ? '⭐ Marked as priority!' : '☆ Priority removed.');
  renderAll();
}

function deleteTask(id) {
  const task = tasks.find(t => t.id === id);
  const name = task ? `"${task.title}"` : 'this task';
  showConfirm('🗑️', 'Delete Task?', `Are you sure you want to delete ${name}?`, () => {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderAll();
    showToast('🗑️ Task deleted.');
  });
}

// ═══════════════════ CALENDAR ═══════════════════

function renderCalendar() {
  const year  = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  setText('cal-month-year', `${months[month]} ${year}`);

  const grid = document.getElementById('calendar-grid');
  if (!grid) return;
  grid.innerHTML = '';

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayFull   = todayStr();

  // Get task dates
  const taskDates = {};
  tasks.forEach(t => {
    if (t.due) {
      taskDates[t.due] = (taskDates[t.due] || 0) + 1;
    }
  });

  // Empty cells before first day
  for (let i = 0; i < firstDay; i++) {
    const empty = document.createElement('div');
    empty.className = 'cal-day empty';
    grid.appendChild(empty);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const cell    = document.createElement('div');
    const isToday = dateStr === todayFull;
    const isSel   = dateStr === calSelectedDate;
    const hasTasks= dateStr in taskDates;

    cell.className = `cal-day ${isToday ? 'today' : ''} ${hasTasks ? 'has-tasks' : ''} ${isSel ? 'selected' : ''}`;
    cell.textContent = d;
    cell.title = hasTasks ? `${taskDates[dateStr]} task(s)` : '';
    cell.onclick = () => selectCalDate(dateStr);
    grid.appendChild(cell);
  }

  // Render tasks for selected date if any
  if (calSelectedDate) {
    renderCalendarTasks(calSelectedDate);
  }
}

function selectCalDate(dateStr) {
  calSelectedDate = dateStr;
  renderCalendar();
  renderCalendarTasks(dateStr);
  setText('cal-selected-date-label', `Tasks for ${formatDate(dateStr)}`);
}

function renderCalendarTasks(dateStr) {
  const dateTasks = tasks.filter(t => t.due === dateStr);
  const list  = document.getElementById('calendar-task-list');
  const empty = document.getElementById('calendar-empty');
  if (!list) return;
  list.innerHTML = '';
  if (dateTasks.length === 0) {
    if (empty) list.appendChild(empty.cloneNode(true));
  } else {
    dateTasks.forEach(t => list.appendChild(createTaskCard(t)));
  }
}

function calNav(dir) {
  calendarDate.setMonth(calendarDate.getMonth() + dir);
  calSelectedDate = null;
  setText('cal-selected-date-label', 'Select a date to view tasks');
  document.getElementById('calendar-task-list').innerHTML = '';
  renderCalendar();
}

// ═══════════════════ SETTINGS ═══════════════════

function renderSettings() {
  updateUserUI();
  const s = getSettings();
  // Highlight current theme
  const theme = document.documentElement.getAttribute('data-theme');
  document.querySelectorAll('.theme-card').forEach(card => {
    card.classList.toggle('active', card.dataset.theme === theme);
  });
}

function openSettingsTab(tab, btn) {
  document.querySelectorAll('.settings-panel').forEach(p => p.classList.add('hidden'));
  document.querySelectorAll('.settings-tab').forEach(b => b.classList.remove('active'));
  const panel = document.getElementById(`settings-${tab}`);
  if (panel) panel.classList.remove('hidden');
  if (btn)   btn.classList.add('active');
}

function setTheme(theme, card) {
  document.documentElement.setAttribute('data-theme', theme);
  saveSetting('theme', theme);
  document.querySelectorAll('.theme-card').forEach(c => c.classList.remove('active'));
  if (card) card.classList.add('active');
  showToast(`🎨 Theme changed to ${card.querySelector('.theme-name').textContent}!`);
}

function saveProfile() {
  const name  = document.getElementById('profile-name')?.value.trim();
  const email = document.getElementById('profile-email')?.value.trim();
  const bio   = document.getElementById('profile-bio')?.value.trim();

  if (!currentUser) return;
  currentUser.name  = name  || currentUser.name;
  currentUser.email = email || currentUser.email;
  currentUser.bio   = bio;

  // Update users store
  const users = getUsers();
  users[currentUser.username] = currentUser;
  saveUsers(users);
  localStorage.setItem('easydo_current_user', JSON.stringify(currentUser));

  updateUserUI();
  updateDateTime();

  const successEl = document.getElementById('profile-success');
  if (successEl) {
    successEl.classList.remove('hidden');
    setTimeout(() => successEl.classList.add('hidden'), 3000);
  }
  showToast('✅ Profile saved!');
}

function changePassword() {
  const curr    = document.getElementById('sec-current-pass')?.value;
  const newPass = document.getElementById('sec-new-pass')?.value;
  const confirm = document.getElementById('sec-confirm-pass')?.value;
  const errEl   = document.getElementById('pass-error');
  const sucEl   = document.getElementById('pass-success');

  errEl.classList.add('hidden');
  sucEl.classList.add('hidden');

  if (btoa(curr) !== currentUser.password) {
    errEl.textContent = '❌ Current password is incorrect.';
    errEl.classList.remove('hidden'); return;
  }
  if (newPass.length < 6) {
    errEl.textContent = '❌ New password must be at least 6 characters.';
    errEl.classList.remove('hidden'); return;
  }
  if (newPass !== confirm) {
    errEl.textContent = '❌ Passwords do not match.';
    errEl.classList.remove('hidden'); return;
  }

  currentUser.password = btoa(newPass);
  const users = getUsers();
  users[currentUser.username] = currentUser;
  saveUsers(users);
  localStorage.setItem('easydo_current_user', JSON.stringify(currentUser));

  document.getElementById('sec-current-pass').value = '';
  document.getElementById('sec-new-pass').value     = '';
  document.getElementById('sec-confirm-pass').value = '';

  sucEl.classList.remove('hidden');
  setTimeout(() => sucEl.classList.add('hidden'), 3000);
  showToast('🔐 Password updated!');
}

function handlePhotoUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) { showToast('❌ Please select an image file.'); return; }
  if (file.size > 2 * 1024 * 1024) { showToast('❌ Image size must be less than 2MB.'); return; }

  const reader = new FileReader();
  reader.onload = (e) => {
    currentUser.photo = e.target.result;
    const users = getUsers();
    users[currentUser.username] = currentUser;
    saveUsers(users);
    localStorage.setItem('easydo_current_user', JSON.stringify(currentUser));
    updateUserUI();
    showToast('📷 Profile photo updated!');
  };
  reader.readAsDataURL(file);
}

function removePhoto() {
  currentUser.photo = '';
  const users = getUsers();
  users[currentUser.username] = currentUser;
  saveUsers(users);
  localStorage.setItem('easydo_current_user', JSON.stringify(currentUser));
  updateUserUI();
  showToast('🗑️ Profile photo removed.');
}

function confirmDeleteAccount() {
  showConfirm('⚠️', 'Delete Account?',
    'This will permanently delete your account and ALL your tasks. This cannot be undone!',
    () => {
      // Remove user and tasks
      const users = getUsers();
      delete users[currentUser.username];
      saveUsers(users);
      localStorage.removeItem(storageKey('tasks'));
      localStorage.removeItem(storageKey('settings'));
      localStorage.removeItem('easydo_current_user');
      currentUser = null;
      tasks = [];
      document.getElementById('app').classList.add('hidden');
      document.getElementById('login-page').classList.remove('hidden');
      showToast('Account deleted permanently.');
    }
  );
}

// ═══════════════════ SIDEBAR TOGGLE ═══════════════════

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const isMobile = window.innerWidth <= 800;

  if (isMobile) {
    mobileSidebarOpen = !mobileSidebarOpen;
    sidebar.classList.toggle('mobile-open', mobileSidebarOpen);
    sidebar.classList.remove('collapsed');
  } else {
    sidebarCollapsed = !sidebarCollapsed;
    sidebar.classList.toggle('collapsed', sidebarCollapsed);
    const toggle = document.getElementById('sidebar-toggle');
    if (toggle) toggle.textContent = sidebarCollapsed ? '›' : '‹';
  }
}

// Close mobile sidebar when clicking outside
document.addEventListener('click', (e) => {
  if (window.innerWidth > 800) return;
  const sidebar = document.getElementById('sidebar');
  const hamburger = document.querySelector('.hamburger');
  if (!sidebar || !hamburger) return;
  if (!sidebar.contains(e.target) && !hamburger.contains(e.target) && mobileSidebarOpen) {
    toggleSidebar();
  }
});

// ═══════════════════ TOAST ═══════════════════

let toastTimeout = null;
function showToast(msg) {
  const toast  = document.getElementById('toast');
  const msgEl  = document.getElementById('toast-msg');
  if (!toast || !msgEl) return;
  msgEl.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.add('hidden'), 3000);
}

// ═══════════════════ CONFIRM DIALOG ═══════════════════

function showConfirm(icon, title, msg, callback) {
  setText('confirm-icon',  icon);
  setText('confirm-title', title);
  setText('confirm-msg',   msg);
  confirmCallback = callback;
  document.getElementById('confirm-overlay').classList.remove('hidden');
}

function closeConfirm() {
  document.getElementById('confirm-overlay').classList.add('hidden');
  confirmCallback = null;
}

function executeConfirm() {
  closeConfirm();
  if (confirmCallback) confirmCallback();
}

// Close confirm on overlay click
document.getElementById('confirm-overlay')?.addEventListener('click', (e) => {
  if (e.target === document.getElementById('confirm-overlay')) closeConfirm();
});

// ═══════════════════ KEYBOARD SHORTCUTS ═══════════════════

document.addEventListener('keydown', (e) => {
  // Escape closes modals
  if (e.key === 'Escape') {
    document.getElementById('task-modal-overlay')?.classList.add('hidden');
    closeConfirm();
  }
  // Ctrl+N = new task (when app is open)
  if (e.ctrlKey && e.key === 'n' && currentUser) {
    e.preventDefault();
    openAddTaskModal();
  }
});

// ═══════════════════ SAMPLE TASKS (first-time users) ═══════════════════

function addSampleTasks() {
  const today  = todayStr();
  const tmrw   = new Date(); tmrw.setDate(tmrw.getDate() + 1);
  const tmrwStr= tmrw.toISOString().split('T')[0];

  const samples = [
    { title: 'Welcome to EasyDo! 🎉', desc: 'Click the star ⭐ to prioritize, checkbox ✓ to complete, pencil ✏️ to edit.', due: today, category: 'personal', priority: 'high' },
    { title: 'Set up your profile', desc: 'Go to Settings → Profile to add your photo and update your details.', due: today, category: 'personal', priority: 'normal' },
    { title: 'Explore all 6 themes', desc: 'Settings → Appearance to switch between Dark Midnight, Ocean Blue, Rose Gold, and more!', due: tmrwStr, category: 'other', priority: 'normal' },
    { title: 'Review team project proposal', desc: 'Prepare slides and gather feedback from stakeholders before the deadline.', due: tmrwStr, category: 'work', priority: 'high' },
    { title: 'Morning workout routine', desc: '30 minutes cardio + stretching to start the day energized.', due: today, category: 'health', priority: 'normal' },
  ];

  samples.forEach((s, i) => {
    tasks.push({
      id: `sample-${i}-${Date.now()}`,
      ...s,
      completed: false,
      createdAt: Date.now() - (samples.length - i) * 1000
    });
  });

  saveTasks();
}

// Override enterApp to seed tasks on first login
const _originalEnterApp = enterApp;

// Re-define enterApp to include first-login seeding
function enterApp() {
  document.getElementById('login-page').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');

  loadTasks();

  // Seed sample tasks for new users
  if (tasks.length === 0) {
    addSampleTasks();
  }

  applyUserSettings();
  updateUserUI();
  updateDateTime();
  openSection('dashboard');
  renderAll();
}
