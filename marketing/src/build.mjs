// Builds the PropKeep sales brochure (A4 PDF) and poster (A3 PDF + PNG) with headless Chrome.
// Usage: node marketing/src/build.mjs          (CHROME env var overrides the browser path)
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { svg, ownerDashboard, rentTracker, repairApproval, repairCompleted, tenantHome, caretakerTasks } from './screens.mjs';

// ── Edit your outreach contact details here ────────────────────────────────
const CONTACT = {
  name: 'Mohsin Khan Lodhi',
  email: 'mohsinlodhi4@gmail.com',
  phone: '+92 335 3102511',
  web: 'https://mohsinlodhi4.github.io/',
};
// ───────────────────────────────────────────────────────────────────────────

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, '..');
const build = join(out, 'build');
mkdirSync(build, { recursive: true });
const css = ['brand.css', 'phone.css'].map((f) => readFileSync(join(here, f), 'utf8')).join('\n');

const logoMark = (size, fg = '#fff') =>
  `<span class="logo-mark" style="width:${size}px;height:${size}px"><svg width="${size * 0.62}" height="${size * 0.62}" viewBox="0 0 24 24" fill="none" stroke="${fg}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9 14.5l2.2 2.2L15.5 12"/></svg></span>`;
const logo = (size, dark = false) =>
  `<span class="logo" style="font-size:${size * 0.62}px">${logoMark(size, dark ? '#1F4E79' : '#fff')}PropKeep</span>`;
const scaled = (html, z) => `<div style="zoom:${z}">${html}</div>`;

const contactLine = `<span>${CONTACT.name}</span><span>${CONTACT.email}</span><span>${CONTACT.phone}</span><span>${CONTACT.web}</span>`;
const disclaimer =
  'PropKeep is in active development. Screens are product previews and may change before release. All names, properties and figures shown are illustrative.';

// ── Brochure ───────────────────────────────────────────────────────────────
const pains = [
  ['cash', 'Rent is a guessing game', 'You learn a payment was late weeks afterwards, from a bank statement or a phone call you had to make.'],
  ['wrench', 'Repairs happen without you', 'A cost arrives as a number in a chat message. No estimate up front, no photos, no proof the job was done.'],
  ['doc', 'Records are scattered', 'Leases sit in a drawer, receipts live in chat threads and deposit details are in somebody’s memory.'],
  ['alert', 'Everything depends on one person', 'Your caretaker holds the whole picture. When they are busy or unreachable, so is your information.'],
];
const compare = [
  ['Rent', 'Ask the caretaker, then check the bank', 'Paid, pending and overdue for every tenant, every month'],
  ['Repairs', 'A cost in a chat message', 'Estimate, your approval, before-and-after photos, invoice'],
  ['Records', 'Scattered across drawers and phones', 'Leases, receipts and documents stored with the property'],
  ['Accountability', 'Nobody remembers who did what', 'An activity log of who did what, and when'],
];
const roles = [
  ['Owners', 'building', 'The full picture, from anywhere', ['Dashboard of rent, repairs and expenses', 'Approve or reject repair estimates', 'Tenants, leases and documents', 'Monthly income and net-income reports'], 'p'],
  ['Caretakers & managers', 'wrench', 'Run the day to day, with limits', ['See only the properties assigned to them', 'Record rent payments and receipts', 'Report issues and submit estimates', 'Upload completion photos and invoices'], 's'],
  ['Tenants', 'home', 'A simple way to stay in touch', ['Rent due date and payment history', 'Report a problem with photos', 'Track a repair until it is fixed', 'View their lease details'], 'a'],
];
const segments = [
  ['Overseas owners', 'with houses or flats back home that a relative or caretaker looks after.'],
  ['Owners with several units', 'spread across buildings or cities, who need one view of all of them.'],
  ['Families sharing a property', 'who want the rent and the costs visible to everyone involved.'],
  ['Caretakers and small managers', 'who look after rentals for owners and want a professional way to report back.'],
];
const pillars = [
  ['cash', 'Money', 'How much rent came in, and where is it going?', ['Expected vs received rent each month', 'Paid, pending and overdue status per tenant', 'Cash, bank-transfer and online payments recorded with receipts', 'Expenses by category and net rental income', 'Each lease in its own currency, totals shown per currency']],
  ['home', 'People', 'Who lives there, and what are they reporting?', ['Tenant profiles and lease terms', 'Lease start, expiry and deposit tracking', 'Lease-renewal and rent-due reminders', 'Invite tenants and caretakers, no shared passwords']],
  ['wrench', 'Property', 'What needs fixing, what did it cost, was it fixed?', ['Complaints with photos, category and priority', 'Your approval for repairs above a limit you set', 'Before-and-after photos and invoices', 'Alerts for urgent issues and completed work']],
];
const steps = [
  ['Tenant or caretaker reports the issue', 'Photos, category and priority attached.'],
  ['You are notified', 'Urgent issues are flagged straight away.'],
  ['Caretaker submits an estimate', 'Parts and labour, in the lease currency.'],
  ['You approve or reject', 'Estimates under your limit can go ahead without you.'],
  ['The repair is carried out', 'Status moves to in progress.'],
  ['Completion photos and invoice uploaded', 'Before and after, side by side.'],
  ['You review the final cost', 'It is recorded as an expense against the property.'],
];
const benefits = [
  ['cash', 'Know where every payment stands', 'See expected against received rent and spot overdue tenants without making a single call.'],
  ['check', 'Approve before money is spent', 'Set a repair limit. Anything above it waits for your decision.'],
  ['camera', 'Proof, not promises', 'Before-and-after photos and invoices show that a repair was actually done.'],
  ['wrench', 'Delegate without losing control', 'Caretakers work only on the properties you assign, with their own login.'],
  ['doc', 'Everything in one place', 'Leases, receipts, deposits and documents are kept with each property.'],
  ['clock', 'A clear record of who did what', 'Every payment, approval and update is logged with a name and a time.'],
  ['bell', 'Stay informed without chasing', 'Notifications for payments, new complaints, finished repairs and expiring leases.'],
  ['building', 'Private by design', 'Each owner’s data is isolated at the database level. Documents need permission to open.'],
];

const page = (body, cls = '', n) =>
  `<section class="page ${cls}">${body}${n ? `<footer class="pf"><span>${logo(18)}</span><span>${n}</span></footer>` : ''}</section>`;

const brochure = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>PropKeep — Product overview</title><style>${css}
@page{size:A4;margin:0}
.page{width:210mm;height:297mm;position:relative;overflow:hidden;background:#fff;padding:54px 56px 70px;page-break-after:always}
.page:last-child{page-break-after:auto}
.pf{position:absolute;left:56px;right:56px;bottom:28px;display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#8a95a6;border-top:1px solid var(--line);padding-top:10px}
.pf .logo{color:var(--ink2);gap:6px}.pf .logo-mark{border-radius:5px}
h2{font-size:31px;line-height:1.14;letter-spacing:-.8px;margin:10px 0 14px;color:var(--ink)}
.lede{font-size:14px;line-height:1.55;color:var(--ink2);max-width:600px}
.ic-b{width:38px;height:38px;border-radius:11px;display:inline-flex;align-items:center;justify-content:center;background:#e4eef9;color:var(--p);flex:none}
/* cover */
.cover{background:radial-gradient(900px 600px at 85% 30%,#2b6aa3 0%,var(--p) 40%,var(--p3) 100%);color:#fff;padding:50px 56px}
.cover .logo{color:#fff}
.cover-grid{display:grid;grid-template-columns:1fr 321px;gap:22px;margin-top:64px;align-items:start}
.cover h1{font-size:41px;line-height:1.06;letter-spacing:-1.6px;font-weight:800;margin:16px 0 20px}
.cover h1 span{color:var(--s-l)}
.cover .sub{font-size:15.5px;line-height:1.55;color:#d5e3f3;margin-bottom:26px}
.pills{display:flex;flex-wrap:wrap;gap:8px}.pills span{border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.08);border-radius:20px;padding:6px 13px;font-size:12px;font-weight:600}
.cover-q{margin-top:34px;display:grid;gap:10px}
.cover-q div{display:flex;gap:12px;align-items:center;font-size:13.5px;color:#e7eff8}
.cover-q b{display:inline-flex;width:30px;height:30px;border-radius:9px;background:rgba(127,211,190,.18);color:var(--s-l);align-items:center;justify-content:center}
.cover-roles{position:absolute;left:56px;right:56px;bottom:96px;display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.cover-roles div{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:13px 14px;font-size:11.5px;line-height:1.45;color:#cddcee}
.cover-roles b{display:block;color:#fff;font-size:13.5px;margin-bottom:3px}
.cover-foot{position:absolute;left:56px;right:56px;bottom:40px;display:flex;justify-content:space-between;font-size:11.5px;color:#a9c2de;border-top:1px solid rgba(255,255,255,.18);padding-top:14px}
/* problem */
.pain-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:24px}
.pain{border:1px solid var(--line);border-radius:16px;padding:18px 18px 16px;background:#fbfcfe}
.pain h3{font-size:15.5px;margin:12px 0 6px}.pain p{font-size:12.5px;line-height:1.5;color:var(--ink2)}
.pain .ic-b{background:#fdeee0;color:var(--amber)}
.quote{margin:24px 0 22px;background:var(--p);color:#fff;border-radius:18px;padding:22px 26px}
.quote p{font-size:19px;font-weight:700;line-height:1.35;letter-spacing:-.3px}.quote small{display:block;margin-top:8px;font-size:12.5px;color:#c8daee;font-weight:400}
table.cmp{width:100%;border-collapse:collapse;font-size:12.2px}
.cmp th{text-align:left;font-size:10.5px;letter-spacing:1.4px;text-transform:uppercase;color:#8a95a6;padding:0 10px 8px}
.cmp td{padding:10px;border-top:1px solid var(--line);vertical-align:top;line-height:1.4}
.cmp td:first-child{font-weight:700;width:120px}.cmp td:nth-child(2){color:#8a6a55}.cmp td:nth-child(3){color:var(--ink);font-weight:600}
.cmp td:nth-child(3)::before{content:"✓ ";color:var(--s);font-weight:800}
/* roles */
.roles{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:22px}
.role{border-radius:16px;padding:18px 16px;border:1px solid var(--line);background:#fbfcfe}
.role h3{font-size:16px;margin:12px 0 2px}.role .tag{font-size:11.5px;color:var(--ink2);margin-bottom:10px}
.role ul{list-style:none;display:grid;gap:7px}.role li{font-size:11.8px;line-height:1.4;padding-left:16px;position:relative;color:#2a3850}
.role li::before{content:"";position:absolute;left:0;top:6px;width:7px;height:7px;border-radius:2px;background:var(--p)}
.role.s .ic-b{background:#dff3ee;color:var(--s)}.role.s li::before{background:var(--s)}
.role.a .ic-b{background:#fdeee0;color:var(--amber)}.role.a li::before{background:var(--amber)}
.split{display:grid;grid-template-columns:1fr 240px;gap:26px;margin-top:22px;align-items:start}
.seg-l{display:grid;gap:12px;margin-top:12px}
.seg-l div{border-left:3px solid var(--s);padding:4px 0 4px 14px;font-size:13px;line-height:1.5;color:var(--ink2)}.seg-l b{color:var(--ink)}
.note{margin-top:20px;background:#f1f6fc;border-radius:14px;padding:14px 16px;font-size:12px;line-height:1.5;color:var(--ink2)}
.note b{color:var(--ink)}
/* pillars */
.pillars{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:20px}
.pillar{border-radius:16px;padding:16px;background:#f4f8fc;border-top:4px solid var(--p)}
.pillar:nth-child(2){border-color:var(--s)}.pillar:nth-child(3){border-color:var(--amber)}
.pillar h3{font-size:17px;margin:10px 0 3px}.pillar .q{font-size:11.5px;color:var(--ink2);font-style:italic;margin-bottom:10px;min-height:30px}
.pillar ul{list-style:none;display:grid;gap:6px}.pillar li{font-size:11.3px;line-height:1.38;padding-left:15px;position:relative}
.pillar li::before{content:"✓";position:absolute;left:0;color:var(--s);font-weight:800}
.flow{display:grid;grid-template-columns:1fr 252px;gap:24px;margin-top:22px;align-items:start}
.flow h3{font-size:18px;margin-bottom:4px}.flow .lede{font-size:12.5px;margin-bottom:12px}
.steps{list-style:none;counter-reset:s;display:grid;gap:4px}
.steps li{counter-increment:s;position:relative;padding:6px 0 6px 40px;min-height:34px}
.steps li::before{content:counter(s);position:absolute;left:0;top:5px;width:27px;height:27px;border-radius:50%;background:var(--p);color:#fff;font-weight:700;font-size:12px;display:flex;align-items:center;justify-content:center}
.steps li:nth-child(4)::before{background:var(--amber)}
.steps b{font-size:12.8px;display:block}.steps span{font-size:11.5px;color:var(--ink2)}
/* gallery */
.gallery{background:linear-gradient(180deg,#eef4fb 0%,#fff 70%)}
.shots{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:34px;justify-items:center}
.shot{display:flex;flex-direction:column;align-items:center}
.shot h4{font-size:15px;margin:16px 0 5px;text-align:center}.shot p{font-size:11.2px;line-height:1.45;color:var(--ink2);text-align:center;max-width:205px}
.strip{margin-top:36px;display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.strip div{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px 14px;font-size:11.5px;line-height:1.4;color:var(--ink2)}
.strip b{display:block;color:var(--ink);font-size:12.5px;margin-bottom:3px}
/* benefits */
.ben{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:20px}
.ben>div{display:flex;gap:13px;align-items:flex-start;border:1px solid var(--line);border-radius:14px;padding:14px;background:#fbfcfe}
.ben h3{font-size:14px;margin:2px 0 3px}.ben p{font-size:11.8px;line-height:1.45;color:var(--ink2)}
.ben .ic-b{background:#dff3ee;color:var(--s)}
.start{margin-top:26px}.start h3{font-size:18px;margin-bottom:12px}
.start-g{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.start-g div{border-radius:14px;background:#f1f6fc;padding:14px 16px;font-size:11.8px;line-height:1.45;color:var(--ink2)}
.start-g b{display:block;color:var(--ink);font-size:13.5px;margin:8px 0 3px}
.start-g i{font-style:normal;display:inline-flex;width:26px;height:26px;border-radius:50%;background:var(--s);color:#fff;font-weight:700;font-size:12px;align-items:center;justify-content:center}
.cta{margin-top:26px;border-radius:20px;background:radial-gradient(600px 300px at 90% 0%,#2b6aa3,var(--p) 50%,var(--p3));color:#fff;padding:28px 30px;display:grid;grid-template-columns:1fr auto;gap:20px;align-items:center}
.cta h3{font-size:25px;letter-spacing:-.6px;margin-bottom:6px}.cta p{font-size:13px;line-height:1.5;color:#d5e3f3;max-width:400px}
.cta .contact{display:grid;gap:5px;font-size:12.5px;font-weight:600;text-align:right;color:#fff}
.cta .contact span:first-child{font-size:14.5px}
.disc{margin-top:16px;font-size:9.5px;line-height:1.5;color:#8a95a6}
</style></head><body>

${page(`
  ${logo(40, true)}
  <div class="cover-grid">
    <div>
      <span class="eyebrow">Property management for remote owners</span>
      <h1>Your property, under your control. <span>Wherever you are.</span></h1>
      <p class="sub">PropKeep puts rent, tenants, repairs and expenses for every property you own into one Android app. Your caretaker and tenants get their own access, so you see what is happening without having to chase anyone.</p>
      <div class="pills"><span>Rent tracking</span><span>Repair approvals</span><span>Caretaker access</span><span>Tenant requests</span><span>Monthly reports</span></div>
      <div class="cover-q">
        <div><b>${svg('cash', 16)}</b>Has the rent come in?</div>
        <div><b>${svg('wrench', 16)}</b>What is broken, and what will it cost?</div>
        <div><b>${svg('check', 16)}</b>Was it actually fixed?</div>
      </div>
    </div>
    ${scaled(ownerDashboard(), 1.07)}
  </div>
  <div class="cover-roles"><div><b>Owners</b>See rent, repairs and costs from anywhere, and approve spending.</div><div><b>Caretakers</b>Record rent, report issues and upload proof for assigned properties.</div><div><b>Tenants</b>Check rent due, report problems with photos and track repairs.</div></div>
  <div class="cover-foot"><span>Product overview</span><span>Android · Owners · Caretakers · Tenants</span></div>
`, 'cover on-dark')}

${page(`
  <span class="eyebrow">The problem</span>
  <h2>Managing a rental from a distance runs on phone calls, chat messages and trust.</h2>
  <p class="lede">Many owners live in another city or another country from their property. They rely on a relative or caretaker, and they piece the picture together from bank statements, voice notes and photos sent on request.</p>
  <div class="pain-grid">${pains.map(([i, t, d]) => `<div class="pain"><span class="ic-b">${svg(i, 19)}</span><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>
  <div class="quote"><p>“Has the rent come in? What’s broken? What did it cost, and was it really fixed?”</p><small>Three questions remote owners ask every month. Today, answering them can take a dozen messages.</small></div>
  <table class="cmp"><tr><th></th><th>Today</th><th>With PropKeep</th></tr>${compare.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table>
`, '', 2)}

${page(`
  <span class="eyebrow">Who it’s for</span>
  <h2>Built for everyone involved in a rental, with the right access for each person.</h2>
  <p class="lede">Owners invite caretakers and tenants with their own logins. Nobody shares a password, and each person sees only what their role allows.</p>
  <div class="roles">${roles.map(([t, i, tag, items, c]) => `<div class="role ${c}"><span class="ic-b">${svg(i, 19)}</span><h3>${t}</h3><div class="tag">${tag}</div><ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>
  <div class="split">
    <div>
      <h3 style="font-size:18px">Who gets the most from PropKeep</h3>
      <div class="seg-l">${segments.map(([b, d]) => `<div><b>${b}</b> ${d}</div>`).join('')}</div>
      <div class="note"><b>One organization, many properties.</b> Each owner or management business gets its own private workspace. Add properties and units, then assign a caretaker to just the properties they look after.</div>
    </div>
    ${scaled(caretakerTasks(), 0.8)}
  </div>
`, '', 3)}

${page(`
  <span class="eyebrow">How it helps</span>
  <h2>One app for the three things that matter: money, people and property.</h2>
  <div class="pillars">${pillars.map(([i, t, q, items]) => `<div class="pillar"><span class="ic-b">${svg(i, 19)}</span><h3>${t}</h3><div class="q">${q}</div><ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>
  <div class="flow">
    <div>
      <h3>How a repair works</h3>
      <p class="lede">You stay in charge of the spending without having to be there.</p>
      <ol class="steps">${steps.map(([b, s]) => `<li><b>${b}</b><span>${s}</span></li>`).join('')}</ol>
    </div>
    ${scaled(repairApproval(), 0.84)}
  </div>
`, '', 4)}

${page(`
  <span class="eyebrow">Inside the app</span>
  <h2>Clear screens, so you can see everything at a glance.</h2>
  <p class="lede">Designed for Android phones. Owners, caretakers and tenants each get a home screen built around their own tasks.</p>
  <div class="shots">
    <div class="shot">${scaled(rentTracker(), 0.72)}<h4>Rent tracker</h4><p>Every tenant’s status this month. Record cash, bank-transfer or online payments with a receipt.</p></div>
    <div class="shot">${scaled(repairCompleted(), 0.72)}<h4>Proof of repair</h4><p>Before-and-after photos, the final cost against the estimate, and the invoice.</p></div>
    <div class="shot">${scaled(tenantHome(), 0.72)}<h4>Tenant home</h4><p>Tenants see rent due and payment history, and report issues with photos.</p></div>
  </div>
  <div class="strip"><div style="grid-column:1/-1;background:none;border:0;padding:0 0 0 2px;font-size:13px"><b style="font-size:15px;display:inline">Also in the app</b></div>
    <div><b>Owner dashboard</b>Rent collected, occupancy, open complaints and items that need you.</div>
    <div><b>Approvals</b>Review estimates above your limit and approve or reject them in one tap.</div>
    <div><b>Caretaker view</b>Assigned properties only: rent to record, repairs to update.</div>
    <div><b>Reports</b>Monthly income, expenses and net rental income for each property.</div>
  </div>
`, 'gallery', 5)}

${page(`
  <span class="eyebrow">Benefits</span>
  <h2>Peace of mind, through clear sight of your money, tenants and property.</h2>
  <div class="ben">${benefits.map(([i, t, d]) => `<div><span class="ic-b">${svg(i, 19)}</span><span><h3>${t}</h3><p>${d}</p></span></div>`).join('')}</div>
  <div class="start"><h3>Up and running in an afternoon</h3><div class="start-g"><div><i>1</i><b>Add your properties</b>Enter each property and its units, rent amounts and lease dates.</div><div><i>2</i><b>Invite your people</b>Send your caretaker and tenants an invite. They sign in with their own account.</div><div><i>3</i><b>Manage from anywhere</b>Track rent, approve repairs and review monthly reports from your phone.</div></div></div>
  <div class="cta">
    <div><h3>See PropKeep in action</h3><p>We are onboarding a small group of property owners and caretakers for early access. Book a 15-minute walkthrough and we will set up your first property with you.</p></div>
    <div class="contact">${contactLine}</div>
  </div>
  <p class="disc">${disclaimer}</p>
`, '', 6)}
</body></html>`;

// ── Poster (A3) ────────────────────────────────────────────────────────────
const poster = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>PropKeep — Poster</title><style>${css}
@page{size:297mm 420mm;margin:0}
html,body{width:297mm;height:420mm;background:#fff}
.poster{width:297mm;height:420mm;position:relative;overflow:hidden;display:flex;flex-direction:column}
.top{background:radial-gradient(1100px 700px at 50% 85%,#2b6aa3 0%,var(--p) 45%,var(--p3) 100%);color:#fff;padding:60px 72px 0;height:960px;position:relative}
.top .logo{color:#fff}
.top h1{font-size:56px;line-height:1.08;letter-spacing:-1.8px;font-weight:800;margin:44px 0 18px;text-align:center}
.top h1 span{color:var(--s-l)}
.top .sub{font-size:20px;line-height:1.5;color:#d5e3f3;text-align:center;max-width:860px;margin:0 auto}
.phones{position:absolute;left:0;right:0;bottom:-110px;display:flex;justify-content:center;align-items:flex-end;gap:0}
.phones>div{margin:0 -10px}
.phones .side{transform:translateY(-10px) rotate(var(--r));opacity:.97}
.phones .mid{position:relative;z-index:2}
.bottom{flex:1;padding:146px 72px 0;display:flex;flex-direction:column}
.cols{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}
.col{border-radius:22px;padding:24px 22px;background:#f4f8fc;border-top:6px solid var(--p)}
.col:nth-child(2){border-color:var(--s)}.col:nth-child(3){border-color:var(--amber)}
.col h3{font-size:27px;margin:12px 0 6px;letter-spacing:-.4px}.col p{font-size:16.5px;line-height:1.45;color:var(--ink2)}
.col .ib2{width:52px;height:52px;border-radius:15px;display:inline-flex;align-items:center;justify-content:center;background:#e4eef9;color:var(--p)}
.who{margin-top:26px;display:flex;justify-content:center;gap:12px;flex-wrap:wrap}
.who span{border-radius:30px;padding:10px 20px;background:#fff;border:1.5px solid var(--line);font-size:16px;font-weight:600;color:var(--ink)}
.who span.lab{border:0;background:none;color:var(--s);text-transform:uppercase;letter-spacing:2px;font-size:14px;font-weight:700;padding:10px 4px}
.pbar{margin:auto -72px 0;background:var(--ink);color:#fff;padding:30px 72px;display:flex;justify-content:space-between;align-items:center}
.pbar h3{font-size:30px;letter-spacing:-.6px}.pbar p{font-size:15px;color:#b8c7da;margin-top:4px}
.pbar .contact{display:grid;gap:4px;text-align:right;font-size:17px;font-weight:600}
.pdisc{position:absolute;left:72px;right:72px;bottom:6px;font-size:10px;color:#7e8ba0;text-align:center}
</style></head><body><div class="poster">
  <div class="top">
    <div style="display:flex;justify-content:space-between;align-items:center"><span class="on-dark">${logo(52, true)}</span><span class="eyebrow" style="font-size:15px">Property management · Android app</span></div>
    <h1>Your property, under your control.<br><span>Wherever you are.</span></h1>
    <p class="sub">Rent, tenants, repairs and expenses in one app, for owners who manage their rentals from a distance.</p>
    <div class="phones">
      <div class="side" style="--r:-6deg">${scaled(ownerDashboard(), 0.9)}</div>
      <div class="mid">${scaled(repairApproval(), 1.0)}</div>
      <div class="side" style="--r:6deg">${scaled(tenantHome(), 0.9)}</div>
    </div>
  </div>
  <div class="bottom">
    <div class="cols">
      <div class="col"><span class="ib2">${svg('cash', 26)}</span><h3>Money</h3><p>Expected vs received rent, overdue tenants, expenses and net income, all in one place.</p></div>
      <div class="col"><span class="ib2" style="background:#dff3ee;color:var(--s)">${svg('home', 26)}</span><h3>People</h3><p>Tenants, leases and deposits. Caretakers get their own login for assigned properties only.</p></div>
      <div class="col"><span class="ib2" style="background:#fdeee0;color:var(--amber)">${svg('wrench', 26)}</span><h3>Property</h3><p>Repairs above your limit need your approval. Before-and-after photos show the work was done.</p></div>
    </div>
    <div class="who"><span class="lab">Built for</span><span>Overseas owners</span><span>Owners with many units</span><span>Caretakers &amp; managers</span><span>Their tenants</span></div>
    <div class="pbar">
      <div><h3>Book a 15-minute demo</h3><p>Early access is open for property owners and caretakers.</p></div>
      <div class="contact">${contactLine}</div>
    </div>
  </div>
  <div class="pdisc" style="color:#9aabc2">${disclaimer}</div>
</div></body></html>`;

writeFileSync(join(build, 'brochure.html'), brochure);
writeFileSync(join(build, 'poster.html'), poster);

// ── Render with headless Chrome / Edge ─────────────────────────────────────
const candidates = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);
const chrome = candidates.find((p) => existsSync(p));
if (!chrome) throw new Error('Chrome/Edge not found; set CHROME to the browser executable.');
const run = (args) => execFileSync(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--hide-scrollbars', ...args], { stdio: 'inherit' });
const url = (f) => pathToFileURL(join(build, f)).href;

run([`--print-to-pdf=${join(out, 'PropKeep-Brochure.pdf')}`, url('brochure.html')]);
run([`--print-to-pdf=${join(out, 'PropKeep-Poster.pdf')}`, url('poster.html')]);
// A3 at 96 dpi = 1123 × 1587 CSS px; scale 2 gives a 2246 × 3174 PNG for email and social use.
run(['--force-device-scale-factor=2', '--window-size=1123,1587', `--screenshot=${join(out, 'PropKeep-Poster.png')}`, url('poster.html')]);
console.log('Wrote PropKeep-Brochure.pdf, PropKeep-Poster.pdf, PropKeep-Poster.png to', out);
