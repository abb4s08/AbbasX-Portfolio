(() => {
  const panel = document.getElementById('playground');
  const find = selector => panel.querySelector(selector);
  const paths = [...panel.querySelectorAll('.api-paths button')];
  const pane = find('.api-pane');
  const run = find('#api-run');
  const copy = find('#api-copy');
  const status = find('#api-status');
  const output = find('#api-result');
  const job = find('#job-description');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const result = find('#match-result');
  const raw = find('#api-raw');
  const idle = find('#api-idle');
  function renderMatch(data) {
    const total = data.recognized_count;
    const score = data.match_score;
    find('#match-score').textContent = total ? score + '%' : '—';
    find('.match-ring').style.setProperty('--coverage', (score || 0) + '%');
    const summary = total
      ? data.matched_skills.length + ' of ' + total + ' recognized skills matched'
      : 'No recognized skills. Try API development, machine learning or a specific tool.';
    find('#match-summary').textContent = summary;
    const groups = find('#match-groups');
    groups.replaceChildren();
    if (total) {
      for (const [title, names] of [['Matched',data.matched_skills],['Not listed',data.not_listed]]) {
        const group = document.createElement('div');
        const label = document.createElement('strong');
        label.textContent = title;
        group.append(label);
        for (const name of names.length ? names : ['None']) {
          const chip = document.createElement('span');
          const evidence = data.related_skills?.[name];
          chip.textContent = evidence?.length ? name + ' · ' + evidence.join(', ') : name;
          group.append(chip);
        }
        groups.append(group);
      }
    }
    result.hidden = false;
    status.setAttribute('aria-label',status.textContent + ', ' + summary);
  }
  let selected = paths[0], pending, json = '', copyTimer;
  const method = () => selected.querySelector('b').textContent;
  const route = () => selected.lastChild.textContent.trim();

  function reset() {
    pending?.abort();
    pending = null;
    clearTimeout(copyTimer);
    copy.textContent = 'Copy JSON';
    run.disabled = false;
    copy.disabled = true;
    status.textContent = json = '';
    status.removeAttribute('aria-label');
    status.className = '';
    output.textContent = '';
    result.hidden = raw.hidden = true;
    idle.hidden = false;
    idle.querySelector('p').textContent = method() === 'POST'
      ? 'Enter a job description and click Send request to see the skill match.'
      : 'Click Send request to see the JSON response.';
    output.parentElement.scrollTop = 0;
    pane.classList.remove('sending');
  }
  function select(button) {
    selected = button;
    for (const item of paths) item.setAttribute('aria-pressed', String(item === button));
    find('#api-route').textContent = method() + ' ' + route();
    const predict = method() === 'POST';
    find('#api-input').hidden = !predict;
    find('#api-route').hidden = predict;
    pane.classList.toggle('read-only',!predict);
    find('#match-note').hidden = !predict;
    raw.open = !predict;
    reset();
  }
  paths.forEach(button => button.onclick = () => select(button));
  function changed() {
    job.setCustomValidity('');
    find('#job-count').textContent = job.value.length + ' / 5000';
    reset();
  }
  job.oninput = changed;
  find('#job-example').onclick = () => {
    job.value = 'We are hiring a backend developer to build services with Python and FastAPI. You should be comfortable with SQL, Git and Docker.';
    changed();
    job.focus();
  };

  function highlight(text) {
    const tokens = /"(?:\\.|[^"\\])*"|true|false|null|-?\d+(?:\.\d+)?/g;
    let cursor = 0;
    output.replaceChildren();
    for (const match of text.matchAll(tokens)) {
      const token = document.createElement('span');
      token.textContent = match[0];
      output.append(text.slice(cursor,match.index));
      cursor = match.index + match[0].length;
      token.className = text[cursor] === ':' ? 'api-key' : match[0][0] === '"' ? 'api-string' : 'api-value';
      output.append(token);
    }
    output.append(text.slice(cursor));
    if (!reduced.matches && !document.documentElement.classList.contains('paused')) {
      output.parentElement.animate([{opacity:.35,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:240});
    }
  }
  async function send() {
    if (method() === 'POST' && !job.value.trim()) {
      job.setCustomValidity('Enter a job description or choose Use example.');
      job.reportValidity();
      return;
    }
    reset();
    idle.querySelector('p').textContent = 'Waiting for FastAPI...';
    const controller = pending = new AbortController();
    const timeout = setTimeout(() => controller.abort(),8000);
    const options = {method:method(),signal:controller.signal,cache:'no-store'};
    if (options.method === 'POST') {
      options.headers = {'Content-Type':'application/json'};
      options.body = JSON.stringify({job_description:job.value.trim()});
    }
    run.disabled = true;
    status.textContent = 'Sending...';
    pane.classList.add('sending');
    const start = performance.now();
    try {
      const response = await fetch(route(),options);
      if (!response.headers.get('content-type')?.includes('application/json')) throw Error();
      const data = await response.json();
      if (pending !== controller) return;
      const ms = Math.round(performance.now()-start);
      status.textContent = response.status + (response.ok ? ' OK' : ' Error') + ' / ' + ms + ' ms';
      status.classList.toggle('error',!response.ok);
      json = JSON.stringify(data,null,2);
      if (response.ok && options.method === 'POST') {
        renderMatch(data);
      } else {
        result.hidden = true;
        raw.open = true;
      }
      highlight(json);
      copy.disabled = false;
    } catch {
      if (pending !== controller) return;
      status.className = 'error';
      result.hidden = true;
      raw.open = true;
      status.textContent = controller.signal.aborted ? 'Request timed out' : 'API unavailable';
      output.textContent = 'Could not reach the Python server. Please try again later.';
    } finally {
      clearTimeout(timeout);
      if (pending === controller) {
        idle.hidden = true;
        raw.hidden = false;
        pending = null;
        run.disabled = false;
      }
    }
  }
  run.onclick = send;
  copy.onclick = async () => {
    const value = json;
    try {
      await navigator.clipboard.writeText(value);
      if (value !== json) return;
      copy.textContent = 'Copied!';
    } catch {
      raw.open = true;
      const selection = window.getSelection();
      selection.selectAllChildren(output);
      copy.textContent = 'Selected';
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => copy.textContent = 'Copy JSON',1600);
  };
  select(selected);
})();

