const menu = document.querySelector("#menu");
const nav = document.querySelector("#nav");
function toggleMenu(open) {
  nav.classList.toggle("open",open);
  menu.setAttribute("aria-expanded",String(open));
  menu.setAttribute("aria-label",open ? "Close navigation" : "Open navigation");
}
menu.addEventListener("click", () => toggleMenu(!nav.classList.contains("open")));
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
matchMedia("(min-width:901px)").addEventListener("change",() => toggleMenu(false));

const links = [...nav.querySelectorAll("a")];
const sections = [...document.querySelectorAll("main > section[id]")];
const header = document.querySelector(".header");
const contact = document.querySelector(".nav-actions a");
const destinations = [...links,contact];
let currentLink;
let hoveredLink;
function moveMarker() {
  const link = nav.querySelector("a:focus-visible") || hoveredLink || currentLink;
  if (!link || link === contact || window.innerWidth <= 900) {
    nav.style.setProperty("--show", "0");
    return;
  }
  nav.style.setProperty("--w", link.offsetWidth + "px");
  nav.style.setProperty("--x", link.offsetLeft + "px");
  nav.style.setProperty("--show", "1");
}
links.forEach((link,index) => {
  link.style.setProperty("--order",index);
  const roller = document.createElement("span");
  roller.className = "nav-roll";
  const face = document.createElement("span");
  face.textContent = link.textContent;
  const next = face.cloneNode(true);
  next.setAttribute("aria-hidden","true");
  roller.append(face,next);
  link.replaceChildren(roller);
  link.addEventListener("pointerenter",event => {
    if (event.pointerType !== "mouse") return;
    hoveredLink = link;
    moveMarker();
  });
});
nav.addEventListener("pointerleave",() => {
  hoveredLink = null;
  moveMarker();
});
nav.addEventListener("focusin",moveMarker);
nav.addEventListener("focusout",() => requestAnimationFrame(moveMarker));
new ResizeObserver(moveMarker).observe(nav);
document.fonts.ready.then(moveMarker);
function syncNavigation() {
  const threshold = header.offsetHeight + window.innerHeight * 0.2;
  const active = sections.filter(section => section.getBoundingClientRect().top <= threshold).pop();
  const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3;
  const id = atEnd ? "contact" : active?.id || "home";
  if (currentLink?.hash === "#" + id) return;
  currentLink = destinations.find(link => link.hash === "#" + id);
  moveMarker();
  for (const link of destinations) {
    if (link.hash === "#" + id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll",syncNavigation,{passive:true});
window.addEventListener("resize",syncNavigation);
window.addEventListener("load",syncNavigation);
syncNavigation();

const filters = document.querySelectorAll("[data-filter]");
const projects = [...document.querySelectorAll(".project")];
filters.forEach(button => {
  button.addEventListener("click", () => {
    const type = button.dataset.filter;
    filters.forEach(other => other.setAttribute("aria-pressed",String(button === other)));
    projects.forEach(project => {
      project.hidden = type !== "all" && !project.dataset.types.split(" ").includes(type);
    });
    const count = projects.filter(project => !project.hidden).length;
    document.querySelector("#project-count").textContent = count + (count === 1 ? " project" : " projects") + " shown";
    syncNavigation();
  });
});

document.querySelectorAll("dialog").forEach(dialog => {
  dialog.querySelector(".dismiss").addEventListener("click",() => dialog.close());
  dialog.addEventListener("click",event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
});
const projectDialog = document.querySelector("#project-dialog");
for (const project of projects) {
  const trigger = project.querySelector(".project-open");
  trigger.addEventListener("click", () => {
    const body = project.querySelector("template").content.cloneNode(true);

    const code = project.querySelector(".code").cloneNode(true);
    code.lastChild.textContent = "View on GitHub";
    projectDialog.querySelector("#project-title").textContent = trigger.textContent;
    projectDialog.querySelector(".case-stack").replaceChildren(project.querySelector(".tags").cloneNode(true));
    projectDialog.querySelector(".case-links").replaceChildren(code);

    projectDialog.querySelector(".case-detail").replaceChildren(body);
    setupExample(projectDialog);
    projectDialog.showModal();
    projectDialog.scrollTop = 0;
  });
}

const proofDialog = document.querySelector("#proof-dialog");
const proofs = [...document.querySelectorAll("[data-proof]")];
const picture = document.querySelector("#proof-image");
const stage = document.querySelector(".proof-stage");
const fit = document.querySelector("#fit");
const smaller = document.querySelector("#smaller");
const larger = document.querySelector("#larger");
let proofIndex = 0;
let scale = 1;
function setZoom(value) {
  scale = Math.min(3,Math.max(1,value));
  fit.textContent = Math.round(scale * 100) + "%";
  smaller.disabled = scale === 1;
  larger.disabled = scale === 3;
  picture.classList.toggle("enlarged",scale > 1);
  if (!picture.naturalWidth || !proofDialog.open) return;
  const ratio = Math.min(stage.clientWidth / picture.naturalWidth,stage.clientHeight / picture.naturalHeight);
  picture.style.width = Math.floor(picture.naturalWidth * ratio * scale) + "px";
  picture.style.height = Math.floor(picture.naturalHeight * ratio * scale) + "px";
  stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
  stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2;
}
function openProof(index) {
  proofIndex = (index + proofs.length) % proofs.length;
  const proof = proofs[proofIndex];
  document.querySelector("#proof-title").textContent = proof.dataset.proof;
  picture.alt = proof.id === "sih" ? "RunTime Terror! project SIH26043. A platform for universities and industry to collaborate on societal challenges." : proof.dataset.proof + " for Mohamed Abbas S";
  picture.src = proof.href;
  if (!proofDialog.open) proofDialog.showModal();
  setZoom(1);
}
proofs.forEach((proof,index) => proof.addEventListener("click",event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openProof(index);
}));
picture.addEventListener("load",() => setZoom(1));
picture.addEventListener("click",() => setZoom(scale === 1 ? 2 : 1));
fit.addEventListener("click",() => setZoom(1));
smaller.addEventListener("click",() => setZoom(scale - .5));
larger.addEventListener("click",() => setZoom(scale + .5));
document.querySelector("#prev").addEventListener("click",() => openProof(proofIndex-1));
document.querySelector("#next").addEventListener("click",() => openProof(proofIndex+1));
proofDialog.addEventListener("keydown",event => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    openProof(proofIndex + (event.key === "ArrowLeft" ? -1 : 1));
  }
  if (event.key === "+" || event.key === "=") setZoom(scale + .5);
  if (event.key === "-") setZoom(scale - .5);
});
window.addEventListener("resize",() => { if (proofDialog.open) setZoom(scale); });

// Only the deployed public site sends analytics. No contact fields are tracked.
if (location.origin === "https://mohamed-abbas-portfolio-kappa.vercel.app") {
  window.va = window.va || function(){(window.vaq = window.vaq || []).push(arguments)};
  const tracker = document.createElement("script");
  tracker.src = "/_vercel/insights/script.js";
  tracker.defer = true;
  document.head.append(tracker);
}

function configureContact(form) {
  const submit = form.querySelector("button");
  const status = form.querySelector("[role=status]");
  const message = form.elements.namedItem("message");
  const id = form.dataset.formId.trim();
  const ready = /^[a-z0-9]{6,20}$/i.test(id) && (location.protocol === "https:" || ["localhost","127.0.0.1","[::1]"].includes(location.hostname));
  const fallback = form.querySelector("[readonly]");
  const count = form.querySelector("small");
  const email = form.elements.namedItem("email");
  if (ready) {
    form.action = "https://formspree.io/f/" + id;
    submit.querySelector("use").setAttribute("href","#mail");
    submit.lastChild.textContent = "Send message";
    email.required = true;
    email.labels[0].firstChild.textContent = "Email";
    form.querySelector(".draft-header span").textContent = "Send me an email through Formspree. I’ll reply to the address below.";
  }
  submit.disabled = false;
  function updateDraft() {
    count.textContent = message.value.length + " / " + message.maxLength;
    message.setCustomValidity("");
    status.textContent = "";
    fallback.hidden = true;
    delete status.dataset.state;
  }
  updateDraft();
  form.addEventListener("input",updateDraft);
  form.addEventListener("submit",async event=>{
    if (form.elements.namedItem("_gotcha").value || submit.disabled) {
      event.preventDefault();
      return;
    }
    if (message.value.trim().length<15){
      event.preventDefault();
      message.setCustomValidity("Please add a little more detail (at least 15 characters).");
      message.reportValidity();
      return;
    }
    if (!ready) {
      event.preventDefault();
      const draft = [message.value.trim(), "", form.elements.namedItem("name").value.trim()];
      if (email.value) draft.push(email.value);
      const text = draft.join("\n");
      fallback.hidden = true;
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = "Copied. Open LinkedIn to paste and send your message.";
      } catch {
        status.textContent = "Copy the selected draft below, then paste it into LinkedIn.";
        fallback.value = text;
        fallback.hidden = false;
        fallback.focus();
        fallback.select();
      }
      return;
    }
    event.preventDefault();
    const data = new FormData(form);
    data.set("message",message.value.trim());
    data.set("name",form.elements.namedItem("name").value.trim());
    data.set("subject","AbbasX portfolio enquiry");
    const fields = [form.elements.namedItem("name"),email,message];
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),15000);
    submit.disabled = true;
    for (const field of fields) field.readOnly = true;
    form.setAttribute("aria-busy","true");
    status.dataset.state = "pending";
    status.textContent = "Sending…";
    try {
      const response = await fetch(form.action,{
        method:"POST",body:data,headers:{Accept:"application/json"},
        signal:controller.signal,redirect:"error"
      });
      if (!response.ok) {
        status.dataset.state = "error";
        status.textContent = response.status === 429
          ? "Too many requests. Please wait a minute before trying again."
          : "Your message wasn’t accepted. Check your details or contact me on LinkedIn.";
        return;
      }
      const result = await response.json();
      if (result.ok === false || result.errors?.length) throw new Error("Submission not confirmed");
      form.reset();
      updateDraft();
      status.dataset.state = "success";
      status.textContent = "Message sent. Thank you for reaching out!";
    } catch {
      status.dataset.state = "error";
      status.textContent = "I couldn’t confirm delivery. Your draft is still here. Try again later or use LinkedIn.";
    } finally {
      clearTimeout(timer);
      submit.disabled = false;
      for (const field of fields) field.readOnly = false;
      form.removeAttribute("aria-busy");
    }
  });
}
configureContact(document.querySelector("#message-form"));

// Small, local examples illustrate the design decisions in each case study.
function setupExample(dialog) {
  const lab = dialog.querySelector(".lab");
  if (!lab) return;
  const buttons = [...lab.querySelectorAll("button")];
  const status = lab.querySelector("output");
  function select(index) {
    buttons.forEach((button,i)=>button.setAttribute("aria-pressed",String(index===i)));
  }
  if (lab.classList.contains("forecast-lab")) {
    const bench = lab.querySelector(".bench");
    const metrics = [
      ["3.843","Mean absolute error",16.6],
      ["8.116","Root mean squared error",14.6]
    ];
    buttons.forEach((button,i)=>button.onclick=()=>{
      select(i);
      const [score,label,gain] = metrics[i];
      const relative = (100-gain).toFixed(1)+"%";
      bench.querySelector("strong").textContent=score+" kWh";
      bench.querySelector("span").textContent=label;
      bench.querySelector("div:last-of-type b").textContent=relative;
      bench.querySelector("i:last-of-type").style.setProperty("--bar",relative);
      bench.querySelector("small").textContent=gain+"% less error than the baseline. Lower is better.";
    });
  } else if (lab.classList.contains("pickup-lab")) {
    const ticket = lab.querySelector(".ticket span");
    let used=false;
    buttons[0].onclick=()=>{
      status.textContent=used?"Second scan rejected. This order was already collected.":"Pickup approved. Scan again to test duplicate handling.";
      used=true;
      ticket.textContent="Collected";
      buttons[0].textContent="Scan again";
    };
    buttons[1].onclick=()=>{
      used=false;
      ticket.textContent="Paid";
      buttons[0].textContent="Scan ticket";
      status.textContent="Try scanning the same ticket twice.";
    };
  } else if (lab.classList.contains("flash-lab")) {
    const flip=buttons[0], text=flip.querySelector("strong"), question=text.textContent;
    flip.onclick=()=>{
      const reveal=flip.getAttribute("aria-pressed")==="false";
      flip.setAttribute("aria-pressed",String(reveal));
      text.textContent=reveal?"Training on earlier observations and testing on later ones prevents future data from leaking into training.":question;
      flip.querySelector("small").textContent=reveal?"Show question ↻":"Reveal answer ↻";
    };
  } else if (lab.classList.contains("legal-lab")) {
    const steps=[status.textContent,"Supabase stores case records and uploaded documents so they can be retrieved together.","A separate service analyzes the document. The API associates the resulting report with the original case."];
    buttons.forEach((button,i)=>button.onclick=()=>{select(i);status.textContent=steps[i]});
  }
}
