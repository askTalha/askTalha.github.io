const S = window.SITE;
const $ = (q) => document.querySelector(q);
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const el = (tag, attrs = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), attrs);
  n.append(...kids);
  return n;
};
const watch = (id, attrs, ...kids) =>
  el("a", { href: `https://www.youtube.com/watch?v=${id}`, target: "_blank", rel: "noopener", ...attrs }, ...kids);
const clip = (file) =>
  el("video", { src: `media/${file}.mp4`, poster: `media/${file}.jpg`, muted: true, loop: true, playsInline: true, preload: "none" });

document.querySelectorAll("[data-link]").forEach((a) => Object.assign(a, { href: S[a.dataset.link], target: "_blank", rel: "noopener" }));
if (S.email) Object.assign($("#mail"), { href: `mailto:${S.email}`, hidden: false });
$("#year").textContent = new Date().getFullYear();

// message form: sends to the owner's Google script, which mails them and auto-replies to the sender
const form = $("#form"), note = $("#status");
form.hidden = !S.contactEndpoint && !["localhost", "127.0.0.1", ""].includes(location.hostname);
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!S.contactEndpoint) return (note.textContent = "Preview only: the form isn't connected to email yet.");
  const button = form.querySelector("button");
  button.disabled = true;
  note.textContent = "Sending…";
  try {
    const res = await fetch(S.contactEndpoint, { method: "POST", body: new URLSearchParams(new FormData(form)) });
    if (!(await res.json()).ok) throw new Error();
    form.reset();
    note.textContent = "Sent. Check your inbox for a confirmation.";
  } catch {
    note.textContent = "That didn't go through. Please try later, or message me on LinkedIn.";
  }
  button.disabled = false;
});

// cards
const tile = (cls) => ([file, id, title, tag]) => {
  const v = clip(file);
  const a = watch(id, { className: `${cls} reveal` }, el("div", { className: "frame" }, v), el("small", { textContent: tag }), el("h3", { textContent: title }));
  const play = () => v.play().catch(() => {});
  a.addEventListener("pointerenter", play);
  a.addEventListener("focus", play);
  a.addEventListener("pointerleave", () => v.pause());
  a.addEventListener("blur", () => v.pause());
  return a;
};
$("#shorts").append(...S.shorts.map(tile("shot")));
$("#filmList").append(...S.films.map(tile("film")));
$("#pages").append(...S.pages.map((p) =>
  el("article", { className: "card project" }, el("b", { textContent: p.tag }), el("h3", { textContent: p.name }), el("p", { textContent: p.about }),
    el("div", { className: "links" }, ...p.links.map(([text, href]) => el("a", { textContent: text, href, target: "_blank", rel: "noopener" }))))));

// 3D ring of videos in the hero; drag to spin
const ring = $("#ring"), stage = $("#stage");
const picks = S.shorts.slice(0, 7);
const step = 360 / picks.length;
const faces = picks.map(([file, id, title]) => {
  const v = clip(file);
  const a = watch(id, { title, draggable: false }, v);
  ring.append(a);
  return [a, v];
});
const place = () => {
  const r = Math.round((ring.offsetWidth / 2 + 14) / Math.tan(Math.PI / picks.length));
  faces.forEach(([a], i) => (a.style.transform = `rotateY(${i * step}deg) translateZ(${r}px)`));
  ring.dataset.r = r;
};
let angle = 0, speed = 0.12, drag = null, moved = 0;
stage.addEventListener("pointerdown", (e) => { drag = e.clientX; moved = 0; });
addEventListener("pointerup", () => (drag = null));
addEventListener("pointermove", (e) => {
  if (drag === null) return;
  const d = e.clientX - drag;
  moved += Math.abs(d);
  drag = e.clientX;
  angle += d * 0.3;
  speed = d * 0.05 || speed;
});
stage.addEventListener("click", (e) => moved > 8 && e.preventDefault(), true);
let visible = true;
new IntersectionObserver(([x]) => {
  visible = x.isIntersecting;
  faces.forEach(([, v]) => (visible && !still ? v.play().catch(() => {}) : v.pause()));
}).observe(stage);

// pointer glow and card tilt
addEventListener("pointermove", (e) => ($("#glow").style.transform = `translate(${e.clientX}px,${e.clientY}px)`));
document.querySelectorAll(".tilt").forEach((c) => {
  c.addEventListener("pointermove", (e) => {
    if (still) return;
    const r = c.getBoundingClientRect();
    c.style.transform = `perspective(900px) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 9}deg) rotateX(${(0.5 - (e.clientY - r.top) / r.height) * 9}deg)`;
  });
  c.addEventListener("pointerleave", () => (c.style.transform = ""));
});

// reveal on scroll
const seen = new IntersectionObserver((list) => list.forEach((x) => x.isIntersecting && (x.target.classList.add("in"), seen.unobserve(x.target))), { threshold: 0.1 });
document.querySelectorAll(".block h2, .card, .line li").forEach((n) => n.classList.add("reveal"));
document.querySelectorAll(".reveal").forEach((n) => seen.observe(n));

// flowing light behind the page (WebGL)
const sky = $("#sky");
const gl = sky.getContext("webgl", { antialias: false });
let draw = () => {};
if (gl) {
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const p = gl.createProgram();
  gl.attachShader(p, make(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, `precision mediump float;uniform vec2 r;uniform float t;
    void main(){
      vec2 u=(gl_FragCoord.xy*2.-r)/r.y;
      vec3 c=vec3(.026,.026,.038);
      for(float i=1.;i<5.;i++){
        float y=sin(u.x*(.7+i*.23)+t*(.12+i*.03)+i*2.)*.32+sin(u.x*2.1-t*.09+i)*.12+(i-2.5)*.22;
        float g=.006/(abs(u.y-y)+.03);
        c+=g*mix(vec3(.85,.66,.34),vec3(.2,.45,.62),fract(i*.37))*(.55+.45*sin(u.x+i+t*.2));
      }
      gl_FragColor=vec4(c,1.);
    }`));
  gl.linkProgram(p);
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ur = gl.getUniformLocation(p, "r"), ut = gl.getUniformLocation(p, "t");
  draw = (time) => {
    gl.viewport(0, 0, sky.width, sky.height);
    gl.uniform2f(ur, sky.width, sky.height);
    gl.uniform1f(ut, time / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
const size = () => {
  sky.width = innerWidth * 0.7;
  sky.height = innerHeight * 0.7;
  place();
  draw(0);
};
addEventListener("resize", size);
size();

const frame = (time) => {
  if (!still) {
    draw(time);
    if (visible && drag === null) { angle += speed; speed += (0.12 - speed) * 0.02; }
  }
  ring.style.transform = `translateZ(${-ring.dataset.r}px) rotateX(-4deg) rotateY(${angle}deg)`;
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
