/* GracePoint Church Management — Vanilla JS + LocalStorage */
(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const STORAGE_KEY = "gracepoint_church_app_v1";
  const today = new Date();
  const dateOffset = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); };
  const uid = (prefix = "id") => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const esc = (v = "") => String(v).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const initials = (name = "") => name.trim().split(/\s+/).slice(0,2).map(x => x[0] || "").join("").toUpperCase() || "?";
  const fmtDate = (value) => { if (!value) return "—"; const d = new Date(`${value}T00:00:00`); return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}); };
  const prettyStatus = s => String(s || "Pending").replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  const statusClass = s => `status-${String(s || "").toLowerCase().replace(/\s+/g,"-")}`;
  const defaultData = () => ({
    members: [
      {id:"m1",name:"Sarah Johnson",phone:"+91 98765 43210",email:"sarah.j@example.com",address:"Green Park, Amritsar",joiningDate:dateOffset(-320),status:"Active"},
      {id:"m2",name:"Michael Thomas",phone:"+91 98765 12340",email:"michael.t@example.com",address:"Ranjit Avenue, Amritsar",joiningDate:dateOffset(-190),status:"Active"},
      {id:"m3",name:"Grace Williams",phone:"+91 99887 66554",email:"grace.w@example.com",address:"Lawrence Road, Amritsar",joiningDate:dateOffset(-35),status:"Active"},
      {id:"m4",name:"Daniel Mathew",phone:"+91 98111 22334",email:"daniel.m@example.com",address:"Majitha Road, Amritsar",joiningDate:dateOffset(-14),status:"Active"},
      {id:"m5",name:"Rebecca David",phone:"+91 98989 11122",email:"rebecca.d@example.com",address:"Model Town, Amritsar",joiningDate:dateOffset(-460),status:"Inactive"}
    ],
    registrations: [
      {id:"r1",name:"Peter Samuel",email:"peter.s@example.com",phone:"+91 98765 00991",type:"Membership",date:dateOffset(-1),status:"Pending"},
      {id:"r2",name:"Angela Mary",email:"angela.m@example.com",phone:"+91 98989 00441",type:"Youth Fellowship",date:dateOffset(-2),status:"Pending"},
      {id:"r3",name:"Joseph Paul",email:"joseph.p@example.com",phone:"+91 98123 44556",type:"Membership",date:dateOffset(-5),status:"Approved"}
    ],
    requests: [
      {id:"q1",name:"Maria Thomas",category:"Prayer",subject:"Prayer for family",description:"Please keep my family in your prayers.",date:dateOffset(-1),status:"Pending"},
      {id:"q2",name:"Andrew George",category:"Pastoral meeting",subject:"Meeting with pastor",description:"Requesting a short pastoral meeting.",date:dateOffset(-3),status:"In Review"},
      {id:"q3",name:"Esther Paul",category:"Community support",subject:"Food support enquiry",description:"Would like to learn about community support.",date:dateOffset(-6),status:"Completed"}
    ],
    events: [
      {id:"e1",title:"Sunday Worship Service",description:"A time of worship, prayer and fellowship for our church family.",date:dateOffset(2),time:"10:00",venue:"Main Sanctuary",deadline:dateOffset(1),participants:["Sarah Johnson","Michael Thomas","Grace Williams"]},
      {id:"e2",title:"Youth Fellowship",description:"An evening of connection, discussion and activities for young adults.",date:dateOffset(5),time:"17:30",venue:"Community Hall",deadline:dateOffset(4),participants:["Daniel Mathew"]},
      {id:"e3",title:"Community Outreach",description:"Serving our neighbours through practical care and encouragement.",date:dateOffset(12),time:"09:00",venue:"Church Courtyard",deadline:dateOffset(10),participants:[]}
    ],
    attendance: [
      {id:"a1",memberId:"m1",eventId:"e1",date:dateOffset(-7),present:true},
      {id:"a2",memberId:"m2",eventId:"e1",date:dateOffset(-7),present:true},
      {id:"a3",memberId:"m3",eventId:"e1",date:dateOffset(-7),present:false}
    ],
    notifications: [
      {id:"n1",title:"New membership registration",message:"Peter Samuel submitted a membership registration.",date:new Date(Date.now()-3600000).toISOString(),read:false,type:"registration"},
      {id:"n2",title:"New prayer request",message:"Maria Thomas submitted a prayer request.",date:new Date(Date.now()-86400000).toISOString(),read:false,type:"request"},
      {id:"n3",title:"Upcoming event",message:"Sunday Worship Service is coming up soon.",date:new Date(Date.now()-172800000).toISOString(),read:true,type:"event"}
    ],
    settings:{darkMode:false,churchName:"GracePoint Church"}
  });
  let data;
  try { data = JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultData(); } catch { data = defaultData(); }
  const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  if (!data.settings) data.settings = {darkMode:false,churchName:"GracePoint Church"};
  ["members","registrations","requests","events","attendance","notifications"].forEach(k => { if (!Array.isArray(data[k])) data[k] = []; });
  save();

  let currentPage = "dashboard";
  let tableQuery = "";
  let tableFilter = "All";
  let modalReturnFocus = null;
  const pageTitles = {dashboard:"Dashboard",members:"Members", "add-member":"Add Member",registrations:"Registrations",requests:"Requests",events:"Events & Activities",attendance:"Attendance",notifications:"Notifications",reports:"Reports",settings:"Settings"};
  const pageContent = $("#pageContent");
  const modalRoot = $("#modalRoot");
  const toastRoot = $("#toastRoot");

  function toast(message, type = "success") {
    const node = document.createElement("div"); node.className = `toast ${type}`; node.textContent = message; toastRoot.append(node);
    setTimeout(() => node.remove(), 3200);
  }
  function addNotification(title, message, type) {
    data.notifications.unshift({id:uid("n"),title,message,date:new Date().toISOString(),read:false,type}); save(); updateBadges();
  }
  function updateBadges() {
    $("#memberNavCount").textContent = data.members.length;
    const unread = data.notifications.filter(n => !n.read).length;
    $("#notificationNavCount").textContent = unread || "";
    $("#topUnread").textContent = unread;
    $("#topUnread").style.display = unread ? "grid" : "none";
  }
  function heading(title, subtitle, actions = "") {
    return `<div class="page-heading"><div><div class="eyebrow">GRACEPOINT WORKSPACE</div><h1>${title}</h1><p>${subtitle}</p></div><div class="heading-actions">${actions}</div></div>`;
  }
  function btn(label, action, cls="btn-primary", extra="") { return `<button class="btn ${cls}" data-action="${action}" ${extra}>${label}</button>`; }
  function statusPill(s) { return `<span class="status ${statusClass(s)}">${esc(prettyStatus(s))}</span>`; }
  function personCell(name, sub="") { return `<div class="person-cell"><span class="person-avatar">${esc(initials(name))}</span><span class="person-name"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span></div>`; }
  function statCard(icon, iconClass, label, value, foot, trend="") { return `<article class="stat-card"><div class="stat-top"><span class="stat-icon ${iconClass}">${icon}</span>${trend ? `<span class="trend">${trend}</span>` : ""}</div><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-foot">${foot}</div></article>`; }
  function panelHeader(title, subtitle, action="") { return `<div class="panel-header"><div><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ""}</div>${action}</div>`; }
  function drawLineChart(canvas, seriesA, seriesB) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(280, rect.width) * dpr; canvas.height = Math.max(160, rect.height) * dpr;
    const ctx = canvas.getContext("2d"); ctx.scale(dpr,dpr);
    const w = canvas.width/dpr, h = canvas.height/dpr, pad={l:30,r:12,t:15,b:28};
    const cw=w-pad.l-pad.r, ch=h-pad.t-pad.b; ctx.clearRect(0,0,w,h);
    const max = Math.max(5,...seriesA,...seriesB)*1.15;
    ctx.font="10px DM Sans, sans-serif"; ctx.textAlign="right"; ctx.fillStyle="#9aa3af";
    for(let i=0;i<=4;i++){const y=pad.t+ch*i/4;ctx.strokeStyle="#edf0f4";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(w-pad.r,y);ctx.stroke();ctx.fillText(String(Math.round(max*(4-i)/4)),pad.l-8,y+3);}
    const labels=["May","Jun","Jul","Aug","Sep","Oct"];
    labels.forEach((label,i)=>{ctx.textAlign="center";ctx.fillStyle="#9aa3af";ctx.fillText(label,pad.l+cw*i/(labels.length-1),h-8);});
    const plot=(values,color)=>{ctx.beginPath();values.forEach((v,i)=>{const x=pad.l+cw*i/(values.length-1),y=pad.t+ch*(1-v/max);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.strokeStyle=color;ctx.lineWidth=2.4;ctx.lineJoin="round";ctx.stroke();values.forEach((v,i)=>{const x=pad.l+cw*i/(values.length-1),y=pad.t+ch*(1-v/max);ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();});};
    plot(seriesA,"#c89e52");plot(seriesB,"#6c8bc3");
  }
  function memberTrend() {
    const now = new Date(); const labels = [5,4,3,2,1,0];
    return labels.map(monthsAgo => {
      const start = new Date(now.getFullYear(), now.getMonth()-monthsAgo, 1);
      return data.members.filter(m => { const d=new Date(`${m.joiningDate}T00:00:00`); return d<=new Date(start.getFullYear(),start.getMonth()+1,0); }).length;
    });
  }
  function dashboardPage() {
    const active=data.members.filter(m=>m.status==="Active").length;
    const newMembers=data.members.filter(m=>m.joiningDate>=dateOffset(-30)).length;
    const upcoming=data.events.filter(e=>e.date>=dateOffset(0)).length;
    const pendingRegs=data.registrations.filter(r=>r.status==="Pending").length;
    const pendingReq=data.requests.filter(r=>["Pending","In Review"].includes(r.status)).length;
    const recent = [...data.notifications].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,4);
    const upcomingEvents = [...data.events].filter(e=>e.date>=dateOffset(0)).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
    return `${heading("Good evening, Admin 👋","Here’s what’s happening in your church community today.",btn("＋ Add member","go-add-member","btn-primary")+btn("＋ Create event","new-event","btn-secondary"))}
      <div class="stats-grid">${statCard("♙","icon-gold","Total members",data.members.length,"All member records",`+${newMembers} this month`)}${statCard("✧","icon-blue","New members",newMembers,"Joined in the last 30 days")}${statCard("◷","icon-green","Upcoming events",upcoming,"Scheduled from today")}${statCard("▤","icon-purple","Pending items",pendingRegs+pendingReq,`${pendingRegs} registrations · ${pendingReq} requests`)}</div>
      <div class="dashboard-grid"><section class="panel">${panelHeader("Membership overview","Membership growth over the last six months",'<div class="legend"><span><i></i> Members</span><span><i class="blue-dot"></i> New joins</span></div>')}<div class="chart-wrap"><canvas id="membershipChart" role="img" aria-label="Membership trend chart"></canvas></div></section>
      <section class="panel">${panelHeader("Upcoming events","Stay connected with what’s coming up",'<button class="text-link" data-page="events">View all →</button>')}<div class="event-list">${upcomingEvents.length ? upcomingEvents.map(e=>{const d=new Date(`${e.date}T00:00:00`);return `<div class="event-row"><div class="date-tile"><b>${d.getDate()}</b><small>${d.toLocaleDateString("en-US",{month:"short"})}</small></div><div class="event-info"><b>${esc(e.title)}</b><small>◷ ${esc(e.time||"—")} · ${esc(e.venue||"No venue")}</small></div><span class="event-time">${e.participants.length} joined</span></div>`}).join("") : emptyInline("No upcoming events")}</div></section></div>
      <div class="dashboard-grid"><section class="panel">${panelHeader("Recent activity","Latest updates across your workspace",'<button class="text-link" data-page="notifications">See all →</button>')}<div class="activity-list">${recent.length?recent.map(n=>`<div class="activity-row"><span class="activity-dot">${n.type==="event"?"◷":n.type==="request"?"♡":"▤"}</span><div class="activity-copy"><b>${esc(n.title)}</b><br>${esc(n.message)}<small>${timeAgo(n.date)}</small></div></div>`).join(""):emptyInline("No recent activity")}</div></section>
      <section class="panel">${panelHeader("Needs your attention","Items waiting for a review")}<div class="report-stat"><span>Membership registrations</span><b>${pendingRegs} pending</b></div><div class="report-stat"><span>Church requests</span><b>${pendingReq} pending</b></div><div class="report-stat"><span>Active members</span><b>${active} members</b></div><div style="display:flex;gap:8px;margin-top:16px">${btn("Review registrations","go-registrations","btn-secondary btn-sm")}${btn("View requests","go-requests","btn-secondary btn-sm")}</div></section></div>`;
  }
  function timeAgo(date) { const mins=Math.max(0,Math.floor((Date.now()-new Date(date).getTime())/60000)); if(mins<60)return `${mins} min ago`; if(mins<1440)return `${Math.floor(mins/60)} hr ago`;return `${Math.floor(mins/1440)} days ago`; }
  function emptyInline(text) { return `<div class="empty-state" style="padding:22px 8px"><p>${esc(text)}</p></div>`; }
  function emptyState(title, text, action="") { return `<div class="empty-state"><div class="empty-icon">⌑</div><b>${esc(title)}</b><p>${esc(text)}</p>${action}</div>`; }
  function tableLayout(title, description, addLabel, addAction, filters, table) {
    return `${heading(title,description,addLabel?btn("＋ "+addLabel,addAction,"btn-primary"):"")}<section class="table-card"><div class="table-toolbar"><div class="toolbar-left"><input class="search-field" id="tableSearch" placeholder="Search ${title.toLowerCase()}..." value="${esc(tableQuery)}" aria-label="Search ${title}">${filters||""}</div><div class="toolbar-right">${btn("Export CSV","export-current","btn-secondary btn-sm")}</div></div><div id="tableBody">${table}</div></section>`;
  }
  function membersTable() {
    const rows=data.members.filter(m=>(`${m.name} ${m.email} ${m.phone}`.toLowerCase().includes(tableQuery.toLowerCase()))&&(tableFilter==="All"||m.status===tableFilter));
    return rows.length?`<div class="table-wrap"><table><thead><tr><th>Member</th><th>Phone</th><th>Joined</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(m=>`<tr><td>${personCell(m.name,m.email)}</td><td>${esc(m.phone||"—")}</td><td>${fmtDate(m.joiningDate)}</td><td>${statusPill(m.status)}</td><td><div class="actions-cell"><button class="table-action" data-action="view-member" data-id="${m.id}">View</button><button class="table-action" data-action="edit-member" data-id="${m.id}">Edit</button><button class="table-action" data-action="delete-member" data-id="${m.id}">Delete</button></div></td></tr>`).join("")}</tbody></table></div>`:emptyState("No members found","Try changing your search or add a member.",btn("＋ Add member","go-add-member","btn-primary btn-sm"));
  }
  function membersPage() {
    return tableLayout("Members","Manage your church directory and member information.","Add member","go-add-member",`<select class="filter-select" id="tableFilter" aria-label="Filter member status"><option>All</option><option>Active</option><option>Inactive</option></select>`,membersTable());
  }
  function memberFormPage() {
    return `${heading("Add a member","Create a member profile and keep your directory up to date.")}<section class="panel form-panel"><div class="inline-note">✦ &nbsp; Add accurate contact details so your team can stay connected with each member.</div><form id="memberForm" novalidate><div class="form-grid">${field("Full name","name","text","e.g. Jordan Matthew",true)}${field("Phone number","phone","tel","e.g. +91 98765 43210",true)}${field("Email address","email","email","name@example.com")}${field("Joining date","joiningDate","date",dateOffset(0),true,dateOffset(0))}${field("Address","address","text","Street, area, city",false,"",true)}<div class="form-field"><label for="memberStatus">Membership status</label><select class="form-control" name="status" id="memberStatus"><option>Active</option><option>Inactive</option></select></div></div><div class="form-actions"><button class="btn btn-secondary" type="reset">Clear form</button><button class="btn btn-primary" type="submit">Save member →</button></div></form></section>`;
  }
  function field(label,name,type,placeholder="",required=false,value="",full=false) { return `<div class="form-field ${full?"full":""}"><label for="${name}">${label}${required?" *":""}</label><input class="form-control" id="${name}" name="${name}" type="${type}" placeholder="${esc(placeholder)}" value="${esc(value)}" ${required?"required":""} ${type==="email"?'autocomplete="email"':""}></div>`; }
  function registrationsTable() {
    const rows=data.registrations.filter(r=>(`${r.name} ${r.email} ${r.type}`.toLowerCase().includes(tableQuery.toLowerCase()))&&(tableFilter==="All"||r.status===tableFilter));
    return rows.length?`<div class="table-wrap"><table><thead><tr><th>Applicant</th><th>Registration type</th><th>Submitted</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${personCell(r.name,r.email)}</td><td>${esc(r.type)}</td><td>${fmtDate(r.date)}</td><td>${statusPill(r.status)}</td><td><div class="actions-cell"><button class="table-action" data-action="view-registration" data-id="${r.id}">View</button>${r.status==="Pending"?`<button class="table-action" data-action="approve-registration" data-id="${r.id}">Approve</button><button class="table-action" data-action="reject-registration" data-id="${r.id}">Reject</button>`:`<button class="table-action" data-action="edit-registration" data-id="${r.id}">Edit</button>`}</div></td></tr>`).join("")}</tbody></table></div>`:emptyState("No registrations found","New registrations will appear here.",btn("＋ New registration","new-registration","btn-primary btn-sm"));
  }
  function registrationsPage() { return tableLayout("Registrations","Review membership and church program applications.","New registration","new-registration",`<select class="filter-select" id="tableFilter" aria-label="Filter registration status"><option>All</option><option>Pending</option><option>Approved</option><option>Rejected</option></select>`,registrationsTable()); }
  function requestsTable() {
    const rows=data.requests.filter(r=>(`${r.name} ${r.category} ${r.subject}`.toLowerCase().includes(tableQuery.toLowerCase()))&&(tableFilter==="All"||r.status===tableFilter));
    return rows.length?`<div class="table-wrap"><table><thead><tr><th>Requester</th><th>Category / Subject</th><th>Submitted</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${personCell(r.name)}</td><td><b>${esc(r.subject)}</b><div style="color:#98a1ae;margin-top:4px">${esc(r.category)}</div></td><td>${fmtDate(r.date)}</td><td>${statusPill(r.status)}</td><td><div class="actions-cell"><button class="table-action" data-action="view-request" data-id="${r.id}">View</button><button class="table-action" data-action="update-request" data-id="${r.id}">Update status</button><button class="table-action" data-action="delete-request" data-id="${r.id}">Delete</button></div></td></tr>`).join("")}</tbody></table></div>`:emptyState("No requests found","Requests submitted by your community will appear here.",btn("＋ Add request","new-request","btn-primary btn-sm"));
  }
  function requestsPage(){return tableLayout("Requests","Receive, review and track church-related requests.","Add request","new-request",`<select class="filter-select" id="tableFilter" aria-label="Filter request status"><option>All</option><option>Pending</option><option>In Review</option><option>Approved</option><option>Rejected</option><option>Completed</option></select>`,requestsTable());}
  function eventsTable() {
    const rows=data.events.filter(e=>(`${e.title} ${e.venue} ${e.description}`.toLowerCase().includes(tableQuery.toLowerCase()))&&(tableFilter==="All"||(tableFilter==="Upcoming"?e.date>=dateOffset(0):e.date<dateOffset(0))));
    return rows.length?`<div class="table-wrap"><table><thead><tr><th>Event</th><th>Date & time</th><th>Venue</th><th>Participants</th><th>Actions</th></tr></thead><tbody>${rows.map(e=>`<tr><td>${personCell(e.title,e.description)}</td><td>${fmtDate(e.date)}<div style="color:#98a1ae;margin-top:4px">${esc(e.time||"—")}</div></td><td>${esc(e.venue||"—")}</td><td><b>${e.participants.length}</b> registered</td><td><div class="actions-cell"><button class="table-action" data-action="view-event" data-id="${e.id}">Details</button><button class="table-action" data-action="edit-event" data-id="${e.id}">Edit</button><button class="table-action" data-action="delete-event" data-id="${e.id}">Delete</button></div></td></tr>`).join("")}</tbody></table></div>`:emptyState("No events found","Create an event to share activities with your community.",btn("＋ Create event","new-event","btn-primary btn-sm"));
  }
  function eventsPage(){return tableLayout("Events & Activities","Plan gatherings, share details and track participation.","Create event","new-event",`<select class="filter-select" id="tableFilter" aria-label="Filter events"><option>All</option><option>Upcoming</option><option>Past</option></select>`,eventsTable());}
  function attendancePage(){
    const rows=data.attendance.filter(a=>{const m=data.members.find(x=>x.id===a.memberId),e=data.events.find(x=>x.id===a.eventId);return `${m?.name||""} ${e?.title||""}`.toLowerCase().includes(tableQuery.toLowerCase())&&(tableFilter==="All"||String(a.present)===tableFilter);});
    const table=rows.length?`<div class="table-wrap"><table><thead><tr><th>Member</th><th>Event</th><th>Date</th><th>Attendance</th><th>Actions</th></tr></thead><tbody>${rows.map(a=>{const m=data.members.find(x=>x.id===a.memberId),e=data.events.find(x=>x.id===a.eventId);return `<tr><td>${personCell(m?.name||"Deleted member")}</td><td>${esc(e?.title||"Deleted event")}</td><td>${fmtDate(a.date)}</td><td>${statusPill(a.present?"Present":"Absent")}</td><td><button class="table-action" data-action="toggle-attendance" data-id="${a.id}">Toggle</button><button class="table-action" data-action="delete-attendance" data-id="${a.id}">Delete</button></td></tr>`}).join("")}</tbody></table></div>`:emptyState("No attendance records","Add an attendance record to get started.",btn("＋ Record attendance","new-attendance","btn-primary btn-sm"));
    return tableLayout("Attendance","Record attendance and review participation at church events.","Record attendance","new-attendance",`<select class="filter-select" id="tableFilter" aria-label="Filter attendance"><option>All</option><option value="true">Present</option><option value="false">Absent</option></select>`,table);
  }
  function notificationsPage(){
    const items=[...data.notifications].sort((a,b)=>new Date(b.date)-new Date(a.date));
    return `${heading("Notifications","Keep track of new registrations, requests and event updates.",btn("Mark all as read","mark-all-read","btn-secondary"))}<section class="table-card">${items.length?items.map(n=>`<div class="notification-item ${n.read?"":"unread"}"><span class="activity-dot">${n.type==="event"?"◷":n.type==="request"?"♡":"▤"}</span><div class="activity-copy"><b>${esc(n.title)}</b><br>${esc(n.message)}<small>${timeAgo(n.date)} · ${fmtDate(n.date.slice(0,10))}</small></div>${n.read?`<span class="status status-completed">Read</span>`:`<button class="btn btn-secondary btn-sm" data-action="read-notification" data-id="${n.id}">Mark read</button>`}</div>`).join(""):emptyState("You're all caught up","New activity will show up here.")}</section>`;
  }
  function reportsPage(){
    const active=data.members.filter(m=>m.status==="Active").length, pendingRegs=data.registrations.filter(r=>r.status==="Pending").length, approvedRegs=data.registrations.filter(r=>r.status==="Approved").length, pendingRequests=data.requests.filter(r=>["Pending","In Review"].includes(r.status)).length, participants=data.events.reduce((sum,e)=>sum+e.participants.length,0), present=data.attendance.filter(a=>a.present).length;
    return `${heading("Reports & Analytics","A quick overview of your church community and activity.",btn("Export all data","export-all","btn-primary"))}<div class="stats-grid">${statCard("♙","icon-gold","Total members",data.members.length,"All member records")}${statCard("✓","icon-green","Active members",active,`${data.members.length?Math.round(active/data.members.length*100):0}% of all members`)}${statCard("▤","icon-blue","Approved registrations",approvedRegs,`${pendingRegs} still pending`)}${statCard("♡","icon-purple","Event registrations",participants,"Across all events")}</div><div class="report-grid"><section class="panel">${panelHeader("Membership summary","Current directory status")}<div class="report-stat"><span>Active members</span><b>${active}</b></div><div class="report-stat"><span>Inactive members</span><b>${data.members.length-active}</b></div><div class="report-stat"><span>Joined in last 30 days</span><b>${data.members.filter(m=>m.joiningDate>=dateOffset(-30)).length}</b></div><div class="report-stat"><span>Average event participants</span><b>${data.events.length?(participants/data.events.length).toFixed(1):"0"}</b></div></section><section class="panel">${panelHeader("Workflow summary","Registrations and requests")}<div class="report-stat"><span>Pending registrations</span><b>${pendingRegs}</b></div><div class="report-stat"><span>Approved registrations</span><b>${approvedRegs}</b></div><div class="report-stat"><span>Pending / in review requests</span><b>${pendingRequests}</b></div><div class="report-stat"><span>Attendance marked present</span><b>${present}</b></div></section><section class="panel">${panelHeader("Registration breakdown","Status across all registrations")}<div class="chart-wrap"><canvas id="reportChart" role="img" aria-label="Registration status chart"></canvas></div></section><section class="panel">${panelHeader("Export your data","Download a CSV for offline reporting")}<p style="font-size:11px;color:#8390a0;line-height:1.7">Exports contain the records currently stored in this browser. CSV files may contain personal information; keep them private and share only with authorized staff.</p><div style="display:flex;gap:8px;flex-wrap:wrap">${btn("Members CSV","export-members","btn-secondary btn-sm")}${btn("Registrations CSV","export-registrations","btn-secondary btn-sm")}${btn("Requests CSV","export-requests","btn-secondary btn-sm")}${btn("Events CSV","export-events","btn-secondary btn-sm")}</div></section></div>`;
  }
  function settingsPage(){
    return `${heading("Settings","Customize your workspace preferences.")}<div class="two-panels"><section class="panel">${panelHeader("Workspace profile","Basic church information")}<form id="settingsForm"><div class="form-field"><label for="churchName">Church / workspace name</label><input class="form-control" id="churchName" name="churchName" required value="${esc(data.settings.churchName||"GracePoint Church")}"></div><div class="form-actions"><button class="btn btn-primary" type="submit">Save changes</button></div></form></section><section class="panel">${panelHeader("Appearance","Make the workspace comfortable for you")}<div class="toggle-row"><div><b>Dark mode</b><small>Use a darker interface across the dashboard.</small></div><button class="switch" id="darkToggle" role="switch" aria-checked="${data.settings.darkMode}" aria-label="Toggle dark mode"></button></div><div class="toggle-row"><div><b>Collapsible sidebar</b><small>Free up space for your work area.</small></div><button class="btn btn-secondary btn-sm" data-action="toggle-sidebar">Toggle sidebar</button></div></section><section class="panel">${panelHeader("Data & privacy","Understand how this demo stores information")}<div class="inline-note">LocalStorage keeps records in this browser only. It is not encrypted, shared between staff, or suitable as the only database for real church operations.</div><div style="display:flex;gap:8px;flex-wrap:wrap">${btn("Export backup (JSON)","export-all-json","btn-secondary")}${btn("Reset sample data","reset-data","btn-danger")}</div></section><section class="panel">${panelHeader("About GracePoint","Frontend demonstration")}<div class="report-stat"><span>Application</span><b>Church Management Platform</b></div><div class="report-stat"><span>Technology</span><b>HTML · CSS · Vanilla JS</b></div><div class="report-stat"><span>Storage</span><b>Browser LocalStorage</b></div></section></div>`;
  }
  function renderPage() {
    $("#breadcrumb").textContent=pageTitles[currentPage]||"Dashboard";
    $$(".nav-item[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===currentPage));
    document.title=`${pageTitles[currentPage]||"Dashboard"} — GracePoint`;
    const pages={dashboard:dashboardPage,members:membersPage,"add-member":memberFormPage,registrations:registrationsPage,requests:requestsPage,events:eventsPage,attendance:attendancePage,notifications:notificationsPage,reports:reportsPage,settings:settingsPage};
    pageContent.innerHTML=(pages[currentPage]||dashboardPage)();
    if(currentPage==="dashboard"){
      const months=memberTrend(), newJoins=[5,4,3,2,1,0].map(mAgo=>data.members.filter(m=>{const d=new Date(`${m.joiningDate}T00:00:00`),now=new Date();return d.getMonth()===((now.getMonth()-mAgo+12)%12)&&d.getFullYear()===now.getFullYear()-(now.getMonth()-mAgo<0?1:0)}).length);
      requestAnimationFrame(()=>drawLineChart($("#membershipChart"),months,newJoins));
    }
    if(currentPage==="reports") requestAnimationFrame(()=>drawBarChart($("#reportChart"),["Pending","Approved","Rejected"],["Pending","Approved","Rejected"].map(s=>data.registrations.filter(r=>r.status===s).length)));
    if(currentPage==="members"||["registrations","requests","events","attendance"].includes(currentPage)) bindTableControls();
    updateBadges();
  }
  function drawBarChart(canvas, labels, values) {
    if(!canvas)return;const r=canvas.getBoundingClientRect(),dpr=devicePixelRatio||1;canvas.width=Math.max(250,r.width)*dpr;canvas.height=Math.max(160,r.height)*dpr;const c=canvas.getContext("2d");c.scale(dpr,dpr);const w=canvas.width/dpr,h=canvas.height/dpr,p=30,gap=22,bw=(w-p*2-gap*(labels.length-1))/labels.length,max=Math.max(1,...values);
    c.font="10px DM Sans";labels.forEach((l,i)=>{const x=p+i*(bw+gap),bh=(h-55)*values[i]/max;c.fillStyle=["#c89e52","#6c8bc3","#d77c75"][i];c.fillRect(x,h-35-bh,bw,bh);c.fillStyle="#8e98a5";c.textAlign="center";c.fillText(l,x+bw/2,h-15);c.fillStyle="#526074";c.fillText(values[i],x+bw/2,h-41-bh);});
  }
  function bindTableControls(){
    const search=$("#tableSearch"),filter=$("#tableFilter");
    if(search)search.addEventListener("input",()=>{tableQuery=search.value;refreshTableBody();});
    if(filter){filter.value=tableFilter;filter.addEventListener("change",()=>{tableFilter=filter.value;refreshTableBody();});}
  }
  function refreshTableBody(){
    const body=$("#tableBody");if(!body)return;
    const renderers={members:membersTable,registrations:registrationsTable,requests:requestsTable,events:eventsTable};
    if(currentPage==="attendance"){renderPage();return;}
    body.innerHTML=(renderers[currentPage]||(()=>emptyState("No records","No records found.")) )();
    const search=$("#tableSearch"),filter=$("#tableFilter");if(search){search.value=tableQuery;search.addEventListener("input",()=>{tableQuery=search.value;refreshTableBody()});}if(filter){filter.value=tableFilter;filter.addEventListener("change",()=>{tableFilter=filter.value;refreshTableBody()});}
  }
  function navigate(page) {
    if(!pageTitles[page])return;currentPage=page;tableQuery="";tableFilter="All";$("#sidebar").classList.remove("mobile-open");closeDropdown();renderPage();window.scrollTo({top:0,behavior:"smooth"});
  }
  function openModal(title, subtitle, body, onReady) {
    modalReturnFocus=document.activeElement;
    modalRoot.innerHTML=`<div class="modal-backdrop" data-close-modal><section class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-header"><div><h2>${esc(title)}</h2><p>${esc(subtitle||"")}</p></div><button class="modal-close" data-close-modal aria-label="Close dialog">×</button></div><div class="modal-body">${body}</div></section></div>`;
    const backdrop=$(".modal-backdrop",modalRoot);backdrop.addEventListener("click",e=>{if(e.target===backdrop||e.target.closest("[data-close-modal]"))closeModal();});
    document.addEventListener("keydown",modalKeyHandler);if(onReady)onReady();const first=$("input,select,textarea,button",modalRoot);if(first)first.focus();
  }
  function modalKeyHandler(e){if(e.key==="Escape")closeModal();}
  function closeModal(){modalRoot.innerHTML="";document.removeEventListener("keydown",modalKeyHandler);if(modalReturnFocus?.focus)modalReturnFocus.focus();}
  function modalForm(fields, submitLabel="Save") {
    return `<form id="modalForm" novalidate><div class="form-grid">${fields}</div><div class="form-actions"><button type="button" class="btn btn-secondary" data-close-modal>Cancel</button><button type="submit" class="btn btn-primary">${submitLabel}</button></div></form>`;
  }
  function selectField(label,name,options,value="",required=true) {return `<div class="form-field"><label for="modal-${name}">${label}${required?" *":""}</label><select class="form-control" id="modal-${name}" name="${name}" ${required?"required":""}>${options.map(o=>`<option value="${esc(o)}" ${o===value?"selected":""}>${esc(o)}</option>`).join("")}</select></div>`;}
  function textField(label,name,type,value="",required=false,full=false,placeholder="") {return `<div class="form-field ${full?"full":""}"><label for="modal-${name}">${label}${required?" *":""}</label><input class="form-control" id="modal-${name}" name="${name}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${required?"required":""}></div>`;}
  function textareaField(label,name,value="",full=true) {return `<div class="form-field ${full?"full":""}"><label for="modal-${name}">${label}</label><textarea class="form-control" id="modal-${name}" name="${name}" rows="3">${esc(value)}</textarea></div>`;}
  function handleModalSubmit(form, callback) {
    form.addEventListener("submit",e=>{e.preventDefault();if(!form.reportValidity())return;const obj=Object.fromEntries(new FormData(form).entries());callback(obj);});
  }
  function memberModal(id=null) {
    const m=id?data.members.find(x=>x.id===id):null;
    openModal(m?"Edit member":"Add member",m?"Update member information.":"Create a member profile.",modalForm(`${textField("Full name","name","text",m?.name||"",true)}${textField("Phone","phone","tel",m?.phone||"",true)}${textField("Email","email","email",m?.email||"")}${textField("Joining date","joiningDate","date",m?.joiningDate||dateOffset(0),true)}${textField("Address","address","text",m?.address||"",false,true)}${selectField("Status","status",["Active","Inactive"],m?.status||"Active")}`),()=>handleModalSubmit($("#modalForm"),v=>{
      if(data.members.some(x=>x.id!==id&&x.email&&v.email&&x.email.toLowerCase()===v.email.toLowerCase()))return toast("A member with that email already exists.","error");
      if(m)Object.assign(m,v);else data.members.unshift({id:uid("m"),...v});
      save();if(!m)addNotification("New member added",`${v.name} was added to the member directory.`,"member");closeModal();renderPage();toast(m?"Member updated":"Member added successfully");
    }));
  }
  function registrationModal() {
    openModal("New registration","Record a membership or program application.",modalForm(`${textField("Applicant name","name","text","",true)}${textField("Email","email","email","",true)}${textField("Phone","phone","tel","",false)}${selectField("Registration type","type",["Membership","Baptism","Youth Fellowship","Volunteer","Other"],"Membership")}${selectField("Status","status",["Pending","Approved","Rejected"],"Pending")}${textField("Submission date","date","date",dateOffset(0),true)}`),()=>handleModalSubmit($("#modalForm"),v=>{
      if(data.registrations.some(r=>r.email.toLowerCase()===v.email.toLowerCase()&&r.type===v.type&&r.status==="Pending"))return toast("A similar pending registration already exists.","error");
      data.registrations.unshift({id:uid("r"),...v});save();addNotification("New registration",`${v.name} submitted a ${v.type.toLowerCase()} registration.`,"registration");closeModal();renderPage();toast("Registration saved");
    }));
  }
  function requestModal() {
    openModal("Add church request","Record a request submitted by a member.",modalForm(`${textField("Requester name","name","text","",true)}${selectField("Category","category",["Prayer","Pastoral meeting","Community support","Facility use","Counselling","Other"],"Prayer")}${textField("Subject","subject","text","Short summary",true,true)}${textField("Submitted date","date","date",dateOffset(0),true)}${selectField("Status","status",["Pending","In Review","Approved","Rejected","Completed"],"Pending")}${textareaField("Description","description","")}`),()=>handleModalSubmit($("#modalForm"),v=>{
      data.requests.unshift({id:uid("q"),...v});save();addNotification("New church request",`${v.name} submitted: ${v.subject}.`,"request");closeModal();renderPage();toast("Request saved");
    }));
  }
  function eventModal(id=null) {
    const e=id?data.events.find(x=>x.id===id):null;
    openModal(e?"Edit event":"Create an event",e?"Update event details.":"Add an event to your church calendar.",modalForm(`${textField("Event title","title","text",e?.title||"",true,true)}${textField("Event date","date","date",e?.date||dateOffset(1),true)}${textField("Time","time","time",e?.time||"10:00",true)}${textField("Venue","venue","text",e?.venue||"",true)}${textField("Registration deadline","deadline","date",e?.deadline||dateOffset(0),false)}${textareaField("Description","description",e?.description||"")}`),()=>handleModalSubmit($("#modalForm"),v=>{
      if(e)Object.assign(e,v);else data.events.unshift({id:uid("e"),...v,participants:[]});
      save();if(!e)addNotification("New event created",`${v.title} has been added to the calendar.`,"event");closeModal();renderPage();toast(e?"Event updated":"Event created");
    }));
  }
  function attendanceModal() {
    if(!data.members.length)return toast("Add a member before recording attendance.","error");
    if(!data.events.length)return toast("Create an event before recording attendance.","error");
    openModal("Record attendance","Mark a member present or absent for an event.",modalForm(`${selectField("Member","memberId",data.members.map(m=>m.id),data.members[0].id).replace(/>[^<]*<\/option>/g,"")}${selectField("Event","eventId",data.events.map(e=>e.id),data.events[0].id)}${textField("Attendance date","date","date",dateOffset(0),true)}${selectField("Attendance status","present",["true","false"],"true").replace(">true</option>",">Present</option>").replace(">false</option>",">Absent</option>")}`),()=>{
      const form=$("#modalForm");const memberSel=$('[name="memberId"]',form);memberSel.innerHTML=data.members.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join("");const eventSel=$('[name="eventId"]',form);eventSel.innerHTML=data.events.map(e=>`<option value="${e.id}">${esc(e.title)}</option>`).join("");
      handleModalSubmit(form,v=>{if(data.attendance.some(a=>a.memberId===v.memberId&&a.eventId===v.eventId&&a.date===v.date))return toast("Attendance is already recorded for this member and event date.","error");data.attendance.unshift({id:uid("a"),...v,present:v.present==="true"});save();closeModal();renderPage();toast("Attendance recorded");});
    });
  }
  function viewDetails(title, items, description="Record details") {
    openModal(title,description,`<div class="detail-grid">${items.map(([k,v])=>`<div class="detail-item"><small>${esc(k)}</small><b>${v===null||v===undefined||v===""?"—":v}</b></div>`).join("")}</div><div class="form-actions"><button class="btn btn-secondary" data-close-modal>Close</button></div>`);
  }
  function deleteConfirm(type,id,label,callback) {
    openModal(`Delete ${type}?`,"This action cannot be undone.",`<p style="font-size:12px;color:#657184;line-height:1.7">Are you sure you want to delete <b>${esc(label)}</b>? The record will be removed from this browser’s stored data.</p><div class="form-actions"><button class="btn btn-secondary" data-close-modal>Cancel</button><button class="btn btn-danger" id="confirmDelete">Delete permanently</button></div>`,()=>$("#confirmDelete").addEventListener("click",()=>{callback();closeModal();renderPage();toast(`${type} deleted`);}));
  }
  function updateRequestModal(id) {
    const r=data.requests.find(x=>x.id===id);if(!r)return;
    openModal("Update request status",r.subject,modalForm(`${selectField("Status","status",["Pending","In Review","Approved","Rejected","Completed"],r.status)}`),()=>handleModalSubmit($("#modalForm"),v=>{r.status=v.status;save();closeModal();renderPage();toast("Request status updated");}));
  }
  function viewRegistration(id){const r=data.registrations.find(x=>x.id===id);if(r)viewDetails(r.name,[["Email",esc(r.email)],["Phone",esc(r.phone)],["Type",esc(r.type)],["Submitted",fmtDate(r.date)],["Status",statusPill(r.status)]],"Registration details");}
  function viewRequest(id){const r=data.requests.find(x=>x.id===id);if(r)viewDetails(r.subject,[["Requester",esc(r.name)],["Category",esc(r.category)],["Submitted",fmtDate(r.date)],["Status",statusPill(r.status)],["Description",esc(r.description)]],"Church request");}
  function viewEvent(id){const e=data.events.find(x=>x.id===id);if(e)viewDetails(e.title,[["Date",fmtDate(e.date)],["Time",esc(e.time)],["Venue",esc(e.venue)],["Deadline",fmtDate(e.deadline)],["Participants",String(e.participants.length)],["Description",esc(e.description)],["Registered names",esc(e.participants.join(", ")||"No participants yet")]],"Event details and participation");}
  function exportCSV(key) {
    const records=data[key]||[];if(!records.length)return toast("There are no records to export.","error");
    const cols=[...new Set(records.flatMap(o=>Object.keys(o)))];
    const csv=[cols.map(csvCell).join(","),...records.map(o=>cols.map(k=>csvCell(Array.isArray(o[k])?o[k].join("; "):o[k])).join(","))].join("\r\n");
    downloadBlob(csv,`${key}-${dateOffset(0)}.csv`,"text/csv;charset=utf-8;");toast(`${key[0].toUpperCase()+key.slice(1)} CSV exported`);
  }
  function csvCell(value){const s=String(value??"");return `"${s.replace(/"/g,'""')}"`;}
  function downloadBlob(content,name,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);}
  function closeDropdown(){const d=$("#activeDropdown");if(d)d.remove();}
  function showDropdown(kind) {
    closeDropdown();const box=document.createElement("div");box.id="activeDropdown";box.className="dropdown-menu";
    if(kind==="notifications"){
      const unread=data.notifications.filter(n=>!n.read).length, items=data.notifications.slice(0,4);
      box.innerHTML=`<div class="dropdown-title">Notifications <span>${unread} unread</span></div>${items.length?items.map(n=>`<button class="dropdown-item" data-action="dropdown-read" data-id="${n.id}">${esc(n.title)}${n.read?"":' <b>•</b>'}<small>${esc(n.message)}</small></button>`).join(""):`<div class="dropdown-item">No notifications yet</div>`}<div class="dropdown-footer"><button data-page="notifications">View all notifications →</button></div>`;
    } else {
      box.innerHTML=`<div class="dropdown-title">Profile & workspace</div><button class="dropdown-item" data-page="settings">Workspace settings<small>Preferences and data controls</small></button><button class="dropdown-item" data-action="toggle-theme">Toggle dark mode<small>Switch appearance</small></button><button class="dropdown-item" data-action="export-all-json">Export backup<small>Download your local data</small></button>`;
    }
    document.body.append(box);setTimeout(()=>document.addEventListener("click",function outside(e){if(!box.contains(e.target)&&!e.target.closest("#topNotifications")&&!e.target.closest("#topProfile")&&!e.target.closest("#profileMenu")){box.remove();document.removeEventListener("click",outside);}}),0);
  }
  function toggleTheme(){data.settings.darkMode=!data.settings.darkMode;document.body.classList.toggle("dark-mode",data.settings.darkMode);save();renderPage();}
  function exportAllJSON(){downloadBlob(JSON.stringify(data,null,2),`gracepoint-backup-${dateOffset(0)}.json`,"application/json");toast("Backup exported");}
  function resetData(){
    openModal("Reset all demo data?","This replaces the current records with the original sample dataset.",`<p style="font-size:12px;color:#657184;line-height:1.7">This will erase changes stored in this browser for this application. Export a backup first if you need to keep your records.</p><div class="form-actions"><button class="btn btn-secondary" data-close-modal>Cancel</button><button class="btn btn-danger" id="resetConfirm">Reset sample data</button></div>`,()=>$("#resetConfirm").addEventListener("click",()=>{data=defaultData();save();document.body.classList.toggle("dark-mode",data.settings.darkMode);closeModal();navigate("dashboard");toast("Sample data restored");}));
  }

  // One delegated click handler keeps dynamic pages and tables interactive.
  document.addEventListener("click",e=>{
    const pageButton=e.target.closest("[data-page]");if(pageButton){e.preventDefault();navigate(pageButton.dataset.page);return;}
    const actionButton=e.target.closest("[data-action]");if(!actionButton)return;
    const {action,id}=actionButton.dataset;
    switch(action){
      case "go-add-member":navigate("add-member");break;
      case "go-registrations":navigate("registrations");break;
      case "go-requests":navigate("requests");break;
      case "new-event":eventModal();break;
      case "new-registration":registrationModal();break;
      case "new-request":requestModal();break;
      case "new-attendance":attendanceModal();break;
      case "edit-member":memberModal(id);break;
      case "view-member":{const m=data.members.find(x=>x.id===id);if(m)viewDetails(m.name,[["Email",esc(m.email)],["Phone",esc(m.phone)],["Address",esc(m.address)],["Joined",fmtDate(m.joiningDate)],["Status",statusPill(m.status)]],"Member profile");break;}
      case "delete-member":{const m=data.members.find(x=>x.id===id);if(m)deleteConfirm("member",id,m.name,()=>{data.members=data.members.filter(x=>x.id!==id);data.attendance=data.attendance.filter(a=>a.memberId!==id);save();});break;}
      case "approve-registration":{const r=data.registrations.find(x=>x.id===id);if(r){r.status="Approved";save();addNotification("Registration approved",`${r.name}'s registration was approved.`,"registration");renderPage();toast("Registration approved");}break;}
      case "reject-registration":{const r=data.registrations.find(x=>x.id===id);if(r){r.status="Rejected";save();renderPage();toast("Registration rejected");}break;}
      case "view-registration":viewRegistration(id);break;
      case "edit-registration":{const r=data.registrations.find(x=>x.id===id);if(r)openModal("Edit registration","Update the applicant’s registration.",modalForm(`${textField("Applicant name","name","text",r.name,true)}${textField("Email","email","email",r.email,true)}${textField("Phone","phone","tel",r.phone||"")}${selectField("Type","type",["Membership","Baptism","Youth Fellowship","Volunteer","Other"],r.type)}${selectField("Status","status",["Pending","Approved","Rejected"],r.status)}${textField("Date","date","date",r.date,true)}`),()=>handleModalSubmit($("#modalForm"),v=>{Object.assign(r,v);save();closeModal();renderPage();toast("Registration updated");}));break;}
      case "update-request":updateRequestModal(id);break;
      case "view-request":viewRequest(id);break;
      case "delete-request":{const r=data.requests.find(x=>x.id===id);if(r)deleteConfirm("request",id,r.subject,()=>{data.requests=data.requests.filter(x=>x.id!==id);save();});break;}
      case "edit-event":eventModal(id);break;
      case "view-event":viewEvent(id);break;
      case "delete-event":{const ev=data.events.find(x=>x.id===id);if(ev)deleteConfirm("event",id,ev.title,()=>{data.events=data.events.filter(x=>x.id!==id);data.attendance=data.attendance.filter(a=>a.eventId!==id);save();});break;}
      case "toggle-attendance":{const a=data.attendance.find(x=>x.id===id);if(a){a.present=!a.present;save();renderPage();toast("Attendance updated");}break;}
      case "delete-attendance":deleteConfirm("attendance record",id,"this attendance record",()=>{data.attendance=data.attendance.filter(x=>x.id!==id);save();});break;
      case "read-notification":case "dropdown-read":{const n=data.notifications.find(x=>x.id===id);if(n)n.read=true;save();closeDropdown();if(currentPage==="notifications")renderPage();else updateBadges();break;}
      case "mark-all-read":data.notifications.forEach(n=>n.read=true);save();renderPage();toast("All notifications marked as read");break;
      case "export-current":{const map={members:"members",registrations:"registrations",requests:"requests",events:"events",attendance:"attendance"};exportCSV(map[currentPage]||"members");break;}
      case "export-all":case "export-all-json":exportAllJSON();break;
      case "export-members":exportCSV("members");break;case "export-registrations":exportCSV("registrations");break;case "export-requests":exportCSV("requests");break;case "export-events":exportCSV("events");break;
      case "toggle-theme":toggleTheme();closeDropdown();break;
      case "toggle-sidebar":document.body.classList.toggle("sidebar-collapsed");break;
      case "reset-data":resetData();break;
    }
  });
  $("#memberForm")?.addEventListener("submit",()=>{}); // Main-page form is bound after navigation below.
  document.addEventListener("submit",e=>{
    if(e.target.id==="memberForm"){
      e.preventDefault();const form=e.target;if(!form.reportValidity())return;const v=Object.fromEntries(new FormData(form).entries());
      if(data.members.some(m=>m.email&&v.email&&m.email.toLowerCase()===v.email.toLowerCase())){toast("A member with that email already exists.","error");return;}
      data.members.unshift({id:uid("m"),...v});save();addNotification("New member added",`${v.name} was added to the member directory.`,"member");toast("Member added successfully");navigate("members");
    }
    if(e.target.id==="settingsForm"){e.preventDefault();data.settings.churchName=new FormData(e.target).get("churchName").trim()||"GracePoint Church";save();toast("Workspace settings saved");}
  });
  $("#collapseSidebar").addEventListener("click",()=>document.body.classList.toggle("sidebar-collapsed"));
  $("#mobileMenu").addEventListener("click",()=>$("#sidebar").classList.toggle("mobile-open"));
  $("#topNotifications").addEventListener("click",e=>{e.stopPropagation();showDropdown("notifications");});
  $("#topProfile").addEventListener("click",e=>{e.stopPropagation();showDropdown("profile");});
  $("#profileMenu").addEventListener("click",e=>{e.stopPropagation();showDropdown("profile");});
  $("#globalSearch").addEventListener("input",e=>{
    const q=e.target.value.trim().toLowerCase();if(!q)return;
    const match=data.members.some(m=>`${m.name} ${m.email} ${m.phone}`.toLowerCase().includes(q));
    if(match&&currentPage!=="members"){navigate("members");$("#tableSearch").value=q;tableQuery=q;refreshTableBody();}
  });
  $("#globalSearch").addEventListener("keydown",e=>{if(e.key==="Escape"){e.target.value="";}if(e.key==="Enter"){const q=e.target.value.trim();if(q){navigate("members");$("#tableSearch").value=q;tableQuery=q;refreshTableBody();}}});
  document.addEventListener("click",e=>{if(e.target.id==="darkToggle")toggleTheme();});
  window.addEventListener("resize",()=>{if(currentPage==="dashboard"){const months=memberTrend();requestAnimationFrame(()=>drawLineChart($("#membershipChart"),months,months.map((v,i)=>i?Math.max(0,v-(months[i-1]||0)):v)));}});
  document.body.classList.toggle("dark-mode",Boolean(data.settings.darkMode));
  renderPage();
})();
