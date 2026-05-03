/* ============================================
   ToolFlow — Application Core
   Router, Views, Interactions
   ============================================ */

(function () {
  'use strict';

  const app = document.getElementById('app');
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');
  const toastContainer = document.getElementById('toastContainer');

  // ─── Hamburger Menu ───
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    navLinks.classList.toggle('open');
  });

  // Close mobile menu on link click
  navLinks.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') {
      hamburger.classList.remove('open');
      navLinks.classList.remove('open');
    }
  });

  // ─── Toast System ───
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // ─── Router ───
  function getRoute() {
    const hash = location.hash || '#/';
    return hash.slice(1) || '/';
  }

  function navigate() {
    const route = getRoute();
    updateNav(route);

    if (route.startsWith('/tool/')) {
      const slug = route.replace('/tool/', '');
      renderToolView(slug);
    } else if (route === '/about') {
      renderAbout();
    } else if (route === '/contact') {
      renderContact();
    } else if (route === '/tools') {
      renderHomepage('tools');
    } else {
      renderHomepage();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateNav(route) {
    document.querySelectorAll('.navbar-links a').forEach(a => {
      const nav = a.dataset.nav;
      a.classList.toggle('active',
        (nav === 'home' && (route === '/' || route === '')) ||
        (nav === 'tools' && route === '/tools') ||
        (nav === 'about' && route === '/about') ||
        (nav === 'contact' && route === '/contact')
      );
    });
  }

  window.addEventListener('hashchange', navigate);
  window.addEventListener('load', navigate);

  // ─── Homepage View ───
  let currentFilter = 'all';
  let searchQuery = '';

  function renderHomepage(section) {
    const html = `
      <div class="page-container view-enter">
        ${section !== 'tools' ? `
        <div class="hero">
          <span class="hero-badge">⚡ Free & Fast Online Tools</span>
          <h1>All Your <span>Productivity Tools</span><br>In One Place</h1>
          <p>Convert PDFs, compress images, clean text, and more — instantly in your browser. No uploads to servers, no signups.</p>
        </div>

        <div class="featured-upload" id="featuredUpload">
          <span class="featured-upload-icon">📁</span>
          <h3>Drop any file here to get started</h3>
          <p>We'll automatically detect the best tool for your file</p>
        </div>

        <div class="ad-placeholder">Advertisement Space</div>
        ` : `
        <div class="hero" style="padding-bottom:24px">
          <h1>All <span>Tools</span></h1>
          <p>Browse our complete collection of free online tools</p>
        </div>
        `}

        <div class="search-wrapper">
          <span class="search-icon">🔍</span>
          <input type="text" class="search-bar" id="searchBar" placeholder="Search tools..." value="${searchQuery}">
        </div>

        <div class="category-filters" id="categoryFilters">
          <button class="filter-pill ${currentFilter === 'all' ? 'active' : ''}" data-cat="all">All Tools</button>
          <button class="filter-pill ${currentFilter === 'pdf' ? 'active' : ''}" data-cat="pdf">📄 PDF</button>
          <button class="filter-pill ${currentFilter === 'image' ? 'active' : ''}" data-cat="image">🖼️ Image</button>
          <button class="filter-pill ${currentFilter === 'text' ? 'active' : ''}" data-cat="text">📝 Text</button>
          <button class="filter-pill ${currentFilter === 'extra' ? 'active' : ''}" data-cat="extra">⚡ Extra</button>
        </div>

        <div class="tool-cards-list" id="toolCardsList"></div>

        <div class="ad-placeholder" style="margin-top:40px">Advertisement Space</div>
      </div>`;

    app.innerHTML = html;
    renderToolCards();
    bindHomepageEvents();
  }

  function renderToolCards() {
    const container = document.getElementById('toolCardsList');
    if (!container) return;

    let filtered = TOOLS.filter(t => {
      const matchCat = currentFilter === 'all' || t.category === currentFilter;
      const matchSearch = !searchQuery ||
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });

    if (filtered.length === 0) {
      container.innerHTML = `<div class="no-results"><span>🔍</span><p>No tools found. Try a different search or filter.</p></div>`;
      return;
    }

    // Group by category
    const categories = { pdf: 'PDF Tools', image: 'Image Tools', text: 'Text Tools', extra: 'Extra Tools' };
    let html = '';
    let lastCat = '';

    filtered.forEach(tool => {
      if (currentFilter === 'all' && tool.category !== lastCat) {
        html += `<div class="category-label">${categories[tool.category] || tool.category}</div>`;
        lastCat = tool.category;
      }
      html += `
        <div class="tool-card" data-slug="${tool.slug}" id="card-${tool.slug}">
          <div class="tool-card-icon">${tool.icon}</div>
          <div class="tool-card-info">
            <h3>${tool.name}</h3>
            <p>${tool.description}</p>
          </div>
          <button class="tool-card-btn">Open Tool →</button>
        </div>`;
    });

    container.innerHTML = html;

    // Card click handlers
    container.querySelectorAll('.tool-card').forEach(card => {
      card.addEventListener('click', () => {
        location.hash = `/tool/${card.dataset.slug}`;
      });
    });
  }

  function bindHomepageEvents() {
    // Search
    const searchBar = document.getElementById('searchBar');
    if (searchBar) {
      searchBar.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderToolCards();
      });
      searchBar.focus();
    }

    // Category filters
    const filters = document.getElementById('categoryFilters');
    if (filters) {
      filters.addEventListener('click', (e) => {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;
        currentFilter = pill.dataset.cat;
        filters.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        renderToolCards();
      });
    }

    // Featured upload
    const featuredUpload = document.getElementById('featuredUpload');
    if (featuredUpload) {
      featuredUpload.addEventListener('dragover', (e) => { e.preventDefault(); featuredUpload.classList.add('drag-over'); });
      featuredUpload.addEventListener('dragleave', () => featuredUpload.classList.remove('drag-over'));
      featuredUpload.addEventListener('drop', (e) => {
        e.preventDefault();
        featuredUpload.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file) autoDetectTool(file);
      });
      featuredUpload.addEventListener('click', () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.onchange = () => { if (input.files[0]) autoDetectTool(input.files[0]); };
        input.click();
      });
    }
  }

  function autoDetectTool(file) {
    const ext = '.' + file.name.split('.').pop().toLowerCase();
    const mime = file.type;
    let match = TOOLS.find(t => {
      if (!t.acceptedMime) return false;
      return t.acceptedMime.includes(mime) || (t.acceptedTypes && t.acceptedTypes.includes(ext));
    });
    if (match) {
      location.hash = `/tool/${match.slug}`;
      // Store file for auto-load
      window._pendingFile = file;
    } else {
      showToast('No matching tool found for this file type.', 'warning');
    }
  }

  // ─── Tool View ───
  function renderToolView(slug) {
    const tool = TOOLS.find(t => t.slug === slug);
    if (!tool) {
      app.innerHTML = `<div class="page-container view-enter"><div class="no-results"><span>❌</span><p>Tool not found.</p></div></div>`;
      return;
    }

    let inputHTML = '';
    if (tool.inputType === 'file') {
      inputHTML = `
        <div class="upload-zone" id="uploadZone">
          <span class="upload-zone-icon">📁</span>
          <h3>Drop your file here or click to browse</h3>
          <p>Accepted: ${tool.acceptedTypes} · Max: ${formatSize(tool.maxSize)}${tool.multiple ? ' · Multiple files allowed' : ''}</p>
          <input type="file" id="fileInput" accept="${tool.acceptedTypes}" ${tool.multiple ? 'multiple' : ''}>
        </div>
        <div id="optionsArea"></div>`;
    } else if (tool.inputType === 'textarea') {
      inputHTML = `<textarea class="text-input-area" id="textInput" placeholder="${tool.placeholder || 'Enter your text here...'}"></textarea>`;
    } else if (tool.inputType === 'text') {
      inputHTML = `<input type="text" class="tool-input" id="textInput" placeholder="${tool.placeholder || 'Enter text here...'}">`;
    }

    const html = `
      <div class="page-container view-enter">
        <div class="tool-view">
          <div class="tool-view-header">
            <button class="back-btn" id="backBtn">← Back to Tools</button>
            <span class="tool-view-icon">${tool.icon}</span>
            <h1>${tool.name}</h1>
            <p>${tool.description}</p>
          </div>

          ${inputHTML}

          <div id="actionsArea" class="mt-16"></div>

          ${(tool.inputType !== 'file' && !tool.hasActions) ? `<button class="btn-primary mt-16" id="processBtn">Process →</button>` : ''}

          <div id="processingState" class="hidden">
            <div class="processing-state">
              <div class="spinner"></div>
              <p>Processing your ${tool.inputType === 'file' ? 'file' : 'input'}...</p>
            </div>
          </div>

          <div id="resultArea" class="hidden"></div>
        </div>

        <div class="ad-placeholder">Advertisement Space</div>
      </div>`;

    app.innerHTML = html;
    bindToolViewEvents(tool);
  }

  function bindToolViewEvents(tool) {
    const backBtn = document.getElementById('backBtn');
    backBtn.addEventListener('click', () => { location.hash = '/'; });

    // Render options if tool has them
    if (tool.hasOptions && tool.renderOptions) {
      const optionsArea = document.getElementById('optionsArea');
      if (optionsArea) tool.renderOptions(optionsArea);
    }

    // Render custom actions if tool has them
    if (tool.hasActions && tool.renderActions) {
      const actionsArea = document.getElementById('actionsArea');
      if (actionsArea) {
        tool.renderActions(actionsArea);
        // Bind action buttons (URL encoder/decoder)
        const encodeBtn = document.getElementById('encodeBtn');
        const decodeBtn = document.getElementById('decodeBtn');
        if (encodeBtn) encodeBtn.addEventListener('click', () => processInput(tool, 'encode'));
        if (decodeBtn) decodeBtn.addEventListener('click', () => processInput(tool, 'decode'));
      }
    }

    if (tool.inputType === 'file') {
      const uploadZone = document.getElementById('uploadZone');
      const fileInput = document.getElementById('fileInput');

      uploadZone.addEventListener('click', () => fileInput.click());
      uploadZone.addEventListener('dragover', (e) => { e.preventDefault(); uploadZone.classList.add('drag-over'); });
      uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'));
      uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadZone.classList.remove('drag-over');
        handleFiles(tool, e.dataTransfer.files);
      });

      fileInput.addEventListener('change', () => {
        if (fileInput.files.length) handleFiles(tool, fileInput.files);
      });

      // Auto-load pending file
      if (window._pendingFile) {
        const f = window._pendingFile;
        window._pendingFile = null;
        setTimeout(() => handleFiles(tool, [f]), 300);
      }
    } else {
      const processBtn = document.getElementById('processBtn');
      if (processBtn) {
        processBtn.addEventListener('click', () => processInput(tool));
      }
      // Enter key for single-line input
      const textInput = document.getElementById('textInput');
      if (textInput && tool.inputType === 'text') {
        textInput.addEventListener('keypress', (e) => {
          if (e.key === 'Enter') processInput(tool);
        });
      }
    }
  }

  function handleFiles(tool, files) {
    const fileList = Array.from(files);

    // Validate
    for (const file of fileList) {
      if (tool.acceptedMime && !tool.acceptedMime.includes(file.type)) {
        const ext = '.' + file.name.split('.').pop().toLowerCase();
        if (!tool.acceptedTypes.includes(ext)) {
          showToast(`Invalid file type. Accepted: ${tool.acceptedTypes}`, 'error');
          return;
        }
      }
      if (file.size > tool.maxSize) {
        showToast(`File too large. Maximum: ${formatSize(tool.maxSize)}`, 'error');
        return;
      }
    }

    // Update upload zone
    const uploadZone = document.getElementById('uploadZone');
    if (uploadZone) {
      const names = fileList.map(f => f.name).join(', ');
      uploadZone.innerHTML = `
        <span class="upload-zone-icon">✅</span>
        <h3>${fileList.length > 1 ? `${fileList.length} files selected` : fileList[0].name}</h3>
        <p>${fileList.map(f => formatSize(f.size)).join(' + ')}</p>`;
    }

    // Process
    runProcess(tool, tool.multiple ? fileList : fileList[0]);
  }

  function processInput(tool, action) {
    const textInput = document.getElementById('textInput');
    if (!textInput) return;
    runProcess(tool, textInput.value, action);
  }

  async function runProcess(tool, input, action) {
    const processingState = document.getElementById('processingState');
    const resultArea = document.getElementById('resultArea');
    processingState.classList.remove('hidden');
    resultArea.classList.add('hidden');

    try {
      const result = action ? await tool.process(input, action) : await tool.process(input);
      // Small delay for UX feedback
      await new Promise(r => setTimeout(r, 400));
      processingState.classList.add('hidden');
      renderResult(result, tool);
      showToast('Processing complete!', 'success');
    } catch (err) {
      processingState.classList.add('hidden');
      showToast(err.message || 'An error occurred during processing.', 'error');
    }
  }

  function renderResult(result, tool) {
    const resultArea = document.getElementById('resultArea');

    let statsHTML = '';
    if (result.stats) {
      statsHTML = `<div class="result-stats">${Object.entries(result.stats).map(([k, v]) =>
        `<div class="result-stat"><strong>${k}:</strong> ${v}</div>`
      ).join('')}</div>`;
    }

    let previewHTML = '';
    if (result.previewUrl) {
      previewHTML = `<div class="result-preview"><img src="${result.previewUrl}" alt="Result preview"></div>`;
    } else if (result.preview) {
      previewHTML = `<div class="result-preview">${escapeHtml(result.preview)}</div>`;
    }

    let actionsHTML = '<div class="result-actions">';
    if (!result.noDownload) {
      actionsHTML += `<button class="btn-primary" id="downloadBtn">⬇ Download</button>`;
    }
    if (result.copyText) {
      actionsHTML += `<button class="btn-secondary" id="copyBtn">📋 Copy to Clipboard</button>`;
    }
    if (result.allBlobs) {
      actionsHTML += `<button class="btn-secondary" id="downloadAllBtn">⬇ Download All (${result.allBlobs.length} files)</button>`;
    }
    actionsHTML += '</div>';

    resultArea.innerHTML = `
      <div class="result-area">
        <h3>✅ Done!</h3>
        ${statsHTML}
        ${previewHTML}
        ${actionsHTML}
      </div>`;
    resultArea.classList.remove('hidden');

    // Download button
    const downloadBtn = document.getElementById('downloadBtn');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        const url = URL.createObjectURL(result.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = result.filename;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Download started!', 'success');
      });
    }

    // Copy button
    const copyBtn = document.getElementById('copyBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(result.copyText).then(() => {
          showToast('Copied to clipboard!', 'success');
        }).catch(() => {
          showToast('Failed to copy.', 'error');
        });
      });
    }

    // Download all (split PDF)
    const downloadAllBtn = document.getElementById('downloadAllBtn');
    if (downloadAllBtn && result.allBlobs) {
      downloadAllBtn.addEventListener('click', () => {
        result.allBlobs.forEach((item, i) => {
          setTimeout(() => {
            const url = URL.createObjectURL(item.blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = item.name;
            a.click();
            URL.revokeObjectURL(url);
          }, i * 300);
        });
        showToast(`Downloading ${result.allBlobs.length} files...`, 'success');
      });
    }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML.replace(/\n/g, '<br>');
  }

  // ─── About Page ───
  function renderAbout() {
    app.innerHTML = `
      <div class="page-container view-enter">
        <div class="static-page">
          <h1>⚡ Next-Generation Online Tools Platform</h1>
          <p>We are building a powerful ecosystem of fast, secure, and intelligent online tools designed to simplify digital workflows for individuals, creators, and businesses worldwide.</p>
          <p>Our platform delivers high-performance utilities for file conversion, image processing, and text optimization — all running <strong>مباشرة داخل المتصفح بدون رفع الملفات إلى الخوادم، لضمان أقصى درجات الخصوصية والسرعة.</strong></p>
          <p>Driven by innovation, we continuously integrate modern technologies including AI-powered processing, automation, and performance optimization to provide a seamless and efficient user experience.</p>
          <ul style="list-style: none; padding: 0; margin: 20px 0;">
            <li style="margin-bottom: 10px;">🌍 <strong>Trusted by users worldwide</strong></li>
            <li style="margin-bottom: 10px;">⚡ <strong>Instant processing — no delays</strong></li>
            <li style="margin-bottom: 10px;">🔒 <strong>Privacy-first architecture — your files stay on your device</strong></li>
            <li style="margin-bottom: 10px;">🚀 <strong>Constantly evolving with new tools and features</strong></li>
          </ul>
          <p><strong>Our mission is simple:</strong><br>To make advanced digital tools accessible, fast, and reliable for everyone — without complexity.</p>
          <p>Whether you're a student, developer, designer, or entrepreneur, our platform is built to help you work smarter and faster.</p>
          <p><em>— Building the future of online productivity.</em></p>
        </div>
      </div>`;
  }

  // ─── Contact Page ───
  function renderContact() {
    app.innerHTML = `
      <div class="page-container view-enter">
        <div class="static-page">
          <h1>Contact Us</h1>
          <p>Have feedback, a bug report, or a tool request? We'd love to hear from you.</p>
          <div class="contact-form">
            <input type="text" class="tool-input" placeholder="Your Name" id="contactName">
            <input type="email" class="tool-input" placeholder="Your Email" id="contactEmail">
            <textarea class="text-input-area" placeholder="Your Message" id="contactMessage" style="min-height:150px"></textarea>
            <button class="btn-primary" id="contactSubmit">Send Message →</button>
          </div>
        </div>
      </div>`;

    document.getElementById('contactSubmit').addEventListener('click', () => {
      const name = document.getElementById('contactName').value;
      const email = document.getElementById('contactEmail').value;
      const msg = document.getElementById('contactMessage').value;
      if (!name || !email || !msg) {
        showToast('Please fill in all fields.', 'error');
        return;
      }
      showToast('Message sent! We\'ll get back to you soon.', 'success');
      document.getElementById('contactName').value = '';
      document.getElementById('contactEmail').value = '';
      document.getElementById('contactMessage').value = '';
    });
  }

})();
