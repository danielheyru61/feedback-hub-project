 function setActiveNav() {
  const path = window.location.pathname;
  document.querySelectorAll(".navbar-links a").forEach(link => {
    link.classList.remove("active");
    const href = link.getAttribute("href");
    if ((path === "/" && href === "/") || (path !== "/" && href !== "/" && path.startsWith(href)))
      link.classList.add("active");
  });
}

function initNavToggle() {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".navbar-links");
  if (!toggle || !links) return;
  toggle.addEventListener("click", () => links.classList.toggle("open"));
  document.addEventListener("click", e => { if (!toggle.contains(e.target) && !links.contains(e.target)) links.classList.remove("open"); });
}

function showToast(message, type = "success") {
  let toast = document.getElementById("toast");
  if (!toast) { toast = document.createElement("div"); toast.id = "toast"; toast.className = "toast"; document.body.appendChild(toast); }
  toast.textContent = message;
  toast.className = `toast toast-${type} show`;
  setTimeout(() => toast.classList.remove("show"), 3000);
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

function getUser() { try { return JSON.parse(localStorage.getItem("fh_user") || "{}"); } catch { return {}; } }
function setUser(name, grade) { localStorage.setItem("fh_user", JSON.stringify({ name, grade })); }
function escHtml(str) { return String(str||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function showError(id, msg) { const el=document.getElementById(id); if(el){el.textContent=msg;el.classList.add("visible");} }
function clearErrors() { document.querySelectorAll(".form-error").forEach(el=>{el.textContent="";el.classList.remove("visible");}); }

document.addEventListener("DOMContentLoaded", () => { setActiveNav(); initNavToggle(); });

/* SIGN-IN */
function initSignIn() {
  const form = document.getElementById("signin-form");
  if (!form) return;
  const user = getUser();
  if (user.name) document.getElementById("name").value = user.name;
  if (user.grade) document.getElementById("grade").value = user.grade;
  form.addEventListener("submit", e => {
    e.preventDefault();
    const name = document.getElementById("name").value.trim();
    const grade = document.getElementById("grade").value;
    if (!name || !grade) return;
    setUser(name, grade);
    window.location.href = "/home";
  });
}

/* HOME */
async function initHome() {
  const welcomeEl = document.getElementById("welcome-name");
  if (!welcomeEl) return;
  welcomeEl.textContent = getUser().name || "Student";
  try {
    const stats = await fetch("/api/feedback/stats").then(r => r.json());
    document.getElementById("stat-total").textContent = stats.total ?? 0;
    document.getElementById("stat-recent").textContent = stats.recentCount ?? 0;
    document.getElementById("stat-topic").textContent = stats.topCategory || "None";
  } catch {}
  const grid = document.getElementById("feedback-grid");
  try {
    const list = await fetch("/api/feedback").then(r => r.json());
    if (!list.length) { grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><p>It is quiet here. Be the first to share.</p></div>`; return; }
    grid.innerHTML = list.map(item => `
      <div class="feedback-card">
        <div class="feedback-card-header">
          <div><div class="feedback-card-name">${escHtml(item.name)}</div><div class="feedback-card-grade">${escHtml(item.grade)}</div></div>
          ${item.category ? `<span class="tag">${escHtml(item.category)}</span>` : ""}
        </div>
        <p class="feedback-card-message">${escHtml(item.message)}</p>
        <div class="feedback-card-date">${formatDate(item.createdAt)}</div>
      </div>`).join("");
  } catch { grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><p>Could not load feedback.</p></div>`; }
}

/* ADD FEEDBACK */
function initAddFeedback() {
  const form = document.getElementById("add-form");
  if (!form) return;
  const user = getUser();
  if (user.name) document.getElementById("name").value = user.name;
  if (user.grade) document.getElementById("grade").value = user.grade;
  form.addEventListener("submit", async e => {
    e.preventDefault(); clearErrors();
    const name = document.getElementById("name").value.trim();
    const grade = document.getElementById("grade").value.trim();
    const message = document.getElementById("message").value.trim();
    const category = document.getElementById("category").value || null;
    let valid = true;
    if (!name) { showError("name-error","Name is required."); valid=false; }
    if (!grade) { showError("grade-error","Grade is required."); valid=false; }
    if (message.length < 5) { showError("message-error","Message must be at least 5 characters."); valid=false; }
    if (!valid) return;
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true; btn.textContent = "Submitting...";
    try {
      const res = await fetch("/api/feedback",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,grade,message,category})});
      if (!res.ok) throw new Error();
      showToast("Feedback submitted successfully!");
      setTimeout(() => window.location.href="/home", 1200);
    } catch { showToast("Failed to submit. Please try again.","error"); btn.disabled=false; btn.textContent="Submit Feedback"; }
  });
}

/* RATING */
let selectedScore = 0;
const starLabels = ["","Poor","Fair","Good","Very Good","Excellent"];

function initRating() {
  const form = document.getElementById("rating-form");
  if (!form) return;
  const user = getUser();
  if (user.name) document.getElementById("name").value = user.name;
  if (user.grade) document.getElementById("grade").value = user.grade;
  const stars = document.querySelectorAll(".star-btn");
  const labelEl = document.getElementById("star-label");
  stars.forEach(star => {
    const val = parseInt(star.dataset.value);
    star.addEventListener("mouseenter", () => { updateStars(val); if(labelEl) labelEl.textContent=starLabels[val]; });
    star.addEventListener("mouseleave", () => { updateStars(selectedScore); if(labelEl) labelEl.textContent=selectedScore?starLabels[selectedScore]:"Select a rating"; });
    star.addEventListener("click", () => { selectedScore=val; updateStars(selectedScore); if(labelEl) labelEl.textContent=starLabels[selectedScore]; });
  });
  loadRatingsSummary();
  loadRecentRatings();
  form.addEventListener("submit", async e => {
    e.preventDefault(); clearErrors();
    const name = document.getElementById("name").value.trim();
    const grade = document.getElementById("grade").value.trim();
    const comment = document.getElementById("comment").value.trim();
    let valid = true;
    if (!name) { showError("name-error","Name is required."); valid=false; }
    if (!grade) { showError("grade-error","Grade is required."); valid=false; }
    if (!selectedScore) { showError("score-error","Please select a rating."); valid=false; }
    if (!valid) return;
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled=true; btn.textContent="Submitting...";
    try {
      const res = await fetch("/api/ratings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,grade,score:selectedScore,comment:comment||null})});
      if (!res.ok) throw new Error();
      showToast("Rating submitted!");
      setTimeout(() => window.location.href="/home", 1200);
    } catch { showToast("Failed to submit rating.","error"); btn.disabled=false; btn.textContent="Submit Rating"; }
  });
}

function updateStars(count) {
  document.querySelectorAll(".star-btn").forEach(s => s.classList.toggle("active", parseInt(s.dataset.value) <= count));
}

async function loadRatingsSummary() {
  const panel = document.getElementById("summary-panel");
  if (!panel) return;
  try {
    const data = await fetch("/api/ratings/summary").then(r => r.json());
    panel.querySelector(".summary-avg-number").textContent = data.average.toFixed(1);
    panel.querySelector(".summary-stars").innerHTML = [1,2,3,4,5].map(s=>`<span style="color:${s<=Math.round(data.average)?"var(--star-on)":"var(--star-off)"}">&#9733;</span>`).join("");
    panel.querySelector(".summary-total").textContent = `Based on ${data.total} review${data.total!==1?"s":""}`;
    if (data.total > 0) {
      panel.querySelector(".dist-rows").innerHTML = [5,4,3,2,1].map(score => {
        const count = data.distribution[score] || 0;
        const pct = data.total > 0 ? (count/data.total)*100 : 0;
        return `<div class="dist-row"><div class="dist-label">${score} &#9733;</div><div class="dist-bar-wrap"><div class="dist-bar" style="width:${pct}%"></div></div><div class="dist-count">${count}</div></div>`;
      }).join("");
    }
  } catch {}
}

async function loadRecentRatings() {
  const container = document.getElementById("recent-ratings");
  if (!container) return;
  try {
    const list = await fetch("/api/ratings").then(r => r.json());
    if (!list.length) { container.innerHTML=`<div class="empty-state"><p>No ratings yet. Be the first!</p></div>`; return; }
    container.innerHTML = list.slice(0,5).map(r=>`
      <div class="rating-item">
        <div>${[1,2,3,4,5].map(s=>`<span style="color:${s<=r.score?"var(--star-on)":"var(--star-off)"}">&#9733;</span>`).join("")}</div>
        <div><div class="rating-name">${escHtml(r.name)} <span class="text-muted">(${escHtml(r.grade)})</span></div>
        ${r.comment?`<div class="rating-comment">${escHtml(r.comment)}</div>`:""}
        <div class="rating-date">${formatDate(r.createdAt)}</div></div>
      </div>`).join("");
  } catch { container.innerHTML=`<div class="empty-state"><p>Could not load ratings.</p></div>`; }
}