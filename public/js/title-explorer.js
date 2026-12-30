// PROJECTVERSE - Interactive PDF Project Title Explorer (1,016+ Curated Titles)
// Completely modular & additive — connects directly to existing #modal-interest & WhatsApp flow.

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
      home: { domain: '', search: '', chip: 'all', sort: 'recommended', limit: 12, highlightId: null },
      full: { domain: '', search: '', chip: 'all', sort: 'recommended', limit: 24, highlightId: null }
    },

    shortlist: [],
    modalPickerOpen: false,

    async ensureLoaded() {
      if (this.data) return this.data;
      if (this.loadingPromise) return this.loadingPromise;

      this.loadingPromise = fetch('/data/pdf-projects.json')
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
        if (st.domain && p.domain !== st.domain) return false;
        if (st.chip === 'trending' && !p.trending) return false;
        if (st.chip === 'webui' && !p.tags.includes('Web UI')) return false;
        if (st.chip === 'dl' && !p.tags.some(t => ['CNN', 'YOLO', 'GAN', 'Transformer', 'LSTM/RNN', 'Deep Learning'].includes(t))) return false;
        if (['Mini', 'Major', 'Research'].includes(st.chip) && p.level !== st.chip) return false;
        if (q) {
          const domName = (this.domainBySlug.get(p.domain)?.name || '').toLowerCase();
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

      // Home default before selecting any domain/filter: prioritize trending titles across domains
      if (st.sort === 'recommended') {
        list = list.slice().sort((a, b) => {
          if (b.trending !== a.trending) return b.trending ? 1 : -1;
          const aWeb = a.tags.includes('Web UI') ? 1 : 0;
          const bWeb = b.tags.includes('Web UI') ? 1 : 0;
          if (bWeb !== aWeb) return bWeb - aWeb;
          return a.id - b.id;
        });
      } else if (st.sort === 'az') {
        list = list.slice().sort((a, b) => a.title.localeCompare(b.title));
      } else {
        list = list.slice().sort((a, b) => a.id - b.id);
      }

      // If user hit "Surprise Me", float highlighted title to top so they immediately see it
      if (st.highlightId) {
        const idx = list.findIndex(p => p.id === st.highlightId);
        if (idx > 0) {
          const [picked] = list.splice(idx, 1);
          list.unshift(picked);
        }
      }

      return list;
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
      const quickPillsId = `pv-te-domain-pills-${mode}`;

      return `
        <section class="${sectionPad} relative overflow-hidden">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

            <!-- Header -->
            <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
              <div class="max-w-3xl">
                <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-bold tracking-wider uppercase mb-3">
                  <i data-lucide="sparkles" class="w-3.5 h-3.5"></i>
                  <span>NEW • <span id="pv-te-total-badge-${mode}">1,016+</span> Ready Final-Year Project Titles</span>
                </div>
                <${headingTag} class="text-3xl sm:text-4xl ${isCompact ? '' : 'lg:text-5xl'} font-black font-heading text-white tracking-tight">
                  Select Your Project Title <span class="text-gradient-cyan">by Domain</span>
                </${headingTag}>
                <p class="text-slate-400 text-sm mt-2 leading-relaxed">
                  Choose a domain from the dropdown to instantly browse curated Mini, Major &amp; IEEE/Research project titles.
                  Shortlist up to ${MAX_SHORTLIST} topics for college approval or click <strong class="text-slate-200">Select &amp; Enquire</strong> for code, PPT, report &amp; viva support.
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" onclick="titleExplorer.pickRandom('${mode}')" class="px-4 py-2.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/35 border border-purple-500/40 text-purple-200 text-xs font-bold flex items-center gap-1.5 transition">
                  <i data-lucide="shuffle" class="w-3.5 h-3.5"></i>
                  <span>Surprise Me</span>
                </button>
                <button type="button" onclick="titleExplorer.openShortlistModal()" class="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition">
                  <i data-lucide="bookmark" class="w-3.5 h-3.5 text-amber-400"></i>
                  <span>Shortlist (<span class="pv-shortlist-count">0</span>/${MAX_SHORTLIST})</span>
                </button>
                ${isCompact ? `
                  <button type="button" onclick="app.navigate('titles')" class="px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-bold flex items-center gap-1.5 transition">
                    <span>Full Library</span>
                    <i data-lucide="arrow-up-right" class="w-3.5 h-3.5"></i>
                  </button>
                ` : ''}
              </div>
            </div>

            <!-- Interactive Domain Selector & Search Bar -->
            <div class="glass-panel rounded-2xl p-4 sm:p-5 border border-cyan-500/25 shadow-2xl shadow-cyan-500/5 space-y-4 mb-6">
              <div class="grid grid-cols-1 md:grid-cols-12 gap-3">
                <!-- Domain Dropdown (Primary Requested Control) -->
                <div class="md:col-span-5">
                  <label for="pv-te-domain-${mode}" class="block text-[11px] font-bold uppercase tracking-wider text-cyan-300 mb-1.5 flex items-center gap-1.5">
                    <i data-lucide="layers" class="w-3.5 h-3.5"></i>
                    <span>Step 1: Select Domain</span>
                  </label>
                  <div class="relative">
                    <select id="pv-te-domain-${mode}" onchange="titleExplorer.setDomain('${mode}', this.value)" class="pv-te-select w-full appearance-none pl-4 pr-10 py-3 rounded-xl bg-slate-950 border border-cyan-500/40 text-white text-sm font-semibold focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 transition cursor-pointer">
                      <option value="">All Domains (Show Trending Picks)</option>
                    </select>
                    <i data-lucide="chevron-down" class="w-4 h-4 text-cyan-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"></i>
                  </div>
                </div>

                <!-- Live Keyword Search -->
                <div class="md:col-span-4">
                  <label for="pv-te-search-${mode}" class="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                    <i data-lucide="search" class="w-3.5 h-3.5"></i>
                    <span>Step 2: Filter by Keyword / Tech</span>
                  </label>
                  <div class="relative">
                    <input type="text" id="pv-te-search-${mode}" oninput="titleExplorer.setSearch('${mode}', this.value)" placeholder="e.g. cancer, YOLO, chatbot, fraud, Web Interface..." class="w-full pl-4 pr-16 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-cyan-400 transition">
                    <button type="button" id="pv-te-clear-search-${mode}" onclick="titleExplorer.clearSearch('${mode}')" class="hidden absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-300">Clear</button>
                  </div>
                </div>

                <!-- Sort Order -->
                <div class="md:col-span-3">
                  <label for="pv-te-sort-${mode}" class="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Sort By</label>
                  <div class="relative">
                    <select id="pv-te-sort-${mode}" onchange="titleExplorer.setSort('${mode}', this.value)" class="pv-te-select w-full appearance-none pl-4 pr-10 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 text-sm font-semibold focus:outline-none focus:border-cyan-400 transition cursor-pointer">
                      <option value="recommended">Recommended</option>
                      <option value="id">List # Order</option>
                      <option value="az">A – Z</option>
                    </select>
                    <i data-lucide="chevron-down" class="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"></i>
                  </div>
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
              <div id="${quickPillsId}" class="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1 pb-0.5"></div>
            </div>

            <!-- Selected Domain Context Banner -->
            <div id="pv-te-domain-banner-${mode}" class="hidden mb-5 p-4 rounded-2xl bg-gradient-to-r from-cyan-950/50 via-slate-900/90 to-purple-950/40 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"></div>

            <!-- Results Container -->
            <div id="pv-te-results-${mode}">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                ${Array.from({ length: 6 }).map(() => `
                  <div class="h-28 rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse"></div>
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

      const select = document.getElementById(`pv-te-domain-${mode}`);
      if (select) {
        select.innerHTML =
          `<option value="">All Domains (${this.data.totalProjects} Titles)</option>` +
          this.data.domains.map(d =>
            `<option value="${esc(d.slug)}" ${st.domain === d.slug ? 'selected' : ''}>${esc(d.name)} (${d.count})</option>`
          ).join('');
      }

      const pills = document.getElementById(`pv-te-domain-pills-${mode}`);
      if (pills) {
        pills.innerHTML = this.data.domains.map(d => {
          const active = st.domain === d.slug;
          return `
            <button type="button" onclick="titleExplorer.setDomain('${mode}', '${esc(d.slug)}')" class="flex-shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition flex items-center gap-1.5 ${active ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/70' : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-white hover:border-slate-600'}">
              <span>${esc(d.name.split('&')[0].trim())}</span>
              <span class="px-1.5 py-0.5 rounded-full text-[10px] ${active ? 'bg-cyan-400 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'}">${d.count}</span>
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

      // Update domain context banner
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
                <div class="text-sm font-bold text-white">${esc(d?.name || st.domain)}</div>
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
        const label = st.domain || st.search || st.chip !== 'all'
          ? `Showing <strong class="text-white">${visible.length}</strong> of <strong class="text-cyan-300">${filtered.length}</strong> matching titles`
          : `Showing <strong class="text-white">${visible.length}</strong> top picks from <strong class="text-cyan-300">${this.data.totalProjects}</strong> titles — pick a domain above to filter`;
        countEl.innerHTML = label;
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
              <span>Explore Full ${this.data.totalProjects}-Title Library</span>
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
        `Hi ProjectVerse, I selected Project #${p.id}: "${p.title}" (${dom?.name || p.domain}). Please share the abstract, working demo, PPT/report, and pricing details.`
      );

      return `
        <article class="pv-title-card group rounded-2xl p-4 bg-slate-950/75 border ${isHighlighted ? 'border-purple-400 pv-pick-glow' : saved ? 'border-amber-400/70 bg-amber-500/[0.04]' : 'border-slate-800/90 hover:border-cyan-400/60'} transition-all duration-200 flex flex-col justify-between gap-3">
          <div class="space-y-2.5">
            <!-- Top Badges Row -->
            <div class="flex items-start justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700/80 text-[10px] font-mono font-bold text-slate-400">#${String(p.id).padStart(3, '0')}</span>
                <span class="px-2 py-0.5 rounded-md border text-[10px] font-bold ${lvlCls}">${esc(p.level)}</span>
                ${p.trending ? `<span class="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold">🔥 Trending</span>` : ''}
                ${isHighlighted ? `<span class="px-2 py-0.5 rounded-md bg-purple-500/25 border border-purple-400/50 text-purple-200 text-[10px] font-bold">✨ Suggested Pick</span>` : ''}
              </div>
              <button type="button" onclick="titleExplorer.toggleShortlist(${p.id})" title="${saved ? 'Remove from Shortlist' : 'Add to Shortlist'}" class="p-1.5 rounded-lg border transition flex-shrink-0 ${saved ? 'bg-amber-400/20 border-amber-400/60 text-amber-300' : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-amber-300 hover:border-amber-500/40'}">
                <i data-lucide="bookmark" class="w-3.5 h-3.5 ${saved ? 'fill-current' : ''}"></i>
              </button>
            </div>

            <!-- Title -->
            <h3 class="text-sm font-bold text-white leading-snug group-hover:text-cyan-200 transition">
              ${esc(p.title)}
            </h3>

            <!-- Domain & Tech Tags -->
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[10px] font-semibold text-cyan-400/90">${esc(dom?.name || p.domain)}</span>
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
    setDomain(mode, slug) {
      const st = this.state[mode];
      st.domain = slug;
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
      if (domSel.options.length > 1) return;
      domSel.innerHTML =
        `<option value="">-- Select a Domain (${this.data.domains.length} domains) --</option>` +
        this.data.domains.map(d =>
          `<option value="${esc(d.slug)}">${esc(d.name)} (${d.count} titles)</option>`
        ).join('');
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
      // Re-render any mounted explorer views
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
      const txt = `My Shortlisted Final Year Project Titles (PROJECTVERSE):\n\n${this.getShortlistText()}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => toast('Shortlist copied! Paste it in your group or HOD mail.', 'success'));
      }
    },

    sendShortlistWhatsApp() {
      if (!this.shortlist.length) return;
      const msg = encodeURIComponent(
        `Hi ProjectVerse Team! Here are my shortlisted final year project titles:\n\n${this.getShortlistText()}\n\nPlease share abstracts, working demos, and pricing for these.`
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
              <p class="text-xs text-slate-400 mt-0.5">Save up to ${MAX_SHORTLIST} options to share with your team, faculty guide, or request demos from ProjectVerse.</p>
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

  // Preload catalog quietly in background so dropdowns open instantly
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => titleExplorer.ensureLoaded());
  } else {
    titleExplorer.ensureLoaded();
  }

  // Close interest/shortlist modals cleanly on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const sl = document.getElementById('pv-modal-shortlist');
      if (sl && !sl.classList.contains('hidden')) {
        titleExplorer.closeShortlistModal();
        return;
      }
      const mi = document.getElementById('modal-interest');
      const a = getApp();
      if (mi && !mi.classList.contains('hidden') && a && typeof a.closeInterestModal === 'function') {
        a.closeInterestModal();
      }
    }
  });
})();
