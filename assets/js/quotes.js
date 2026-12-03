(() => {
  const block = document.getElementById('random-quote');
  const quotes = JSON.parse(block.dataset.quotes);
  const text = block.querySelector('.rq-text');
  const source = block.querySelector('.rq-src');
  const toggle = block.querySelector('.rq-toggle');
  const storageKey = 'zengrui-homepage.quote-history';
  const rotationInterval = 30_000;
  let seen = [];
  let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer;

  function showNext() {
    // A restored page or a second tab may have an older copy of the history.
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (Array.isArray(saved)) seen = saved;
    } catch {
      // Keep using this page's history if browser storage is unavailable.
    }

    let choices = quotes.filter(quote => !seen.includes(quote.text));
    if (choices.length === 0) {
      const last = seen[seen.length - 1];
      seen = [];
      choices = quotes.filter(quote => quote.text !== last);
    }
    if (choices.length === 0) choices = quotes;

    const quote = choices[Math.floor(Math.random() * choices.length)];
    text.textContent = quote.text;
    source.textContent = quote.source ? '— ' + quote.source : '';
    seen.push(quote.text);
    try {
      localStorage.setItem(storageKey, JSON.stringify(seen));
    } catch {
      // The in-memory cycle still works without storage.
    }
  }

  function updateTimer() {
    window.clearInterval(timer);
    if (!paused && !document.hidden) {
      timer = window.setInterval(showNext, rotationInterval);
    }
  }

  function updateControl() {
    const label = paused ? 'Resume quote rotation' : 'Pause quote rotation';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    toggle.firstElementChild.className = paused ? 'fas fa-play' : 'fas fa-pause';
  }

  toggle.addEventListener('click', () => {
    paused = !paused;
    updateControl();
    updateTimer();
  });
  document.addEventListener('visibilitychange', updateTimer);
  window.addEventListener('pagehide', () => window.clearInterval(timer));
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      showNext();
      updateTimer();
    }
  });

  showNext();
  updateControl();
  toggle.hidden = false;
  updateTimer();
})();
