// App UI mockups for marketing material. All names, properties and amounts are synthetic.
// Colours follow src/theme/theme.ts (primary #1F4E79, secondary #2E7D6B).

const icon = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  building: '<path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M3 21h18M8 8h3M8 12h3M8 16h3"/>',
  cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9v.01M18 15v.01"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  doc: '<path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6"/>',
  alert: '<path d="M12 4l9 16H3zM12 10v4M12 17v.01"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
};
export const svg = (name, size = 16, extra = '') =>
  `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${extra}>${icon[name]}</svg>`;

const statusBar = `<div class="sb"><span>9:41</span><span class="sb-r"><i class="sig"></i><i class="wifi"></i><i class="bat"></i></span></div>`;

const nav = (active) => {
  const items = [['home', 'Home'], ['building', 'Properties'], ['cash', 'Rent'], ['wrench', 'Repairs'], ['more', 'More']];
  return `<div class="nav">${items
    .map(([i, l]) => `<div class="nav-i ${l === active ? 'on' : ''}"><span class="nav-pill">${svg(i, 17)}</span><span>${l}</span></div>`)
    .join('')}</div>`;
};

const phone = (body, cls = '') => `<div class="phone ${cls}"><div class="screen">${statusBar}${body}</div></div>`;

// Simple illustrated "photos" for the repair screens.
export const photoBefore = `<svg viewBox="0 0 160 110" class="photo" preserveAspectRatio="xMidYMid slice"><rect width="160" height="110" fill="#d9d4c7"/><rect y="78" width="160" height="32" fill="#bfb6a3"/>
<rect x="0" y="38" width="160" height="14" fill="#8a8f96"/><rect x="62" y="34" width="22" height="22" rx="3" fill="#6f747b"/>
<path d="M73 56 q-3 8 0 12 q3-4 0-12" fill="#4a90c8"/><path d="M80 62 q-2 6 0 9 q2-3 0-9" fill="#4a90c8"/><path d="M68 66 q-2 5 0 8 q2-3 0-8" fill="#4a90c8"/>
<ellipse cx="74" cy="92" rx="34" ry="7" fill="#5b8fbf" opacity=".55"/><path d="M60 30 l6 8 M90 30 l-5 7" stroke="#6b4e2e" stroke-width="2"/></svg>`;
export const photoAfter = `<svg viewBox="0 0 160 110" class="photo" preserveAspectRatio="xMidYMid slice"><rect width="160" height="110" fill="#e4e0d5"/><rect y="78" width="160" height="32" fill="#c9c1ae"/>
<rect x="0" y="38" width="160" height="14" fill="#9aa1a8"/><rect x="60" y="33" width="26" height="24" rx="4" fill="#2E7D6B"/><rect x="64" y="37" width="18" height="16" rx="2" fill="#3d9a85"/>
<circle cx="132" cy="24" r="11" fill="#2E7D32"/><path d="M127 24 l4 4 7-8" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>`;

export const ownerDashboard = () =>
  phone(`
  <div class="appbar"><div><div class="muted xs">Good morning</div><div class="h">Khan Family Properties</div></div><div class="appbar-r">${svg('bell', 18)}<span class="dot"></span><span class="avatar">KF</span></div></div>
  <div class="scroll">
    <div class="card hero">
      <div class="row between"><span class="lbl">December rent</span><span class="chip c-on">85% collected</span></div>
      <div class="big">PKR 410,000 <span class="of">/ 485,000</span></div>
      <div class="bar"><span style="width:85%"></span></div>
      <div class="row between xs on-dim"><span>Received</span><span>PKR 75,000 outstanding</span></div>
      <div class="sep"></div>
      <div class="row between"><span class="xs on-dim">London flat · GBP</span><span class="sm b">GBP 1,200 / 1,200</span></div>
    </div>
    <div class="grid4">
      <div class="stat"><span class="n">4</span><span class="xs muted">Properties</span></div>
      <div class="stat"><span class="n">8<small>/9</small></span><span class="xs muted">Units let</span></div>
      <div class="stat"><span class="n warn-t">3</span><span class="xs muted">Complaints</span></div>
      <div class="stat"><span class="n err-t">1</span><span class="xs muted">Overdue</span></div>
    </div>
    <div class="sec">Needs your attention</div>
    <div class="card item">
      <span class="ib amber">${svg('wrench', 16)}</span>
      <div class="grow"><div class="sm b">Approve repair estimate</div><div class="xs muted">Water pipe leak · Flat 2B · PKR 18,500</div></div>
      <span class="btn-s">Review</span>
    </div>
    <div class="card item">
      <span class="ib red">${svg('cash', 16)}</span>
      <div class="grow"><div class="sm b">Rent overdue · 6 days</div><div class="xs muted">Unit 4, Garden View · PKR 40,000</div></div>
    </div>
    <div class="card item">
      <span class="ib blue">${svg('doc', 16)}</span>
      <div class="grow"><div class="sm b">Lease ends in 30 days</div><div class="xs muted">House 12, Model Town</div></div>
    </div>
    <div class="sec">This month</div>
    <div class="card row between"><div><div class="xs muted">Income</div><div class="sm b ok-t">PKR 410,000</div></div><div><div class="xs muted">Expenses</div><div class="sm b">PKR 62,300</div></div><div><div class="xs muted">Net</div><div class="sm b">PKR 347,700</div></div></div>
  </div>
  ${nav('Home')}`);

export const rentTracker = () => {
  const rows = [
    ['AR', 'Tenant A. Raza', 'House 12 · Model Town', 'PKR 120,000', 'Paid', 'ok'],
    ['SM', 'Tenant S. Malik', 'Flat 2B · Gulberg', 'PKR 55,000', 'Paid', 'ok'],
    ['HN', 'Tenant H. Noor', 'Flat 3A · Gulberg', 'PKR 55,000', 'Pending', 'warn'],
    ['FI', 'Tenant F. Iqbal', 'Unit 4 · Garden View', 'PKR 40,000', 'Overdue', 'err'],
    ['ZK', 'Tenant Z. Khan', 'Unit 5 · Garden View', 'PKR 40,000', 'Paid', 'ok'],
    ['JD', 'Tenant J. Doe', 'Flat 7 · London', 'GBP 1,200', 'Paid', 'ok'],
  ];
  return phone(`
  <div class="appbar"><div><div class="muted xs">Rent</div><div class="h">December 2026</div></div><div class="appbar-r"><span class="avatar">KF</span></div></div>
  <div class="seg"><span class="on">All</span><span>Paid</span><span>Pending</span><span>Overdue</span></div>
  <div class="scroll">
    <div class="row gap6" style="margin-bottom:8px">
      <div class="card mini grow"><div class="xs muted">Collected</div><div class="sm b ok-t">PKR 410,000</div></div>
      <div class="card mini grow"><div class="xs muted">Outstanding</div><div class="sm b err-t">PKR 75,000</div></div>
    </div>
    ${rows
      .map(
        ([a, n, u, amt, st, c]) => `<div class="card item">
      <span class="avatar sm-a">${a}</span>
      <div class="grow"><div class="sm b">${n}</div><div class="xs muted">${u}</div></div>
      <div class="right"><div class="sm b">${amt}</div><span class="chip c-${c}">${st}</span></div></div>`,
      )
      .join('')}
  </div>
  <div class="fab">${svg('plus', 16)} Record payment</div>
  ${nav('Rent')}`);
};

export const repairApproval = () =>
  phone(`
  <div class="appbar plain"><span class="row gap6">${svg('back', 18)}<span class="h">Repair request</span></span></div>
  <div class="scroll">
    <div class="row gap6"><span class="chip c-err">Urgent</span><span class="chip c-neutral">Plumbing</span><span class="chip c-warn">Awaiting approval</span></div>
    <div class="t2">Leaking water pipe in kitchen</div>
    <div class="xs muted">Flat 2B · Gulberg Residency · reported by caretaker</div>
    <div class="ph-wrap">${photoBefore}<span class="ph-tag">Before · 3 photos</span></div>
    <div class="card est">
      <div class="row between"><span class="xs muted">Caretaker estimate</span><span class="xs muted">Your approval limit: PKR 10,000</span></div>
      <div class="big dark">PKR 18,500</div>
      <div class="xs">Replace corroded joint and valve. Parts PKR 7,000 · labour PKR 11,500</div>
    </div>
    <div class="sec">Timeline</div>
    <div class="tl">
      <div class="tl-i done"><b>Reported</b><span>Today 09:12 · photos attached</span></div>
      <div class="tl-i done"><b>Estimate submitted</b><span>Today 11:40 · PKR 18,500</span></div>
      <div class="tl-i cur"><b>Waiting for your approval</b><span>You were notified</span></div>
      <div class="tl-i"><b>Repair &amp; completion photos</b><span>&nbsp;</span></div>
    </div>
  </div>
  <div class="actions"><span class="btn-o">Reject</span><span class="btn-p">${svg('check', 15)} Approve</span></div>`);

export const repairCompleted = () =>
  phone(`
  <div class="appbar plain"><span class="row gap6">${svg('back', 18)}<span class="h">Repair completed</span></span></div>
  <div class="scroll">
    <div class="row gap6"><span class="chip c-ok">Completed</span><span class="chip c-neutral">Plumbing</span></div>
    <div class="t2">Leaking water pipe in kitchen</div>
    <div class="xs muted">Flat 2B · Gulberg Residency</div>
    <div class="ba">
      <div><div class="ph-wrap s">${photoBefore}<span class="ph-tag">Before</span></div></div>
      <div><div class="ph-wrap s">${photoAfter}<span class="ph-tag ok">After</span></div></div>
    </div>
    <div class="card">
      <div class="row between"><span class="xs muted">Approved estimate</span><span class="sm">PKR 18,500</span></div>
      <div class="row between" style="margin-top:4px"><span class="xs muted">Final cost</span><span class="sm b">PKR 17,800</span></div>
      <div class="sep"></div>
      <div class="row gap6 xs">${svg('doc', 14)} <span class="grow">Invoice_Flat2B_plumbing.pdf</span><span class="link">View</span></div>
    </div>
    <div class="sec">Activity</div>
    <div class="log"><span class="b">Caretaker</span> marked complete · today 17:05</div>
    <div class="log"><span class="b">Caretaker</span> uploaded 2 photos and an invoice</div>
    <div class="log"><span class="b">You</span> approved PKR 18,500 · today 12:02</div>
    <div class="log"><span class="b">Expense</span> recorded under Maintenance automatically</div>
  </div>
  ${nav('Repairs')}`);

export const tenantHome = () =>
  phone(`
  <div class="appbar"><div><div class="muted xs">Welcome back</div><div class="h">Flat 2B · Gulberg</div></div><div class="appbar-r"><span class="avatar">SM</span></div></div>
  <div class="scroll">
    <div class="card hero teal">
      <span class="lbl">Next rent</span>
      <div class="big">PKR 55,000</div>
      <div class="xs on-dim">Due 1 January 2027 · paid on time 11 of 11 months</div>
    </div>
    <div class="cta-big">${svg('camera', 18)} Report an issue</div>
    <div class="sec">My requests</div>
    <div class="card item"><span class="ib green">${svg('check', 16)}</span><div class="grow"><div class="sm b">Kitchen pipe leak</div><div class="xs muted">Fixed today · before/after photos</div></div><span class="chip c-ok">Done</span></div>
    <div class="card item"><span class="ib amber">${svg('clock', 16)}</span><div class="grow"><div class="sm b">Bedroom light flickering</div><div class="xs muted">Electrical · assigned to caretaker</div></div><span class="chip c-warn">In progress</span></div>
    <div class="sec">Payment history</div>
    <div class="card"><div class="row between sm"><span>December 2026</span><span class="b">PKR 55,000</span></div><div class="row between xs muted" style="margin-top:2px"><span>Bank transfer · receipt</span><span class="ok-t">Paid</span></div>
    <div class="sep"></div><div class="row between sm"><span>November 2026</span><span class="b">PKR 55,000</span></div><div class="row between xs muted" style="margin-top:2px"><span>Cash · receipt</span><span class="ok-t">Paid</span></div></div>
  </div>
  <div class="nav">${[['home', 'Home'], ['cash', 'Rent'], ['wrench', 'Requests'], ['doc', 'Lease']]
    .map(([i, l], k) => `<div class="nav-i ${k === 0 ? 'on' : ''}"><span class="nav-pill">${svg(i, 17)}</span><span>${l}</span></div>`)
    .join('')}</div>`);

export const caretakerTasks = () =>
  phone(`
  <div class="appbar"><div><div class="muted xs">Caretaker · 2 assigned properties</div><div class="h">Today</div></div><div class="appbar-r"><span class="avatar">CT</span></div></div>
  <div class="scroll">
    <div class="grid2">
      <div class="stat"><span class="n">2</span><span class="xs muted">Rent to collect</span></div>
      <div class="stat"><span class="n warn-t">3</span><span class="xs muted">Open repairs</span></div>
    </div>
    <div class="sec">Tasks</div>
    <div class="card item"><span class="ib green">${svg('check', 16)}</span><div class="grow"><div class="sm b">Repair approved by owner</div><div class="xs muted">Flat 2B · start work, upload after photos</div></div></div>
    <div class="card item"><span class="ib blue">${svg('cash', 16)}</span><div class="grow"><div class="sm b">Record rent · Flat 3A</div><div class="xs muted">PKR 55,000 · due today</div></div><span class="btn-s">Record</span></div>
    <div class="card item"><span class="ib amber">${svg('wrench', 16)}</span><div class="grow"><div class="sm b">New complaint · light flickering</div><div class="xs muted">Flat 3A · submit estimate</div></div></div>
    <div class="card item"><span class="ib red">${svg('alert', 16)}</span><div class="grow"><div class="sm b">Rent overdue · Unit 4</div><div class="xs muted">6 days · follow up with tenant</div></div></div>
    <div class="sec">Quick actions</div>
    <div class="row gap6"><span class="qa">${svg('camera', 16)}Report issue</span><span class="qa">${svg('doc', 16)}Add receipt</span><span class="qa">${svg('cash', 16)}Payment</span></div>
  </div>
  ${nav('Home')}`);
