// GSK PROJECTVERSE - Interactive Project Title Explorer (1,816 Curated Titles • 20 Domains)
// Features: Grouped Domain Dropdown, Smart Search & Filters, Blueprint Preview Modal,
// 30s Project Matcher Quiz, 5-Title Shortlist Tray, and Chained Enquiry Modal Picker.

(function () {
  const MAX_SHORTLIST = 5;
  const STORAGE_KEY = 'pv_title_shortlist_v1';

  const LEVEL_BADGE = {
    Mini: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    Major: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    Research: 'bg-purple-500/15 text-purple-300 border-purple-500/30'
  };

  const CATEGORY_MAP = {
    Mini: 'Mini Projects',
    Major: 'Major Projects',
    Research: 'Research Projects'
  };

  const TAG_FILTER_OPTIONS = [
    { key: 'all', label: 'All Titles' },
    { key: 'trending', label: '🔥 Trending' },
    { key: 'webui', label: '💻 With Web UI' },
    { key: 'dl', label: '🧠 Deep Learning' },
    { key: 'Major', label: 'Major' },
    { key: 'Mini', label: 'Mini' },
    { key: 'Research', label: 'IEEE / Research' }
  ];

  const DOMAIN_BLUEPRINTS = {
    'data-science': {
      stack: ['Python', 'Pandas / NumPy', 'SQL / DuckDB', 'Power BI / Plotly', 'Streamlit'],
      viva: [
        'How did you handle missing values, outliers, and data leakage in your pipeline?',
        'Why did you select these specific KPIs and visualization types for the dashboard?',
        'How would this analytics pipeline scale if the dataset grew 100× larger?'
      ]
    },
    'web-development': {
      stack: ['React / Next.js', 'Node.js / Express', 'PostgreSQL / MongoDB', 'Tailwind CSS', 'JWT Auth'],
      viva: [
        'How is authentication, role-based access, and session security implemented?',
        'How did you design your database schema and API endpoints for low latency?',
        'What protections prevent SQL injection, XSS, and CSRF attacks?'
      ]
    },
    'python-projects': {
      stack: ['Python 3.11+', 'FastAPI / Django / PyQt6', 'SQLite / PostgreSQL', 'Docker', 'Pytest'],
      viva: [
        'Why did you choose this Python framework/library over alternatives?',
        'How do you handle exceptions, logging, and edge-case inputs cleanly?',
        'How can this tool be scheduled or deployed for automated production use?'
      ]
    },
    'java-projects': {
      stack: ['Java 21', 'Spring Boot 3', 'Hibernate / JPA', 'PostgreSQL / Redis', 'Maven / JUnit'],
      viva: [
        'Explain the layered architecture (Controller, Service, Repository, DTO) you used.',
        'How do transactions and concurrency control prevent race conditions?',
        'How does Spring Security enforce JWT / OAuth2 authorization?'
      ]
    },
    'android-development': {
      stack: ['Kotlin / Flutter', 'Jetpack Compose', 'Room DB (Offline-First)', 'Firebase', 'Maps / ML Kit'],
      viva: [
        'How does the app remain usable when the device is offline or loses network?',
        'How did you manage lifecycle, background work, and battery efficiency?',
        'What permissions does the app request and how is user data protected?'
      ]
    },
    'computer-science': {
      stack: ['Go / Rust / C++ / Python', 'Linux / Docker', 'Custom Algorithms', 'Benchmark Suite', 'Solidity / Web3'],
      viva: [
        'What is the time and space complexity of your core algorithm or data structure?',
        'Which edge cases or fault scenarios did you test and benchmark?',
        'How does your design compare with standard production implementations?'
      ]
    },
    'cloud-computing': {
      stack: ['AWS / Azure / GCP', 'Docker & Kubernetes', 'Terraform (IaC)', 'GitHub Actions', 'Prometheus & Grafana'],
      viva: [
        'How does your architecture achieve high availability and zero-downtime deploys?',
        'How are secrets, IAM least-privilege policies, and TLS certificates managed?',
        'What observability metrics trigger auto-scaling or incident alerts?'
      ]
    },
    'iot-embedded': {
      stack: ['ESP32 / Arduino / RPi', 'C++ / MicroPython', 'MQTT / LoRaWAN', 'InfluxDB / Firebase', 'Live Dashboard'],
      viva: [
        'Explain the sensor interfacing circuit, power budget, and sampling interval.',
        'Why did you choose MQTT / LoRaWAN over plain HTTP polling?',
        'How does the hardware node recover safely after Wi-Fi or power loss?'
      ]
    },
    default: {
      stack: ['Python 3.11', 'PyTorch / Scikit-Learn', 'FastAPI / Flask', 'React / Web UI', 'Dataset + Evaluation'],
      viva: [
        'How did you split your dataset and prevent overfitting or class imbalance?',
        'Which evaluation metrics (F1, ROC-AUC, RMSE, mAP) best measure performance?',
        'How does your model compare against a simpler baseline algorithm?'
      ]
    }
  };

  const MATCHER_INTERESTS = [
    { key: 'web', label: 'Web Apps & SaaS', icon: 'globe', domains: ['web-development', 'python-projects'] },
    { key: 'mobile', label: 'Android / Mobile Apps', icon: 'smartphone', domains: ['android-development'] },
    { key: 'data', label: 'Data Science & BI', icon: 'bar-chart-2', domains: ['data-science', 'finance-crypto', 'ecommerce-marketing'] },
    { key: 'python', label: 'Python & Automation', icon: 'code', domains: ['python-projects', 'nlp-chatbots'] },
    { key: 'java', label: 'Java / Enterprise', icon: 'coffee', domains: ['java-projects', 'computer-science'] },
    { key: 'cloud', label: 'Cloud & DevOps', icon: 'cloud', domains: ['cloud-computing', 'industry-cloud-iot'] },
    { key: 'iot', label: 'IoT & Hardware', icon: 'cpu', domains: ['iot-embedded', 'energy-environment', 'transport-traffic'] },
    { key: 'ai', label: 'AI, Vision & NLP', icon: 'brain', domains: ['computer-vision', 'healthcare', 'nlp-chatbots', 'agriculture-food'] },
    { key: 'cyber', label: 'Cybersecurity & Fraud', icon: 'shield', domains: ['cybersecurity', 'computer-science'] },
    { key: 'corecs', label: 'Core CS & Blockchain', icon: 'terminal', domains: ['computer-science', 'cloud-computing'] }
  ];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function refreshIcons() {
    if (window.lucide && typeof lucide.createIcons === 'function') {
      lucide.createIcons();
    }
  }

  function getApp() {
    if (typeof app !== 'undefined' && app) return app;
    return window.app || null;
  }

  function toast(msg, type = 'info') {
    const a = getApp();
    if (a && typeof a.showToast === 'function') {
      a.showToast(msg, type);
    }
  }

  const titleExplorer = {
    data: null,
    loadingPromise: null,
    byId: new Map(),
    domainBySlug: new Map(),

    // Independent view states so Home widget & Full page feel responsive
    state: {
      home: { group: 'all', domain: '', search: '', chip: 'all', sort: 'recommended', limit: 12, highlightId: null },
      full: { group: 'all', domain: '', search: '', chip: 'all', sort: 'recommended', limit: 24, highlightId: null }
    },

    matcher: { branch: 'CSE / IT', level: 'Major', interest: 'web' },
    shortlist: [],
    modalPickerOpen: false,

    async ensureLoaded() {
      if (this.data) return this.data;
      if (this.loadingPromise) return this.loadingPromise;

      this.loadingPromise = fetch('/data/pdf-projects.json?v=20261231d')
        .then(r => {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then(json => {
          this.data = json;
          this.byId.clear();
          this.domainBySlug.clear();
          (json.domains || []).forEach(d => this.domainBySlug.set(d.slug, d));
          (json.projects || []).forEach(p => this.byId.set(p.id, p));
          this.loadShortlist();
          return json;
        })
        .catch(err => {
          console.error('Failed to load project title catalog:', err);
          this.loadingPromise = null;
          return null;
        });

      return this.loadingPromise;
    },

    loadShortlist() {
      try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        if (Array.isArray(raw)) {
          this.shortlist = raw.filter(id => this.byId.has(id)).slice(0, MAX_SHORTLIST);
        }
      } catch (e) {
        this.shortlist = [];
      }
      this.renderShortlistBar();
    },

    saveShortlist() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.shortlist));
      } catch (e) {
        // ignore storage quota errors
      }
      this.renderShortlistBar();
    },

    // =====================================================
    // FILTERING & SORTING
    // =====================================================
    getFiltered(mode) {
      if (!this.data) return [];
      const st = this.state[mode];
      const q = (st.search || '').trim().toLowerCase();

      let list = this.data.projects.filter(p => {
        const dom = this.domainBySlug.get(p.domain);
        if (st.group !== 'all' && dom?.group !== st.group) return false;
        if (st.domain && p.domain !== st.domain) return false;
        if (st.chip === 'trending' && !p.trending) return false;
        if (st.chip === 'webui' && !p.tags.some(t => ['Web UI', 'React/Next.js', 'Django', 'Flask'].includes(t))) return false;
        if (st.chip === 'dl' && !p.tags.some(t => ['CNN', 'YOLO', 'GAN', 'Transformer', 'LSTM/RNN', 'Deep Learning'].includes(t))) return false;
        if (['Mini', 'Major', 'Research'].includes(st.chip) && p.level !== st.chip) return false;
        if (q) {
          const domName = (dom?.name || '').toLowerCase();
          const tagStr = p.tags.join(' ').toLowerCase();
          const match =
            p.title.toLowerCase().includes(q) ||
            domName.includes(q) ||
            tagStr.includes(q) ||
            String(p.id).includes(q);
          if (!match) return false;
        }
        return true;
      });

      if (st.sort === 'recommended') {
        list = list.slice().sort((a, b) => {
          if (b.trending !== a.trending) return b.trending ? 1 : -1;
          // Mix core non-AI and AI titles nicely when browsing All
          const aCore = this.domainBySlug.get(a.domain)?.group === 'core' ? 1 : 0;
          const bCore = this.domainBySlug.get(b.domain)?.group === 'core' ? 1 : 0;
          if (st.group === 'all' && !st.domain && bCore !== aCore) return bCore - aCore;
          const aWeb = a.tags.some(t => ['Web UI', 'React/Next.js'].includes(t)) ? 1 : 0;
          const bWeb = b.tags.some(t => ['Web UI', 'React/Next.js'].includes(t)) ? 1 : 0;
          if (bWeb !== aWeb) return bWeb - aWeb;
          return a.id - b.id;
        });
      } else if (st.sort === 'az') {
        list = list.slice().sort((a, b) => a.title.localeCompare(b.title));
      } else {
        list = list.slice().sort((a, b) => a.id - b.id);
      }

      if (st.highlightId) {
        const idx = list.findIndex(p => p.id === st.highlightId);
        if (idx > 0) {
          const [picked] = list.splice(idx, 1);
          list.unshift(picked);
        }
      }

      return list;
    },

    buildGroupedDomainOptions(selectedSlug = '', includeAll = true, filterGroup = 'all') {
      if (!this.data) return '';
      const coreDomains = this.data.domains.filter(d => d.group === 'core');
      const aiDomains = this.data.domains.filter(d => d.group !== 'core');
      const coreCount = coreDomains.reduce((s, d) => s + d.count, 0);
      const aiCount = aiDomains.reduce((s, d) => s + d.count, 0);

      let html = '';
      if (includeAll) {
        const label = filterGroup === 'core'
          ? `All Software, Systems & Hardware (${coreCount} Titles)`
          : filterGroup === 'ai'
            ? `All AI, ML & Research (${aiCount} Titles)`
            : `All 20 Domains (${this.data.totalProjects} Titles)`;
        html += `<option value="">${label}</option>`;
      } else {
        html += `<option value="">-- Select a Domain (${this.data.domains.length} domains) --</option>`;
      }

      if (filterGroup === 'all' || filterGroup === 'core') {
        html += `<optgroup label="🚀 Software, Systems &amp; Hardware (${coreCount})">`;
        html += coreDomains.map(d =>
          `<option value="${esc(d.slug)}" ${selectedSlug === d.slug ? 'selected' : ''}>${esc(d.name)} (${d.count})</option>`
        ).join('');
        html += `</optgroup>`;
      }

      if (filterGroup === 'all' || filterGroup === 'ai') {
        html += `<optgroup label="🧠 AI, ML &amp; Research — PDF List (${aiCount})">`;
        html += aiDomains.map(d =>
          `<option value="${esc(d.slug)}" ${selectedSlug === d.slug ? 'selected' : ''}>${esc(d.name)} (${d.count})</option>`
        ).join('');
        html += `</optgroup>`;
      }

      return html;
    },

    // =====================================================
    // MOUNTING: HOME WIDGET & FULL #titles PAGE
    // =====================================================
    mountHomeWidget() {
      const main = document.getElementById('app-content');
      if (!main) return;
      if (document.getElementById('pv-title-explorer-home')) return;

      const heroSection = main.querySelector('section');
      const wrapper = document.createElement('div');
      wrapper.id = 'pv-title-explorer-home';
      wrapper.innerHTML = this.renderExplorerShell('home', true);

      if (heroSection && heroSection.parentNode === main) {
        heroSection.insertAdjacentElement('afterend', wrapper);
      } else {
        main.prepend(wrapper);
      }

      this.afterMount('home');
    },

    renderFullPage() {
      return `<div id="pv-title-explorer-full">${this.renderExplorerShell('full', false)}</div>`;
    },

    async afterMount(mode) {
      refreshIcons();
      const data = await this.ensureLoaded();
      if (!data) {
        const resultsEl = document.getElementById(`pv-te-results-${mode}`);
        if (resultsEl) {
          resultsEl.innerHTML = `
            <div class="text-center py-10 glass-panel rounded-2xl text-slate-400 text-sm">
              Unable to load project title catalog right now. Please refresh the page.
            </div>`;
        }
        return;
      }

      this.populateDomainControls(mode);
      this.renderResults(mode);
      this.renderShortlistBar();
      this.populateModalDomains();
    },

    renderExplorerShell(mode, isCompact) {
      const headingTag = isCompact ? 'h2' : 'h1';
      const sectionPad = isCompact ? 'py-16 bg-[#040814]/90 border-t border-cyan-500/15' : 'py-12';

      return `
        <section class="${sectionPad} relative overflow-hidden">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

            <!-- Header -->
            <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-7">
              <div class="max-w-3xl">
                <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-bold tracking-wider uppercase mb-3">
                  <i data-lucide="sparkles" class="w-3.5 h-3.5"></i>
                  <span><span id="pv-te-total-badge-${mode}">1,816</span> Curated Titles • 20 Engineering Domains</span>
                </div>
                <${headingTag} class="text-3xl sm:text-4xl ${isCompact ? '' : 'lg:text-5xl'} font-black font-heading text-white tracking-tight">
                  Select Your Project Title <span class="text-gradient-cyan">by Domain</span>
                </${headingTag}>
                <p class="text-slate-400 text-sm mt-2 leading-relaxed">
                  Explore <strong class="text-cyan-300">Data Science, Web Dev, Python, Java, Android, CS Core, Cloud &amp; IoT</strong> (100 titles each) plus <strong class="text-purple-300">1,016 AI/ML titles</strong>.
                  Preview blueprints &amp; sample viva questions, shortlist up to ${MAX_SHORTLIST} topics, or click <strong class="text-slate-200">Select &amp; Enquire</strong> — details go straight to our team email!
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" onclick="titleExplorer.openMatcherModal()" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-purple-500/20 flex items-center gap-1.5 transition">
                  <i data-lucide="wand-2" class="w-3.5 h-3.5"></i>
                  <span>Find My Best Project</span>
                </button>
                <button type="button" onclick="titleExplorer.pickRandom('${mode}')" class="px-3.5 py-2.5 rounded-xl bg-purple-600/15 hover:bg-purple-600/30 border border-purple-500/40 text-purple-200 text-xs font-bold flex items-center gap-1.5 transition">
                  <i data-lucide="shuffle" class="w-3.5 h-3.5"></i>
                  <span>Surprise Me</span>
                </button>
                <button type="button" onclick="titleExplorer.openShortlistModal()" class="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition">
                  <i data-lucide="bookmark" class="w-3.5 h-3.5 text-amber-400"></i>
                  <span>Shortlist (<span class="pv-shortlist-count">0</span>/${MAX_SHORTLIST})</span>
                </button>
                ${isCompact ? `
                  <button type="button" onclick="app.navigate('titles')" class="px-3.5 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-bold flex items-center gap-1.5 transition">
                    <span>Full Library</span>
                    <i data-lucide="arrow-up-right" class="w-3.5 h-3.5"></i>
                  </button>
                ` : ''}
              </div>
            </div>

            <!-- Interactive Domain Selector & Search Bar -->
            <div class="glass-panel rounded-2xl p-4 sm:p-5 border border-cyan-500/25 shadow-2xl shadow-cyan-500/5 space-y-4 mb-6">

              <!-- Track Group Switcher -->
              <div class="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-800/80" id="pv-te-groups-${mode}">
                <button type="button" data-group="all" onclick="titleExplorer.setGroup('${mode}', 'all')" class="px-3.5 py-1.5 rounded-xl text-xs font-bold border transition bg-cyan-500 text-slate-950 border-cyan-400">
                  All 20 Domains (1,816)
                </button>
                <button type="button" data-group="core" onclick="titleExplorer.setGroup('${mode}', 'core')" class="px-3.5 py-1.5 rounded-xl text-xs font-bold border transition bg-slate-900 text-emerald-300 border-emerald-500/30 hover:border-emerald-400/70">
                  🚀 Software, CS, Cloud &amp; IoT (800)
                </button>
                <button type="button" data-group="ai" onclick="titleExplorer.setGroup('${mode}', 'ai')" class="px-3.5 py-1.5 rounded-xl text-xs font-bold border transition bg-slate-900 text-purple-300 border-purple-500/30 hover:border-purple-400/70">
                  🧠 AI, ML &amp; Research (1,016)
                </button>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-12 gap-3">
                <!-- Grouped Domain Dropdown -->
                <div class="md:col-span-5">
                  <label for="pv-te-domain-${mode}" class="block text-[11px] font-bold uppercase tracking-wider text-cyan-300 mb-1.5 flex items-center gap-1.5">
                    <i data-lucide="layers" class="w-3.5 h-3.5"></i>
                    <span>Step 1: Select Domain</span>
                  </label>
                  <select id="pv-te-domain-${mode}" onchange="titleExplorer.setDomain('${mode}', this.value)" class="w-full pl-4 pr-8 py-3 rounded-xl bg-slate-950 border border-cyan-500/40 text-white text-sm font-semibold focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 transition cursor-pointer">
                    <option value="">All 20 Domains (1,816 Titles)</option>
                  </select>
                </div>

                <!-- Live Keyword Search -->
                <div class="md:col-span-4">
                  <label for="pv-te-search-${mode}" class="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                    <i data-lucide="search" class="w-3.5 h-3.5"></i>
                    <span>Step 2: Keyword / Tech</span>
                  </label>
                  <div class="relative">
                    <input type="text" id="pv-te-search-${mode}" oninput="titleExplorer.setSearch('${mode}', this.value)" placeholder="e.g. Spring Boot, ESP32, MERN, Power BI..." class="w-full pl-4 pr-16 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-cyan-400 transition">
                    <button type="button" id="pv-te-clear-search-${mode}" onclick="titleExplorer.clearSearch('${mode}')" class="hidden absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-300">Clear</button>
                  </div>
                </div>

                <!-- Sort Order -->
                <div class="md:col-span-3">
                  <label for="pv-te-sort-${mode}" class="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Sort By</label>
                  <select id="pv-te-sort-${mode}" onchange="titleExplorer.setSort('${mode}', this.value)" class="w-full pl-4 pr-8 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 text-sm font-semibold focus:outline-none focus:border-cyan-400 transition cursor-pointer">
                    <option value="recommended">Recommended</option>
                    <option value="id">List # Order</option>
                    <option value="az">A – Z</option>
                  </select>
                </div>
              </div>

              <!-- Quick Filter Chips -->
              <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
                <div class="flex flex-wrap items-center gap-1.5" id="pv-te-chips-${mode}">
                  ${TAG_FILTER_OPTIONS.map(opt => `
                    <button type="button" data-chip="${opt.key}" onclick="titleExplorer.setChip('${mode}', '${opt.key}')" class="px-3 py-1.5 rounded-lg text-[11px] font-bold border transition ${opt.key === 'all' ? 'bg-cyan-500 text-slate-950 border-cyan-400' : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'}">
                      ${opt.label}
                    </button>
                  `).join('')}
                </div>
                <div id="pv-te-count-${mode}" class="text-xs text-slate-400 font-medium">Loading titles...</div>
              </div>

              <!-- Clickable Quick Domain Pills Strip -->
              <div id="pv-te-domain-pills-${mode}" class="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1 pb-0.5"></div>
            </div>

            <!-- Selected Domain Context Banner -->
            <div id="pv-te-domain-banner-${mode}" class="hidden mb-5 p-4 rounded-2xl bg-gradient-to-r from-cyan-950/50 via-slate-900/90 to-purple-950/40 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"></div>

            <!-- Results Container -->
            <div id="pv-te-results-${mode}">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                ${Array.from({ length: 6 }).map(() => `
                  <div class="h-32 rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse"></div>
                `).join('')}
              </div>
            </div>

            <!-- Load More / Footer Bar -->
            <div id="pv-te-more-${mode}" class="mt-6 flex flex-wrap items-center justify-center gap-3"></div>

          </div>
        </section>
      `;
    },

    populateDomainControls(mode) {
      if (!this.data) return;
      const st = this.state[mode];

      const totalBadge = document.getElementById(`pv-te-total-badge-${mode}`);
      if (totalBadge) totalBadge.textContent = `${this.data.totalProjects.toLocaleString()}`;

      // Highlight active group button
      const grpWrap = document.getElementById(`pv-te-groups-${mode}`);
      if (grpWrap) {
        grpWrap.querySelectorAll('button[data-group]').forEach(btn => {
          const g = btn.getAttribute('data-group');
          const active = st.group === g;
          if (g === 'all') {
            btn.className = `px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${active ? 'bg-cyan-500 text-slate-950 border-cyan-400' : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'}`;
          } else if (g === 'core') {
            btn.className = `px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${active ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-slate-900 text-emerald-300 border-emerald-500/30 hover:border-emerald-400/70'}`;
          } else {
            btn.className = `px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${active ? 'bg-purple-500 text-white border-purple-400' : 'bg-slate-900 text-purple-300 border-purple-500/30 hover:border-purple-400/70'}`;
          }
        });
      }

      const select = document.getElementById(`pv-te-domain-${mode}`);
      if (select) {
        select.innerHTML = this.buildGroupedDomainOptions(st.domain, true, st.group);
      }

      const pills = document.getElementById(`pv-te-domain-pills-${mode}`);
      if (pills) {
        const list = this.data.domains.filter(d => st.group === 'all' || d.group === st.group);
        pills.innerHTML = list.map(d => {
          const active = st.domain === d.slug;
          const shortName = d.name.replace(/\s*\(.*?\)\s*/g, '').split('&')[0].trim();
          const isCore = d.group === 'core';
          return `
            <button type="button" onclick="titleExplorer.setDomain('${mode}', '${esc(d.slug)}')" class="flex-shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition flex items-center gap-1.5 ${
              active
                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/80'
                : isCore
                  ? 'bg-emerald-950/35 text-emerald-200/90 border-emerald-500/25 hover:border-emerald-400/60'
                  : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-white hover:border-slate-600'
            }">
              <span>${esc(shortName)}</span>
              <span class="px-1.5 py-0.5 rounded-full text-[10px] ${active ? 'bg-cyan-400 text-slate-950 font-bold' : isCore ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}">${d.count}</span>
            </button>`;
        }).join('');
      }
    },

    renderResults(mode) {
      const container = document.getElementById(`pv-te-results-${mode}`);
      const countEl = document.getElementById(`pv-te-count-${mode}`);
      const moreEl = document.getElementById(`pv-te-more-${mode}`);
      const bannerEl = document.getElementById(`pv-te-domain-banner-${mode}`);
      if (!container || !this.data) return;

      const st = this.state[mode];
      const filtered = this.getFiltered(mode);
      const visible = filtered.slice(0, st.limit);

      if (bannerEl) {
        if (st.domain) {
          const d = this.domainBySlug.get(st.domain);
          bannerEl.classList.remove('hidden');
          bannerEl.innerHTML = `
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 flex items-center justify-center flex-shrink-0">
                <i data-lucide="${esc(d?.icon || 'layers')}" class="w-5 h-5"></i>
              </div>
              <div>
                <div class="text-sm font-bold text-white flex items-center gap-2">
                  <span>${esc(d?.name || st.domain)}</span>
                  ${d?.group === 'core' ? `<span class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-bold uppercase">100 Curated</span>` : ''}
                </div>
                <div class="text-xs text-slate-400">${esc(d?.description || '')}</div>
              </div>
            </div>
            <div class="flex items-center gap-2 flex-shrink-0">
              <span class="px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-bold">${filtered.length} matching titles</span>
              <button type="button" onclick="titleExplorer.setDomain('${mode}', '')" class="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold">Show All</button>
            </div>
          `;
        } else {
          bannerEl.classList.add('hidden');
        }
      }

      if (countEl) {
        countEl.innerHTML = st.domain || st.search || st.chip !== 'all' || st.group !== 'all'
          ? `Showing <strong class="text-white">${visible.length}</strong> of <strong class="text-cyan-300">${filtered.length}</strong> matching titles`
          : `Showing <strong class="text-white">${visible.length}</strong> top picks from <strong class="text-cyan-300">${this.data.totalProjects.toLocaleString()}</strong> titles across 20 domains`;
      }

      if (filtered.length === 0) {
        container.innerHTML = `
          <div class="text-center py-14 glass-panel rounded-2xl border border-slate-800">
            <i data-lucide="search-x" class="w-10 h-10 text-slate-500 mx-auto mb-3"></i>
            <h3 class="text-lg font-bold font-heading text-white">No matching titles found</h3>
            <p class="text-xs text-slate-400 mt-1">Try another keyword, switch domain, or reset filters.</p>
            <button type="button" onclick="titleExplorer.resetFilters('${mode}')" class="mt-4 px-5 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs">
              Reset Filters
            </button>
          </div>
        `;
        if (moreEl) moreEl.innerHTML = '';
        refreshIcons();
        return;
      }

      const gridCols = mode === 'full' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 md:grid-cols-2';
      container.innerHTML = `<div class="grid ${gridCols} gap-3.5">${visible.map(p => this.renderTitleCard(p, mode)).join('')}</div>`;

      if (moreEl) {
        const remaining = filtered.length - visible.length;
        let html = '';
        if (remaining > 0) {
          const step = mode === 'full' ? 24 : 12;
          html += `
            <button type="button" onclick="titleExplorer.loadMore('${mode}', ${step})" class="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-cyan-500/20 transition flex items-center gap-2">
              <i data-lucide="plus-circle" class="w-4 h-4"></i>
              <span>Load ${Math.min(remaining, step)} More (${remaining} remaining)</span>
            </button>`;
          if (remaining > step && mode === 'full') {
            html += `
              <button type="button" onclick="titleExplorer.loadMore('${mode}', ${remaining})" class="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition">
                Show All ${filtered.length}
              </button>`;
          }
        }
        if (mode === 'home') {
          html += `
            <button type="button" onclick="titleExplorer.openFullWithState('home')" class="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/30 text-cyan-300 font-bold text-xs flex items-center gap-1.5 transition">
              <span>Explore Full ${this.data.totalProjects.toLocaleString()}-Title Library</span>
              <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
            </button>`;
        }
        moreEl.innerHTML = html;
      }

      refreshIcons();
    },

    renderTitleCard(p, mode) {
      const dom = this.domainBySlug.get(p.domain);
      const saved = this.shortlist.includes(p.id);
      const isHighlighted = this.state[mode].highlightId === p.id;
      const lvlCls = LEVEL_BADGE[p.level] || LEVEL_BADGE.Major;
      const waText = encodeURIComponent(
        `Hi GSK ProjectVerse, I selected Project #${p.id}: "${p.title}" (${dom?.name || p.domain}). Please share the abstract, working demo, PPT/report, and pricing details.`
      );

      return `
        <article class="pv-title-card group rounded-2xl p-4 bg-slate-950/75 border ${isHighlighted ? 'border-purple-400 pv-pick-glow' : saved ? 'border-amber-400/70 bg-amber-500/[0.04]' : 'border-slate-800/90 hover:border-cyan-400/60'} transition-all duration-200 flex flex-col justify-between gap-3">
          <div class="space-y-2.5">
            <!-- Top Badges Row -->
            <div class="flex items-start justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700/80 text-[10px] font-mono font-bold text-slate-400">#${String(p.id).padStart(3, '0')}</span>
                <span class="px-2 py-0.5 rounded-md border text-[10px] font-bold ${lvlCls}">${esc(p.level)}</span>
                ${dom?.group === 'core' ? `<span class="px-1.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[9px] font-bold uppercase">New</span>` : ''}
                ${p.trending ? `<span class="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold">🔥 Trending</span>` : ''}
                ${isHighlighted ? `<span class="px-2 py-0.5 rounded-md bg-purple-500/25 border border-purple-400/50 text-purple-200 text-[10px] font-bold">✨ Suggested</span>` : ''}
              </div>
              <button type="button" onclick="titleExplorer.toggleShortlist(${p.id})" title="${saved ? 'Remove from Shortlist' : 'Add to Shortlist'}" class="p-1.5 rounded-lg border transition flex-shrink-0 ${saved ? 'bg-amber-400/20 border-amber-400/60 text-amber-300' : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-amber-300 hover:border-amber-500/40'}">
                <i data-lucide="bookmark" class="w-3.5 h-3.5 ${saved ? 'fill-current' : ''}"></i>
              </button>
            </div>

            <!-- Title (clickable for quick Blueprint Preview) -->
            <h3 onclick="titleExplorer.openBlueprintModal(${p.id})" class="text-sm font-bold text-white leading-snug group-hover:text-cyan-200 transition cursor-pointer">
              ${esc(p.title)}
            </h3>

            <!-- Domain & Tech Tags -->
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[10px] font-semibold ${dom?.group === 'core' ? 'text-emerald-400/95' : 'text-cyan-400/90'}">${esc(dom?.name || p.domain)}</span>
              <span class="text-slate-700">•</span>
              ${p.tags.map(t => `
                <span class="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-300">${esc(t)}</span>
              `).join('')}
            </div>
          </div>

          <!-- Actions Row -->
          <div class="flex items-center gap-1.5 pt-2.5 border-t border-slate-800/80">
            <button type="button" onclick="titleExplorer.selectForEnquiry(${p.id})" class="flex-grow px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-[11px] uppercase tracking-wide transition flex items-center justify-center gap-1">
              <i data-lucide="check-circle-2" class="w-3.5 h-3.5"></i>
              <span>Select &amp; Enquire</span>
            </button>
            <button type="button" onclick="titleExplorer.openBlueprintModal(${p.id})" title="Preview Blueprint & Viva Q&A" class="p-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/30 border border-purple-500/30 text-purple-300 transition">
              <i data-lucide="eye" class="w-3.5 h-3.5"></i>
            </button>
            <a href="https://wa.me/917989010109?text=${waText}" target="_blank" rel="noopener" title="Ask on WhatsApp" class="p-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-400 transition">
              <i data-lucide="message-circle" class="w-3.5 h-3.5"></i>
            </a>
            <button type="button" onclick="titleExplorer.copyTitle(${p.id})" title="Copy Project Title" class="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition">
              <i data-lucide="copy" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </article>
      `;
    },

    // =====================================================
    // INTERACTION HANDLERS
    // =====================================================
    setGroup(mode, group) {
      const st = this.state[mode];
      st.group = group;
      st.domain = '';
      st.highlightId = null;
      st.limit = mode === 'full' ? 24 : 12;
      this.populateDomainControls(mode);
      this.renderResults(mode);
    },

    setDomain(mode, slug) {
      const st = this.state[mode];
      st.domain = slug;
      if (slug) {
        const d = this.domainBySlug.get(slug);
        if (d && st.group !== 'all' && d.group !== st.group) st.group = 'all';
      }
      st.highlightId = null;
      st.limit = mode === 'full' ? 24 : 12;
      const select = document.getElementById(`pv-te-domain-${mode}`);
      if (select && select.value !== slug) select.value = slug;
      this.populateDomainControls(mode);
      this.renderResults(mode);
    },

    setSearch(mode, val) {
      const st = this.state[mode];
      st.search = val;
      st.highlightId = null;
      st.limit = mode === 'full' ? 24 : 12;
      const clearBtn = document.getElementById(`pv-te-clear-search-${mode}`);
      if (clearBtn) clearBtn.classList.toggle('hidden', !val);
      clearTimeout(this._searchTimer);
      this._searchTimer = setTimeout(() => this.renderResults(mode), 160);
    },

    clearSearch(mode) {
      const input = document.getElementById(`pv-te-search-${mode}`);
      if (input) input.value = '';
      this.setSearch(mode, '');
    },

    setChip(mode, chip) {
      const st = this.state[mode];
      st.chip = chip;
      st.highlightId = null;
      st.limit = mode === 'full' ? 24 : 12;
      const chipsWrap = document.getElementById(`pv-te-chips-${mode}`);
      if (chipsWrap) {
        chipsWrap.querySelectorAll('button[data-chip]').forEach(btn => {
          const active = btn.getAttribute('data-chip') === chip;
          btn.className = `px-3 py-1.5 rounded-lg text-[11px] font-bold border transition ${
            active
              ? 'bg-cyan-500 text-slate-950 border-cyan-400'
              : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
          }`;
        });
      }
      this.renderResults(mode);
    },

    setSort(mode, sort) {
      this.state[mode].sort = sort;
      this.renderResults(mode);
    },

    loadMore(mode, step) {
      this.state[mode].limit += step;
      this.renderResults(mode);
    },

    resetFilters(mode) {
      const st = this.state[mode];
      st.group = 'all';
      st.domain = '';
      st.search = '';
      st.chip = 'all';
      st.sort = 'recommended';
      st.highlightId = null;
      st.limit = mode === 'full' ? 24 : 12;
      const inp = document.getElementById(`pv-te-search-${mode}`);
      if (inp) inp.value = '';
      const clearBtn = document.getElementById(`pv-te-clear-search-${mode}`);
      if (clearBtn) clearBtn.classList.add('hidden');
      const sel = document.getElementById(`pv-te-sort-${mode}`);
      if (sel) sel.value = 'recommended';
      this.populateDomainControls(mode);
      this.setChip(mode, 'all');
    },

    pickRandom(mode) {
      const pool = this.getFiltered(mode);
      if (!pool.length) return;
      const trendingPool = pool.filter(p => p.trending);
      const source = trendingPool.length >= 3 ? trendingPool : pool;
      const chosen = source[Math.floor(Math.random() * source.length)];
      this.state[mode].highlightId = chosen.id;
      this.renderResults(mode);
      toast(`Suggested #${chosen.id}: ${chosen.title.slice(0, 60)}${chosen.title.length > 60 ? '...' : ''}`, 'success');
    },

    openFullWithState(fromMode) {
      const src = this.state[fromMode];
      this.state.full.group = src.group;
      this.state.full.domain = src.domain;
      this.state.full.search = src.search;
      this.state.full.chip = src.chip;
      this.state.full.sort = src.sort;
      this.state.full.limit = 24;
      const a = getApp();
      if (a && typeof a.navigate === 'function') {
        a.navigate('titles');
      }
    },

    copyTitle(id) {
      const p = this.byId.get(id);
      if (!p) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(p.title).then(() => toast('Project title copied to clipboard!', 'success'));
      } else {
        toast('Copy unavailable — please select the title manually.', 'info');
      }
    },

    // =====================================================
    // SMART PROJECT BLUEPRINT / PREVIEW MODAL
    // =====================================================
    getBlueprint(p) {
      const base = DOMAIN_BLUEPRINTS[p.domain] || DOMAIN_BLUEPRINTS.default;
      const duration = p.level === 'Research' ? '7 – 10 Weeks' : p.level === 'Major' ? '4 – 6 Weeks' : '2 – 3 Weeks';
      const teamSize = p.level === 'Research' ? '2 – 3 Students' : p.level === 'Major' ? '2 – 4 Students' : '1 – 2 Students';
      const stack = Array.from(new Set([...(p.tags || []), ...base.stack])).slice(0, 6);
      return { duration, teamSize, stack, viva: base.viva };
    },

    openBlueprintModal(id) {
      const p = this.byId.get(id);
      if (!p) return;
      const dom = this.domainBySlug.get(p.domain);
      const bp = this.getBlueprint(p);
      const saved = this.shortlist.includes(p.id);
      const waText = encodeURIComponent(
        `Hi GSK ProjectVerse, I reviewed Project Blueprint #${p.id}: "${p.title}" (${dom?.name || p.domain} • ${p.level}). Please share the complete abstract, demo video & pricing.`
      );

      let modal = document.getElementById('pv-modal-blueprint');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'pv-modal-blueprint';
        modal.className = 'fixed inset-0 z-50 hidden flex items-start justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto';
        modal.onclick = (e) => { if (e.target === modal) this.closeBlueprintModal(); };
        document.body.appendChild(modal);
      }

      modal.innerHTML = `
        <div class="relative w-full max-w-2xl bg-[#090d16] border border-cyan-500/40 rounded-2xl shadow-2xl p-6 sm:p-7 my-8 max-h-[calc(100vh-4rem)] overflow-y-auto space-y-5">
          <button type="button" onclick="titleExplorer.closeBlueprintModal()" aria-label="Close blueprint" class="sticky top-0 float-right z-10 -mt-1 -mr-1 text-slate-300 hover:text-white p-2 rounded-lg bg-slate-800/90 border border-slate-700">
            <i data-lucide="x" class="w-4 h-4"></i>
          </button>

          <div class="space-y-2 pr-10">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-mono font-bold text-slate-300">#${p.id}</span>
              <span class="px-2 py-0.5 rounded border text-[10px] font-bold ${LEVEL_BADGE[p.level] || LEVEL_BADGE.Major}">${esc(p.level)} Project</span>
              <span class="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-semibold">${esc(dom?.name || p.domain)}</span>
            </div>
            <h3 class="text-xl sm:text-2xl font-black font-heading text-white leading-snug">${esc(p.title)}</h3>
          </div>

          <div class="grid grid-cols-3 gap-2.5 text-center">
            <div class="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
              <div class="text-[10px] uppercase text-slate-400 font-bold">Est. Duration</div>
              <div class="text-xs sm:text-sm font-bold text-cyan-300 mt-0.5">${bp.duration}</div>
            </div>
            <div class="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
              <div class="text-[10px] uppercase text-slate-400 font-bold">Team Size</div>
              <div class="text-xs sm:text-sm font-bold text-emerald-300 mt-0.5">${bp.teamSize}</div>
            </div>
            <div class="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
              <div class="text-[10px] uppercase text-slate-400 font-bold">Viva Ready</div>
              <div class="text-xs sm:text-sm font-bold text-amber-300 mt-0.5">100+ Q&amp;A</div>
            </div>
          </div>

          <div class="space-y-2">
            <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Recommended Tech Stack</div>
            <div class="flex flex-wrap gap-1.5">
              ${bp.stack.map(t => `<span class="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-slate-200">${esc(t)}</span>`).join('')}
            </div>
          </div>

          <div class="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
            <div class="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Included GSK ProjectVerse Kit</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-300">
              <div>✅ Complete tested source code</div>
              <div>✅ PPT + IEEE project report</div>
              <div>✅ Setup &amp; live demo walkthrough</div>
              <div>✅ Custom guide-requested tweaks</div>
            </div>
          </div>

          <div class="space-y-2">
            <div class="text-[11px] font-bold uppercase tracking-wider text-purple-300">Sample Examiner Viva Questions</div>
            <ul class="space-y-1.5">
              ${bp.viva.map((q, i) => `
                <li class="p-2.5 rounded-lg bg-purple-950/25 border border-purple-500/20 text-xs text-slate-200 flex gap-2">
                  <span class="text-purple-400 font-mono font-bold">Q${i + 1}.</span>
                  <span>${esc(q)}</span>
                </li>
              `).join('')}
            </ul>
          </div>

          <div class="flex flex-wrap gap-2 pt-3 border-t border-slate-800">
            <button type="button" onclick="titleExplorer.closeBlueprintModal(); titleExplorer.selectForEnquiry(${p.id})" class="flex-grow px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 text-xs font-black uppercase">Select &amp; Enquire</button>
            <button type="button" onclick="titleExplorer.downloadAbstract(${p.id})" class="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5">
              <i data-lucide="download" class="w-3.5 h-3.5"></i> Topic Sheet
            </button>
            <button type="button" onclick="titleExplorer.toggleShortlist(${p.id}); titleExplorer.openBlueprintModal(${p.id})" class="px-3.5 py-2.5 rounded-xl border text-xs font-bold ${saved ? 'bg-amber-400/20 border-amber-400/60 text-amber-300' : 'bg-slate-900 border-slate-700 text-slate-200'}">
              ${saved ? '★ Shortlisted' : '☆ Shortlist'}
            </button>
            <a href="https://wa.me/917989010109?text=${waText}" target="_blank" rel="noopener" class="px-3.5 py-2.5 rounded-xl bg-[#25D366] hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5">
              <i data-lucide="message-circle" class="w-3.5 h-3.5"></i> WhatsApp
            </a>
          </div>
        </div>
      `;

      modal.classList.remove('hidden');
      refreshIcons();
    },

    closeBlueprintModal() {
      const m = document.getElementById('pv-modal-blueprint');
      if (m) m.classList.add('hidden');
    },

    downloadAbstract(id) {
      const p = this.byId.get(id);
      if (!p) return;
      const dom = this.domainBySlug.get(p.domain);
      const bp = this.getBlueprint(p);
      const text = [
        `GSK PROJECTVERSE — FINAL YEAR PROJECT TOPIC BRIEF`,
        `=============================================`,
        `Project ID    : #${p.id}`,
        `Project Title : ${p.title}`,
        `Domain        : ${dom?.name || p.domain}`,
        `Category      : ${CATEGORY_MAP[p.level] || p.level}`,
        `Est. Duration : ${bp.duration}`,
        `Team Size     : ${bp.teamSize}`,
        `Tech Stack    : ${bp.stack.join(', ')}`,
        ``,
        `Included Support:`,
        `- Complete working source code & live demo setup`,
        `- Editable presentation PPT & IEEE-format report`,
        `- 100+ viva questions & step-by-step code explanation`,
        ``,
        `Sample Viva Questions:`,
        ...bp.viva.map((q, i) => `${i + 1}. ${q}`),
        ``,
        `Contact GSK PROJECTVERSE: WhatsApp / Call +91 7989010109`,
        `Portal: https://projectverse-9viu.onrender.com/`
      ].join('\n');

      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `GSK_ProjectVerse_Topic_${p.id}.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 500);
      toast('Topic brief downloaded! Ready to share with your guide.', 'success');
    },

    // =====================================================
    // 30-SECOND SMART PROJECT MATCHER QUIZ
    // =====================================================
    openMatcherModal() {
      let modal = document.getElementById('pv-modal-matcher');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'pv-modal-matcher';
        modal.className = 'fixed inset-0 z-50 hidden flex items-start justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto';
        modal.onclick = (e) => { if (e.target === modal) this.closeMatcherModal(); };
        document.body.appendChild(modal);
      }
      this.ensureLoaded().then(() => {
        this.renderMatcherModal();
        modal.classList.remove('hidden');
        refreshIcons();
      });
    },

    closeMatcherModal() {
      const m = document.getElementById('pv-modal-matcher');
      if (m) m.classList.add('hidden');
    },

    setMatcherField(field, value) {
      this.matcher[field] = value;
      this.renderMatcherModal();
    },

    getMatcherResults() {
      if (!this.data) return [];
      const interestObj = MATCHER_INTERESTS.find(i => i.key === this.matcher.interest) || MATCHER_INTERESTS[0];
      const candidates = this.data.projects.map(p => {
        let score = 50;
        const domIdx = interestObj.domains.indexOf(p.domain);
        if (domIdx === 0) score += 32;
        else if (domIdx > 0) score += 20;
        if (p.level === this.matcher.level) score += 12;
        if (p.trending) score += 5;
        if (this.matcher.branch === 'ECE / EEE' && ['iot-embedded', 'energy-environment', 'transport-traffic'].includes(p.domain)) score += 6;
        if (this.matcher.branch === 'AI / ML / DS' && ['data-science', 'healthcare', 'computer-vision', 'nlp-chatbots'].includes(p.domain)) score += 5;
        if (this.matcher.branch === 'MCA / BCA / B.Sc' && ['web-development', 'python-projects', 'java-projects', 'android-development'].includes(p.domain)) score += 5;
        return { project: p, score: Math.min(score, 99) };
      });
      candidates.sort((a, b) => b.score - a.score || a.project.id - b.project.id);
      return candidates.slice(0, 5);
    },

    renderMatcherModal() {
      const modal = document.getElementById('pv-modal-matcher');
      if (!modal) return;
      const branches = ['CSE / IT', 'AI / ML / DS', 'ECE / EEE', 'MCA / BCA / B.Sc'];
      const levels = [
        { k: 'Mini', label: 'Mini Project' },
        { k: 'Major', label: 'Major / Final Year' },
        { k: 'Research', label: 'IEEE / Research' }
      ];
      const matches = this.getMatcherResults();

      modal.innerHTML = `
        <div class="relative w-full max-w-3xl bg-[#090d16] border border-purple-500/40 rounded-2xl shadow-2xl p-6 sm:p-7 my-6 max-h-[calc(100vh-3rem)] overflow-y-auto space-y-5">
          <button type="button" onclick="titleExplorer.closeMatcherModal()" aria-label="Close matcher" class="sticky top-0 float-right z-10 -mt-1 -mr-1 text-slate-300 hover:text-white p-2 rounded-lg bg-slate-800/90 border border-slate-700">
            <i data-lucide="x" class="w-4 h-4"></i>
          </button>

          <div class="pr-10">
            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-200 text-[10px] font-bold uppercase tracking-wider mb-1.5">
              <i data-lucide="wand-2" class="w-3 h-3"></i> Smart 30-Second Matcher
            </span>
            <h3 class="text-2xl font-black font-heading text-white">Find Your Best Final Year Project</h3>
            <p class="text-xs text-slate-400 mt-0.5">Pick your branch, level, and interest — instantly get top-matched projects from all 1,816 titles.</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">1. Your Branch / Stream</div>
              <div class="flex flex-wrap gap-1.5">
                ${branches.map(b => `
                  <button type="button" onclick="titleExplorer.setMatcherField('branch', '${b}')" class="px-3 py-1.5 rounded-lg text-xs font-bold border transition ${this.matcher.branch === b ? 'bg-cyan-500 text-slate-950 border-cyan-400' : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'}">${b}</button>
                `).join('')}
              </div>
            </div>
            <div>
              <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">2. Project Level</div>
              <div class="flex flex-wrap gap-1.5">
                ${levels.map(l => `
                  <button type="button" onclick="titleExplorer.setMatcherField('level', '${l.k}')" class="px-3 py-1.5 rounded-lg text-xs font-bold border transition ${this.matcher.level === l.k ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'}">${l.label}</button>
                `).join('')}
              </div>
            </div>
          </div>

          <div>
            <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">3. What interests you most?</div>
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              ${MATCHER_INTERESTS.map(it => `
                <button type="button" onclick="titleExplorer.setMatcherField('interest', '${it.key}')" class="px-2.5 py-2 rounded-xl text-[11px] font-bold border text-center transition flex flex-col items-center gap-1 ${this.matcher.interest === it.key ? 'bg-purple-600/35 text-white border-purple-400' : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:border-slate-600'}">
                  <i data-lucide="${it.icon}" class="w-4 h-4 ${this.matcher.interest === it.key ? 'text-purple-200' : 'text-cyan-400'}"></i>
                  <span>${it.label}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="space-y-2.5 pt-3 border-t border-slate-800">
            <div class="text-xs font-bold text-emerald-300 uppercase tracking-wider">Top 5 Matches For You</div>
            ${matches.map(({ project: p, score }) => {
              const dom = this.domainBySlug.get(p.domain);
              return `
                <div class="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div class="space-y-1">
                    <div class="flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-black">${score}% Match</span>
                      <span class="font-mono text-slate-400">#${p.id}</span>
                      <span class="text-cyan-400 font-semibold">${esc(dom?.name || p.domain)}</span>
                      <span class="text-slate-500">• ${esc(p.level)}</span>
                    </div>
                    <div class="text-xs sm:text-sm font-bold text-white leading-snug">${esc(p.title)}</div>
                  </div>
                  <div class="flex items-center gap-1.5 flex-shrink-0">
                    <button type="button" onclick="titleExplorer.closeMatcherModal(); titleExplorer.openBlueprintModal(${p.id})" class="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-200 text-[11px] font-bold">Preview</button>
                    <button type="button" onclick="titleExplorer.closeMatcherModal(); titleExplorer.selectForEnquiry(${p.id})" class="px-3 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 text-[11px] font-black">Select</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
      refreshIcons();
    },

    // =====================================================
    // INTEREST MODAL INTEGRATION (ZERO BREAKING CHANGES)
    // =====================================================
    selectForEnquiry(id) {
      const p = this.byId.get(id);
      const a = getApp();
      if (!p || !a) return;
      const domName = this.domainBySlug.get(p.domain)?.name || 'Multi-Domain';
      const catName = CATEGORY_MAP[p.level] || 'Major Projects';

      a.openInterestModal();
      this.applyTitleToModal(p.title, domName, catName, p.id);
    },

    applyTitleToModal(title, domainName, categoryName, refId) {
      const titleEl = document.getElementById('modal-project-title');
      const domEl = document.getElementById('modal-project-domain');
      const inId = document.getElementById('form-project-id');
      const inTitle = document.getElementById('form-project-title');
      const inDom = document.getElementById('form-domain-name');
      const inCat = document.getElementById('form-category-name');
      const catSelect = document.getElementById('form-category-select');

      const formatted = refId ? `[#${refId}] ${title}` : title;
      if (titleEl) titleEl.textContent = formatted;
      if (domEl) domEl.textContent = domainName;
      if (inId) inId.value = '';
      if (inTitle) inTitle.value = formatted;
      if (inDom) inDom.value = domainName;
      if (inCat) inCat.value = categoryName;
      if (catSelect && [...catSelect.options].some(o => o.value === categoryName)) {
        catSelect.value = categoryName;
      }
    },

    toggleModalPicker() {
      this.modalPickerOpen = !this.modalPickerOpen;
      const panel = document.getElementById('pv-modal-picker-panel');
      const chevron = document.getElementById('pv-modal-picker-chevron');
      if (panel) panel.classList.toggle('hidden', !this.modalPickerOpen);
      if (chevron) chevron.style.transform = this.modalPickerOpen ? 'rotate(180deg)' : '';
      if (this.modalPickerOpen) {
        this.ensureLoaded().then(() => this.populateModalDomains());
      }
    },

    resetModalPicker() {
      this.modalPickerOpen = false;
      const panel = document.getElementById('pv-modal-picker-panel');
      const chevron = document.getElementById('pv-modal-picker-chevron');
      if (panel) panel.classList.add('hidden');
      if (chevron) chevron.style.transform = '';
      const filterInp = document.getElementById('pv-modal-title-filter');
      if (filterInp) filterInp.value = '';
      const domSel = document.getElementById('pv-modal-domain-select');
      if (domSel) domSel.value = '';
      const titleSel = document.getElementById('pv-modal-title-select');
      if (titleSel) {
        titleSel.disabled = true;
        titleSel.innerHTML = `<option value="">-- First select a domain above --</option>`;
      }
    },

    populateModalDomains() {
      const domSel = document.getElementById('pv-modal-domain-select');
      if (!domSel || !this.data) return;
      if (domSel.querySelectorAll('optgroup').length > 0) return;
      domSel.innerHTML = this.buildGroupedDomainOptions('', false, 'all');
    },

    onModalDomainChange(slug) {
      const titleSel = document.getElementById('pv-modal-title-select');
      const filterInp = document.getElementById('pv-modal-title-filter');
      if (!titleSel || !this.data) return;
      if (filterInp) filterInp.value = '';

      if (!slug) {
        titleSel.disabled = true;
        titleSel.innerHTML = `<option value="">-- First select a domain above --</option>`;
        return;
      }

      this._fillModalTitles(slug, '');
    },

    onModalTitleFilter(query) {
      const domSel = document.getElementById('pv-modal-domain-select');
      if (!domSel || !domSel.value) return;
      this._fillModalTitles(domSel.value, query);
    },

    _fillModalTitles(slug, query) {
      const titleSel = document.getElementById('pv-modal-title-select');
      if (!titleSel || !this.data) return;
      const q = (query || '').trim().toLowerCase();
      const items = this.data.projects.filter(p =>
        p.domain === slug && (!q || p.title.toLowerCase().includes(q) || String(p.id).includes(q))
      );

      titleSel.disabled = false;
      titleSel.innerHTML =
        `<option value="">-- Choose from ${items.length} project titles --</option>` +
        items.map(p => `<option value="${p.id}">#${p.id} — ${esc(p.title)} [${p.level}]</option>`).join('');
    },

    onModalTitleSelect(idStr) {
      const id = parseInt(idStr, 10);
      const p = this.byId.get(id);
      if (!p) return;
      const domName = this.domainBySlug.get(p.domain)?.name || 'Multi-Domain';
      const catName = CATEGORY_MAP[p.level] || 'Major Projects';
      this.applyTitleToModal(p.title, domName, catName, p.id);
      toast(`Selected #${p.id}! Fill your details to submit.`, 'success');
    },

    // =====================================================
    // SHORTLIST (COMPARE & SEND TO GUIDE / HOD)
    // =====================================================
    toggleShortlist(id) {
      const idx = this.shortlist.indexOf(id);
      if (idx >= 0) {
        this.shortlist.splice(idx, 1);
        toast('Removed from your shortlist.', 'info');
      } else {
        if (this.shortlist.length >= MAX_SHORTLIST) {
          toast(`You can shortlist up to ${MAX_SHORTLIST} titles at a time. Remove one first.`, 'error');
          return;
        }
        this.shortlist.push(id);
        toast(`Added to shortlist (${this.shortlist.length}/${MAX_SHORTLIST})!`, 'success');
      }
      this.saveShortlist();
      if (document.getElementById('pv-te-results-home')) this.renderResults('home');
      if (document.getElementById('pv-te-results-full')) this.renderResults('full');
      const modalBody = document.getElementById('pv-shortlist-modal-body');
      if (modalBody && !document.getElementById('pv-modal-shortlist')?.classList.contains('hidden')) {
        this.renderShortlistModalBody();
      }
    },

    clearShortlist() {
      this.shortlist = [];
      this.saveShortlist();
      if (document.getElementById('pv-te-results-home')) this.renderResults('home');
      if (document.getElementById('pv-te-results-full')) this.renderResults('full');
      this.closeShortlistModal();
      toast('Shortlist cleared.', 'info');
    },

    getShortlistText() {
      return this.shortlist.map((id, i) => {
        const p = this.byId.get(id);
        if (!p) return '';
        const d = this.domainBySlug.get(p.domain)?.name || p.domain;
        return `${i + 1}. [#${p.id}] ${p.title} (${d} • ${p.level})`;
      }).filter(Boolean).join('\n');
    },

    copyShortlist() {
      const txt = `My Shortlisted Final Year Project Titles (GSK PROJECTVERSE):\n\n${this.getShortlistText()}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => toast('Shortlist copied! Paste it in your group or HOD mail.', 'success'));
      }
    },

    sendShortlistWhatsApp() {
      if (!this.shortlist.length) return;
      const msg = encodeURIComponent(
        `Hi GSK ProjectVerse Team! Here are my shortlisted final year project titles:\n\n${this.getShortlistText()}\n\nPlease share abstracts, working demos, and pricing for these.`
      );
      window.open(`https://wa.me/917989010109?text=${msg}`, '_blank', 'noopener');
    },

    enquireShortlist() {
      const a = getApp();
      if (!this.shortlist.length || !a) return;
      const first = this.byId.get(this.shortlist[0]);
      const domName = first ? (this.domainBySlug.get(first.domain)?.name || 'Multi-Domain') : 'Multi-Domain';
      const summary = this.shortlist.length === 1 && first
        ? `[#${first.id}] ${first.title}`
        : `Shortlisted ${this.shortlist.length} Titles (see notes)`;

      this.closeShortlistModal();
      a.openInterestModal();
      this.applyTitleToModal(summary, domName, 'Major Projects', null);
      const notes = document.getElementById('form-message');
      if (notes) {
        notes.value = `My shortlisted project titles:\n${this.getShortlistText()}`;
      }
    },

    renderShortlistBar() {
      document.querySelectorAll('.pv-shortlist-count').forEach(el => {
        el.textContent = String(this.shortlist.length);
      });

      let bar = document.getElementById('pv-shortlist-bar');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'pv-shortlist-bar';
        bar.className = 'fixed bottom-6 left-4 sm:left-6 z-40 hidden';
        document.body.appendChild(bar);
      }

      if (this.shortlist.length === 0) {
        bar.classList.add('hidden');
        return;
      }

      bar.classList.remove('hidden');
      bar.innerHTML = `
        <div class="pv-shortlist-pill flex items-center gap-2 sm:gap-3 px-3.5 py-2.5 rounded-2xl bg-[#090d16]/95 backdrop-blur-xl border border-amber-400/50 shadow-2xl shadow-amber-500/20">
          <div class="flex items-center gap-2 cursor-pointer" onclick="titleExplorer.openShortlistModal()">
            <span class="w-7 h-7 rounded-xl bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center">${this.shortlist.length}</span>
            <div class="leading-tight hidden sm:block">
              <div class="text-xs font-bold text-white">Shortlisted</div>
              <div class="text-[10px] text-amber-300">Max ${MAX_SHORTLIST} for approval</div>
            </div>
          </div>
          <div class="h-6 w-px bg-slate-800 hidden sm:block"></div>
          <button type="button" onclick="titleExplorer.openShortlistModal()" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold transition">View</button>
          <button type="button" onclick="titleExplorer.copyShortlist()" class="hidden sm:inline-flex px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-bold transition">Copy</button>
          <button type="button" onclick="titleExplorer.enquireShortlist()" class="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 text-[11px] font-black transition">Enquire</button>
        </div>
      `;
    },

    openShortlistModal() {
      let modal = document.getElementById('pv-modal-shortlist');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'pv-modal-shortlist';
        modal.className = 'fixed inset-0 z-50 hidden flex items-center justify-center p-4 bg-black/80 backdrop-blur-md';
        modal.onclick = (e) => { if (e.target === modal) this.closeShortlistModal(); };
        modal.innerHTML = `
          <div class="relative w-full max-w-xl bg-[#090d16] border border-amber-500/40 rounded-2xl shadow-2xl p-6 space-y-5">
            <button type="button" onclick="titleExplorer.closeShortlistModal()" class="absolute top-4 right-4 text-slate-400 hover:text-white p-2 rounded-lg bg-slate-800/70">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
            <div>
              <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                <i data-lucide="bookmark" class="w-3 h-3"></i> Guide Approval Shortlist
              </span>
              <h3 class="text-xl font-bold font-heading text-white">Your Shortlisted Project Titles</h3>
              <p class="text-xs text-slate-400 mt-0.5">Save up to ${MAX_SHORTLIST} options to share with your team, faculty guide, or request demos from GSK ProjectVerse.</p>
            </div>
            <div id="pv-shortlist-modal-body" class="space-y-2.5 max-h-[50vh] overflow-y-auto pr-1"></div>
            <div id="pv-shortlist-modal-actions" class="flex flex-wrap gap-2 pt-3 border-t border-slate-800"></div>
          </div>
        `;
        document.body.appendChild(modal);
      }

      this.renderShortlistModalBody();
      modal.classList.remove('hidden');
      refreshIcons();
    },

    renderShortlistModalBody() {
      const body = document.getElementById('pv-shortlist-modal-body');
      const actions = document.getElementById('pv-shortlist-modal-actions');
      if (!body || !actions) return;

      if (this.shortlist.length === 0) {
        body.innerHTML = `<div class="text-center py-8 text-slate-400 text-xs">No titles shortlisted yet. Click the bookmark icon on any project title to save it here!</div>`;
        actions.innerHTML = `<button type="button" onclick="titleExplorer.closeShortlistModal()" class="w-full py-2.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold">Browse Titles</button>`;
        return;
      }

      body.innerHTML = this.shortlist.map((id, i) => {
        const p = this.byId.get(id);
        if (!p) return '';
        const d = this.domainBySlug.get(p.domain)?.name || p.domain;
        return `
          <div class="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-start justify-between gap-3">
            <div class="space-y-1">
              <div class="flex items-center gap-2 text-[10px]">
                <span class="font-mono font-bold text-amber-300">Option ${i + 1}</span>
                <span class="text-slate-500">•</span>
                <span class="font-mono text-slate-400">#${p.id}</span>
                <span class="text-cyan-400 font-semibold">${esc(d)}</span>
              </div>
              <div class="text-xs sm:text-sm font-semibold text-white leading-snug">${esc(p.title)}</div>
            </div>
            <button type="button" onclick="titleExplorer.toggleShortlist(${p.id})" class="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 flex-shrink-0" title="Remove">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        `;
      }).join('');

      actions.innerHTML = `
        <button type="button" onclick="titleExplorer.enquireShortlist()" class="flex-grow px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 text-xs font-black">Enquire All Selected</button>
        <button type="button" onclick="titleExplorer.sendShortlistWhatsApp()" class="px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5">
          <i data-lucide="message-circle" class="w-3.5 h-3.5"></i> WhatsApp
        </button>
        <button type="button" onclick="titleExplorer.copyShortlist()" class="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold">Copy</button>
        <button type="button" onclick="titleExplorer.clearShortlist()" class="px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold">Clear</button>
      `;
      refreshIcons();
    },

    closeShortlistModal() {
      const modal = document.getElementById('pv-modal-shortlist');
      if (modal) modal.classList.add('hidden');
    }
  };

  window.titleExplorer = titleExplorer;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => titleExplorer.ensureLoaded());
  } else {
    titleExplorer.ensureLoaded();
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const modals = [
      ['pv-modal-blueprint', () => titleExplorer.closeBlueprintModal()],
      ['pv-modal-matcher', () => titleExplorer.closeMatcherModal()],
      ['pv-modal-shortlist', () => titleExplorer.closeShortlistModal()],
      ['modal-interest', () => {
        const a = getApp();
        if (a && typeof a.closeInterestModal === 'function') a.closeInterestModal();
      }]
    ];
    for (const [id, closeFn] of modals) {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden')) {
        closeFn();
        return;
      }
    }
  });
})();
