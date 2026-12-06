/* =========================================================
   FleetPro – Fleet Management System (frontend only)
   Data lives in JavaScript arrays; localStorage persists it.
   ========================================================= */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const STORE = 'fleetpro_data', USERS = 'fleetpro_users', SESSION = 'fleetpro_session';

/* ---------- Data (arrays of objects) ---------- */
const seed = {
  vehicles: [
    { id: 1, make: 'Toyota', model: 'Hilux', year: 2022, plate_number: 'TN01AB1234', vin: 'JTFDE626X00001', status: 'Active', driver_id: 1, last_maintenance: '2026-10-15', fuel_consumption: 9.5 },
    { id: 2, make: 'Tata', model: 'Ace', year: 2021, plate_number: 'TN02CD5678', vin: 'MAT445226L00002', status: 'Maintenance', driver_id: null, last_maintenance: '2026-11-20', fuel_consumption: 7.2 },
    { id: 3, make: 'Ashok Leyland', model: 'Dost', year: 2023, plate_number: 'TN03EF9012', vin: 'MB1AAD3A9P00003', status: 'Reserved', driver_id: 2, last_maintenance: '2026-09-05', fuel_consumption: 8.1 },
    { id: 4, make: 'Mahindra', model: 'Bolero', year: 2019, plate_number: 'TN04GH3456', vin: 'MA1TA2SXXK00004', status: 'Out of Service', driver_id: null, last_maintenance: '2026-06-30', fuel_consumption: 10.4 }
  ],
  drivers: [
    { id: 1, name: 'Arun Kumar', license_number: 'TN0120210001', contact: '9876543210', assigned_vehicle_id: 1, status: 'Active' },
    { id: 2, name: 'Priya Nair', license_number: 'TN0220200045', contact: '9123456780', assigned_vehicle_id: 3, status: 'Active' },
    { id: 3, name: 'Rahul Singh', license_number: 'TN0320190099', contact: '9012345678', assigned_vehicle_id: null, status: 'On-Leave' }
  ],
  maintenance: [
    { id: 1, vehicle_id: 1, date: '2026-10-15', type: 'Oil Change', cost: 3500, description: 'Engine oil and filter', status: 'Completed' },
    { id: 2, vehicle_id: 2, date: '2026-11-20', type: 'Brake Repair', cost: 8200, description: 'Brake pads replaced', status: 'In-Progress' },
    { id: 3, vehicle_id: 3, date: '2026-12-20', type: 'General Service', cost: 5000, description: 'Scheduled service', status: 'Scheduled' }
  ],
  fuel: [
    { id: 1, vehicle_id: 1, date: '2026-10-05', fuel_type: 'Diesel', quantity: 45, cost: 4200, mileage: 12500 },
    { id: 2, vehicle_id: 1, date: '2026-11-08', fuel_type: 'Diesel', quantity: 40, cost: 3800, mileage: 13100 },
    { id: 3, vehicle_id: 3, date: '2026-11-12', fuel_type: 'Petrol', quantity: 30, cost: 3100, mileage: 8200 },
    { id: 4, vehicle_id: 2, date: '2026-12-01', fuel_type: 'Diesel', quantity: 25, cost: 2300, mileage: 20400 }
  ]
};
let db = JSON.parse(localStorage.getItem(STORE) || 'null') || structuredClone(seed);
const save = () => localStorage.setItem(STORE, JSON.stringify(db));

// User data (simulated login)
let users = JSON.parse(localStorage.getItem(USERS) || 'null') || [{ name: 'Admin', email: 'admin@fleetpro.com', password: 'admin123' }];
const saveUsers = () => localStorage.setItem(USERS, JSON.stringify(users));

/* ---------- Entity configuration ----------
   field: [name, label, type, options]  types: text, number, date, select, vehicle, driver */
const VSTAT = ['Active', 'Maintenance', 'Out of Service', 'Reserved'];
const E = {
  vehicles: { title: 'Vehicle', fields: [
    ['make', 'Make'], ['model', 'Model'], ['year', 'Year', 'number'], ['plate_number', 'Plate Number'], ['vin', 'VIN'],
    ['status', 'Status', 'select', VSTAT], ['driver_id', 'Driver', 'driver'],
    ['last_maintenance', 'Last Maintenance', 'date'], ['fuel_consumption', 'Fuel (L/100km)', 'number']] },
  drivers: { title: 'Driver', fields: [
    ['name', 'Name'], ['license_number', 'License Number'], ['contact', 'Contact'],
    ['status', 'Status', 'select', ['Active', 'On-Leave', 'Inactive']]],
    readonlyCols: [['assigned_vehicle_id', 'Assigned Vehicle', 'vehicle']] },
  maintenance: { title: 'Maintenance', fields: [
    ['vehicle_id', 'Vehicle', 'vehicle'], ['date', 'Date', 'date'], ['type', 'Type'], ['cost', 'Cost (₹)', 'number'],
    ['description', 'Description'], ['status', 'Status', 'select', ['Scheduled', 'In-Progress', 'Completed']]] },
  fuel: { title: 'Fuel Record', fields: [
    ['vehicle_id', 'Vehicle', 'vehicle'], ['date', 'Date', 'date'], ['fuel_type', 'Fuel Type', 'select', ['Petrol', 'Diesel', 'CNG', 'Electric']],
    ['quantity', 'Quantity (L)', 'number'], ['cost', 'Cost (₹)', 'number'], ['mileage', 'Mileage (km)', 'number']] }
};

/* ---------- Helpers ---------- */
const nextId = arr => arr.reduce((m, x) => Math.max(m, x.id), 0) + 1;
const vName = id => { const v = db.vehicles.find(v => v.id == id); return v ? `${v.make} ${v.model} (${v.plate_number})` : '—'; };
const dName = id => { const d = db.drivers.find(d => d.id == id); return d ? d.name : '—'; };
const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const badge = s => `<span class="badge ${String(s).replace(/ /g, '-')}">${s}</span>`;
const sum = (arr, k) => arr.reduce((t, x) => t + Number(x[k] || 0), 0);

// Vehicle.driver_id is the source of truth; keep driver.assigned_vehicle_id in sync
function syncAssignments() {
  db.drivers.forEach(d => { const v = db.vehicles.find(v => v.driver_id == d.id); d.assigned_vehicle_id = v ? v.id : null; });
  save();
}
function cell(type, val, name) {
  if (name === 'status') return badge(val);
  if (type === 'vehicle' || name === 'assigned_vehicle_id') return vName(val);
  if (type === 'driver') return dName(val);
  return val ?? '—';
}

/* ---------- Auth ---------- */
let registering = false;
$('#toggleAuth').onclick = e => {
  e.preventDefault(); registering = !registering;
  $('#aName').hidden = !registering; $('#aName').required = registering;
  $('#authBtn').textContent = registering ? 'Register' : 'Login';
  e.target.textContent = registering ? 'Have an account? Login' : 'New here? Register';
  $('#authErr').textContent = '';
};
$('#authForm').onsubmit = e => {
  e.preventDefault();
  const email = $('#aEmail').value.trim().toLowerCase(), password = $('#aPass').value;
  if (registering) {
    if (users.some(u => u.email === email)) return $('#authErr').textContent = 'Email already registered.';
    users.push({ name: $('#aName').value.trim(), email, password }); saveUsers();
    sessionStorage.setItem(SESSION, email); startApp();
  } else {
    const u = users.find(u => u.email === email && u.password === password);
    if (!u) return $('#authErr').textContent = 'Invalid email or password.';
    sessionStorage.setItem(SESSION, email); startApp();
  }
};
$('#logoutBtn').onclick = () => { sessionStorage.removeItem(SESSION); location.reload(); };
$('#sideLogout').onclick = $('#logoutBtn').onclick;
/* ---------- Navigation ---------- */
let page = 'dashboard', charts = [];
$$('#sidebar nav a').forEach(a => a.onclick = e => { e.preventDefault(); go(a.dataset.page); $('#sidebar').classList.remove('open'); });
$('#menuBtn').onclick = () => $('#sidebar').classList.toggle('open');
function go(p) {
  page = p;
  $$('#sidebar nav a').forEach(a => a.classList.toggle('active', a.dataset.page === p));
  $('#pageTitle').textContent = p[0].toUpperCase() + p.slice(1);
  charts.forEach(c => c.destroy()); charts = [];
  ({ dashboard, assignment, reports }[p] || (() => crudPage(p)))();
}
function startApp() {
  const u = users.find(u => u.email === sessionStorage.getItem(SESSION));
  $('#auth').hidden = true; $('#app').hidden = false; $('#userName').textContent = '👤 ' + u.name;
  syncAssignments(); go('dashboard');
}

/* ---------- Dark mode ---------- */
const applyTheme = t => { document.documentElement.dataset.theme = t; $('#themeBtn').textContent = t === 'dark' ? '☀️' : '🌙'; localStorage.setItem('fleetpro_theme', t); };
$('#themeBtn').onclick = () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
applyTheme(localStorage.getItem('fleetpro_theme') || 'light');

/* ---------- Generic CRUD page ---------- */
function crudPage(key) {
  const cfg = E[key], cols = [['id', 'ID'], ...cfg.fields.map(f => f.slice(0, 4)), ...(cfg.readonlyCols || [])];
  const statusOpts = (cfg.fields.find(f => f[0] === 'status') || [])[3];
  $('#content').innerHTML = `
    <div class="toolbar">
      <input id="q" placeholder="Search ${key}...">
      ${statusOpts ? `<select id="sf"><option value="">All statuses</option>${statusOpts.map(s => `<option>${s}</option>`).join('')}</select>` : ''}
      <button class="btn" id="addBtn">+ Add ${cfg.title}</button>
      <button class="btn ghost" id="csvBtn">⬇ CSV</button>
    </div>
    <div class="card table-wrap"><table><thead><tr>${cols.map(c => `<th>${c[1]}</th>`).join('')}<th>Actions</th></tr></thead><tbody id="rows"></tbody></table></div>`;

  const draw = () => {
    const q = $('#q').value.toLowerCase(), sf = $('#sf') ? $('#sf').value : '';
    const rows = db[key].filter(r => (!sf || r.status === sf) &&
      cols.some(c => String(cell(c[2], r[c[0]], c[0])).toLowerCase().includes(q)));
    $('#rows').innerHTML = rows.length ? rows.map(r => `<tr>${cols.map(c => `<td>${cell(c[2], r[c[0]], c[0])}</td>`).join('')}
      <td><button class="btn small" data-e="${r.id}">Edit</button> <button class="btn small danger" data-d="${r.id}">Delete</button></td></tr>`).join('')
      : `<tr><td colspan="${cols.length + 1}" class="empty">No records found</td></tr>`;
    $$('[data-e]').forEach(b => b.onclick = () => openForm(key, +b.dataset.e, draw));
    $$('[data-d]').forEach(b => b.onclick = () => {
      if (!confirm('Delete this record?')) return;
      const id = +b.dataset.d; db[key] = db[key].filter(r => r.id !== id);
      if (key === 'vehicles') { db.maintenance = db.maintenance.filter(m => m.vehicle_id !== id); db.fuel = db.fuel.filter(f => f.vehicle_id !== id); }
      if (key === 'drivers') db.vehicles.forEach(v => { if (v.driver_id === id) v.driver_id = null; });
      syncAssignments(); draw();
    });
  };
  $('#q').oninput = draw; if ($('#sf')) $('#sf').onchange = draw;
  $('#addBtn').onclick = () => openForm(key, null, draw);
  $('#csvBtn').onclick = () => exportCSV(key, db[key]);
  draw();
}

/* ---------- Modal form ---------- */
function openForm(key, id, done) {
  const cfg = E[key], rec = id ? db[key].find(r => r.id === id) : {};
  $('#modalTitle').textContent = (id ? 'Edit ' : 'Add ') + cfg.title;
  $('#modalFields').innerHTML = cfg.fields.map(([n, l, t = 'text', o]) => {
    const v = rec[n] ?? '';
    let input;
    if (t === 'select') input = `<select name="${n}">${o.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
    else if (t === 'vehicle') input = `<select name="${n}" required>${db.vehicles.map(x => `<option value="${x.id}" ${x.id == v ? 'selected' : ''}>${vName(x.id)}</option>`).join('')}</select>`;
    else if (t === 'driver') input = `<select name="${n}"><option value="">— Unassigned —</option>${db.drivers.map(x => `<option value="${x.id}" ${x.id == v ? 'selected' : ''}>${x.name}</option>`).join('')}</select>`;
    else input = `<input name="${n}" type="${t}" value="${v}" required ${t === 'number' ? 'step="any" min="0"' : ''}>`;
    return `<label>${l}</label>${input}`;
  }).join('');
  $('#modal').showModal();
  $('#cancelBtn').onclick = () => $('#modal').close();
  $('#modalForm').onsubmit = e => {
    if (!$('#modalForm').checkValidity()) return;
    const data = {};
    cfg.fields.forEach(([n, , t]) => {
      let v = $(`[name="${n}"]`).value;
      data[n] = t === 'number' || t === 'vehicle' || t === 'driver' ? (v === '' ? null : Number(v)) : v.trim();
    });
    if (id) Object.assign(rec, data); else db[key].push({ id: nextId(db[key]), ...data, ...(key === 'drivers' ? { assigned_vehicle_id: null } : {}) });
    // a driver can only drive one vehicle: clear them from any other vehicle
    if (key === 'vehicles' && data.driver_id) {
      const cur = id || nextId(db.vehicles) - 1;
      db.vehicles.forEach(v => { if (v.id !== cur && v.driver_id === data.driver_id) v.driver_id = null; });
    }
    syncAssignments(); done();
  };
}

/* ---------- Vehicle–Driver assignment ---------- */
function assignment() {
  const free = db.vehicles.filter(v => !v.driver_id && v.status !== 'Out of Service');
  const availD = db.drivers.filter(d => !d.assigned_vehicle_id && d.status === 'Active');
  $('#content').innerHTML = `
    <div class="card" style="margin-bottom:1rem"><h3 style="margin-bottom:.8rem">Assign a vehicle</h3>
      <div class="toolbar">
        <select id="av">${free.map(v => `<option value="${v.id}">${vName(v.id)}</option>`).join('') || '<option value="">No free vehicles</option>'}</select>
        <select id="ad">${availD.map(d => `<option value="${d.id}">${d.name}</option>`).join('') || '<option value="">No free drivers</option>'}</select>
        <button class="btn" id="assignBtn">Assign</button>
      </div></div>
    <div class="card table-wrap"><table><thead><tr><th>Vehicle</th><th>Status</th><th>Driver</th><th>Action</th></tr></thead><tbody>
      ${db.vehicles.map(v => `<tr><td>${vName(v.id)}</td><td>${badge(v.status)}</td><td>${dName(v.driver_id)}</td>
      <td>${v.driver_id ? `<button class="btn small danger" data-u="${v.id}">Unassign</button>` : '—'}</td></tr>`).join('')}
    </tbody></table></div>`;
  $('#assignBtn').onclick = () => {
    const v = db.vehicles.find(v => v.id == $('#av').value);
    if (!v || !$('#ad').value) return alert('Pick an available vehicle and driver.');
    v.driver_id = +$('#ad').value; syncAssignments(); assignment();
  };
  $$('[data-u]').forEach(b => b.onclick = () => { db.vehicles.find(v => v.id == b.dataset.u).driver_id = null; syncAssignments(); assignment(); });
}

/* ---------- Dashboard ---------- */
function dashboard() {
  const count = s => db.vehicles.filter(v => v.status === s).length;
  const stats = [['Total Vehicles', db.vehicles.length], ['Active', count('Active')], ['In Maintenance', count('Maintenance')],
    ['Total Drivers', db.drivers.length], ['Fuel Used (L)', sum(db.fuel, 'quantity')], ['Fuel Spend', money(sum(db.fuel, 'cost'))]];
  $('#content').innerHTML = `
    <div class="grid">${stats.map(([l, n]) => `<div class="card stat"><div class="num">${n}</div><div class="lbl">${l}</div></div>`).join('')}</div>
    <div class="grid two">
      <div class="card"><h3>Vehicle Status</h3><canvas id="c1"></canvas></div>
      <div class="card"><h3>Fuel Consumption by Month (L)</h3><canvas id="c2"></canvas></div>
    </div>
    <div class="card table-wrap"><h3 style="margin-bottom:.6rem">Upcoming / Open Maintenance</h3><table><thead><tr><th>Vehicle</th><th>Type</th><th>Date</th><th>Status</th></tr></thead><tbody>
      ${db.maintenance.filter(m => m.status !== 'Completed').map(m => `<tr><td>${vName(m.vehicle_id)}</td><td>${m.type}</td><td>${m.date}</td><td>${badge(m.status)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">Nothing pending</td></tr>'}
    </tbody></table></div>`;
  if (typeof Chart === 'undefined') return;
  charts.push(new Chart($('#c1'), { type: 'doughnut', data: { labels: VSTAT, datasets: [{ data: VSTAT.map(count), backgroundColor: ['#16a34a', '#d97706', '#dc2626', '#7c3aed'] }] } }));
  const byMonth = {}; db.fuel.forEach(f => { const m = f.date.slice(0, 7); byMonth[m] = (byMonth[m] || 0) + f.quantity; });
  const months = Object.keys(byMonth).sort();
  charts.push(new Chart($('#c2'), { type: 'bar', data: { labels: months, datasets: [{ label: 'Litres', data: months.map(m => byMonth[m]), backgroundColor: '#2563EB' }] }, options: { plugins: { legend: { display: false } } } }));
}

/* ---------- Reports ---------- */
function reports() {
  const mCost = sum(db.maintenance, 'cost'), fCost = sum(db.fuel, 'cost');
  const perVehicle = db.vehicles.map(v => ({
    Vehicle: vName(v.id), Driver: dName(v.driver_id),
    'Fuel (L)': sum(db.fuel.filter(f => f.vehicle_id === v.id), 'quantity'),
    'Fuel Cost': sum(db.fuel.filter(f => f.vehicle_id === v.id), 'cost'),
    'Maintenance Cost': sum(db.maintenance.filter(m => m.vehicle_id === v.id), 'cost') }));
  const perDriver = db.drivers.map(d => {
    const vid = d.assigned_vehicle_id, f = db.fuel.filter(x => x.vehicle_id === vid);
    return { Driver: d.name, Status: d.status, Vehicle: vid ? vName(vid) : '—', 'Fuel Records': f.length, 'Fuel Used (L)': sum(f, 'quantity') };
  });
  const table = rows => `<table><thead><tr>${Object.keys(rows[0] || {}).map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>
    ${rows.map(r => `<tr>${Object.values(r).map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  $('#content').innerHTML = `
    <div class="grid">
      <div class="card stat"><div class="num">${money(fCost)}</div><div class="lbl">Total Fuel Cost</div></div>
      <div class="card stat"><div class="num">${money(mCost)}</div><div class="lbl">Total Maintenance Cost</div></div>
      <div class="card stat"><div class="num">${money(fCost + mCost)}</div><div class="lbl">Total Operating Cost</div></div>
    </div>
    <div class="toolbar"><button class="btn ghost" id="r1">⬇ Cost report CSV</button><button class="btn ghost" id="r2">⬇ Driver report CSV</button></div>
    <div class="card table-wrap" style="margin-bottom:1rem"><h3 style="margin-bottom:.6rem">Cost Analysis by Vehicle</h3>${table(perVehicle)}</div>
    <div class="card table-wrap"><h3 style="margin-bottom:.6rem">Driver Performance</h3>${table(perDriver)}</div>`;
  $('#r1').onclick = () => exportCSV('cost_report', perVehicle);
  $('#r2').onclick = () => exportCSV('driver_report', perDriver);
}

/* ---------- CSV export ---------- */
function exportCSV(name, rows) {
  if (!rows.length) return alert('Nothing to export.');
  const keys = Object.keys(rows[0]);
  const csv = [keys.join(','), ...rows.map(r => keys.map(k => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = `fleetpro_${name}.csv`; a.click();
}

/* ---------- Boot: restore session ---------- */
if (sessionStorage.getItem(SESSION) && users.some(u => u.email === sessionStorage.getItem(SESSION))) startApp();