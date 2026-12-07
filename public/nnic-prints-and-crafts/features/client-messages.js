/**
 * features/client-messages.js
 * In-app messaging interface for customers / clients (User Perspective)
 * Allows customers to chat with NNic Main Business (ADM-001) and Partner Businesses (PTR-xxx).
 * Features live loading circle, search, instant message dispatch, and auto-refresh.
 */
(function () {
  'use strict';

  // API Endpoint Resolver
  const API_ENDPOINT = (function () {
    const loc = window.location;
    if (loc.port === '5500' || (loc.port && loc.port !== '80' && loc.port !== '8000')) {
      return 'http://127.0.0.1/FINAL-PROJECT/public/nnic-prints-and-crafts/features/shop-api.php';
    }
    return '../features/shop-api.php';
  })();

  let activeAdminId = null;
  let activeBusiness = null;
  let allConversations = [];
  let pollTimer = null;
  let isSending = false;

  // Retrieve current logged-in client ID or default to CLT-0001
  function getCurrentClientId() {
    try {
      const u = localStorage.getItem('nnic_current_user') || sessionStorage.getItem('nnic_current_user');
      if (u) {
        const parsed = JSON.parse(u);
        return parsed.id || parsed.clientId || parsed.CLIENT_ID || 'CLT-0001';
      }
    } catch (e) {}
    return 'CLT-0001';
  }

  function esc(s) {
    const d = document.createElement('div');
    d.textContent = s == null ? '' : s;
    return d.innerHTML;
  }

  // Loading Circle Spinner
  function renderSpinner(text) {
    return `
      <div class="d-flex flex-column align-items-center justify-content-center p-5 text-muted h-100">
        <div class="spinner-border text-danger mb-3" style="width: 2.5rem; height: 2.5rem;" role="status">
          <span class="visually-hidden">Loading...</span>
        </div>
        <div class="small fw-semibold text-secondary">${esc(text || 'Loading...')}</div>
      </div>
    `;
  }

  // Avatar helper
  function av(initials, size, isMain) {
    const s = size || 40;
    const bgStyle = isMain
      ? 'background: linear-gradient(135deg, #e83e8c 0%, #d63384 100%); color: #fff;'
      : 'background: linear-gradient(135deg, #495057 0%, #343a40 100%); color: #fff;';

    return `
      <div class="rounded-circle fw-bold d-flex align-items-center justify-content-center flex-shrink-0 shadow-sm"
           style="width:${s}px; height:${s}px; font-size:${s * 0.38}px; ${bgStyle}">
        ${esc(initials || '?')}
      </div>
    `;
  }

  // Render left column of conversation threads
  function renderConversationsList(list) {
    const listEl = document.getElementById('messagingThreadsList');
    if (!listEl) return;

    if (!list || !list.length) {
      listEl.innerHTML = '<div class="p-4 text-center text-muted small">No businesses available for chat.</div>';
      return;
    }

    const html = list.map(c => {
      const id = c.id;
      const isMain = id === 'ADM-001';
      const name = c.name;
      const initials = c.initials;
      const lastMsg = c.lastMessage || 'No messages yet';
      const isActive = id === activeAdminId;
      const badgeText = isMain ? 'Official Desk' : 'Partner Artisan';
      const badgeClass = isMain ? 'bg-danger-subtle text-danger border border-danger-subtle' : 'bg-secondary-subtle text-secondary border border-secondary-subtle';

      return `
        <div class="messaging-thread-item d-flex align-items-start gap-3 p-3 border-bottom text-decoration-none text-body ${isActive ? 'active' : ''}"
             data-id="${esc(id)}" style="cursor: pointer; transition: all .15s ease;">
          ${av(initials, 44, isMain)}
          <div class="flex-grow-1 overflow-hidden">
            <div class="d-flex justify-content-between align-items-baseline mb-1">
              <span class="fw-bold text-truncate text-dark" style="max-width: 150px;">${esc(name)}</span>
              <span class="badge ${badgeClass}" style="font-size: 0.65rem;">${esc(badgeText)}</span>
            </div>
            <div class="text-muted small text-truncate conv-last-msg mb-1" style="font-size: 0.82rem;">
              ${esc(lastMsg)}
            </div>
            <div class="d-flex justify-content-between align-items-center">
              <span class="badge bg-light text-muted border font-monospace" style="font-size: 0.65rem;">${esc(id)}</span>
              <span class="text-success small" style="font-size: 0.72rem;">
                <i class="bi bi-circle-fill me-1" style="font-size: 0.5rem;"></i>Active
              </span>
            </div>
          </div>
        </div>
      `;
    }).join('');

    listEl.innerHTML = html;

    // Attach click events
    listEl.querySelectorAll('.messaging-thread-item').forEach(el => {
      el.addEventListener('click', function () {
        const bid = this.getAttribute('data-id');
        selectConversation(bid);
      });
    });
  }

  // Switch to selected business conversation
  function selectConversation(adminId, skipSpinner) {
    activeAdminId = adminId;
    const clientId = getCurrentClientId();

    // Update active highlight in list
    const listEl = document.getElementById('messagingThreadsList');
    if (listEl) {
      listEl.querySelectorAll('.messaging-thread-item').forEach(el => {
        el.classList.toggle('active', el.getAttribute('data-id') === adminId);
      });
    }

    const headerEl = document.getElementById('activeChatHeader');
    const bodyEl = document.getElementById('siteMsgBody');

    // Show loading circle spinner if requested
    if (!skipSpinner && bodyEl) {
      bodyEl.innerHTML = renderSpinner('Loading conversation messages...');
    }

    // Fetch conversation thread
    fetch(`${API_ENDPOINT}?action=client-thread&client_id=${encodeURIComponent(clientId)}&admin_id=${encodeURIComponent(adminId)}`)
      .then(res => res.json())
      .then(data => {
        activeBusiness = data;

        // Render Chat Header
        if (headerEl) {
          const isMain = data.adminId === 'ADM-001';
          const badgeClass = isMain ? 'bg-danger text-white' : 'bg-secondary text-white';
          const deskName = isMain ? 'Main Office & Studio' : 'Artisan Workshop';

          headerEl.innerHTML = `
            <div class="d-flex align-items-center gap-3">
              ${av(data.initials, 42, isMain)}
              <div>
                <h6 class="mb-0 fw-bold text-dark d-flex align-items-center gap-2">
                  <span>${esc(data.businessName)}</span>
                  <span class="badge ${badgeClass}" style="font-size: 0.68rem;">${esc(data.badge)}</span>
                </h6>
                <div class="small text-muted d-flex align-items-center gap-2" style="font-size: 0.78rem;">
                  <span class="text-success"><i class="bi bi-circle-fill me-1" style="font-size: 0.5rem;"></i>Representative Desk Online</span>
                  <span>&middot;</span>
                  <span>${esc(deskName)}</span>
                  <span>&middot;</span>
                  <span class="font-monospace text-secondary">${esc(data.adminId)}</span>
                </div>
              </div>
            </div>
            <div class="d-none d-md-block text-end">
              <span class="badge bg-light text-secondary border font-monospace px-2 py-1">
                Client ID: ${esc(clientId)}
              </span>
            </div>
          `;
        }

        // Render message stream
        renderMessagesStream(data.messages || [], data.businessName, data.initials, data.adminId === 'ADM-001');

        // Focus input
        const input = document.getElementById('siteMsgInput');
        if (input && !skipSpinner) {
          input.focus();
        }
      })
      .catch(err => {
        if (bodyEl && !skipSpinner) {
          bodyEl.innerHTML = `
            <div class="m-auto text-center text-danger small py-5">
              <i class="bi bi-exclamation-triangle fs-2 mb-2 d-block"></i>
              Could not load messages. Please check your connection and try again.
            </div>
          `;
        }
      });
  }

  // Render chat bubble messages
  function renderMessagesStream(messages, businessName, initials, isMain) {
    const bodyEl = document.getElementById('siteMsgBody');
    if (!bodyEl) return;

    if (!messages.length) {
      bodyEl.innerHTML = `
        <div class="m-auto text-center text-muted small py-5 px-3" style="max-width: 480px;">
          <div class="mb-3 text-secondary opacity-50">
            <i class="bi bi-chat-dots" style="font-size: 3rem;"></i>
          </div>
          <h6 class="fw-bold text-dark mb-1">Direct Chat with ${esc(businessName)}</h6>
          <p class="text-secondary small mb-3">
            No previous messages recorded in this channel. Feel free to ask about custom requests, order progress, product specifications, or delivery coordinates.
          </p>
          <span class="badge bg-light text-secondary border px-3 py-2">
            Send a message below to start chatting
          </span>
        </div>
      `;
      return;
    }

    let html = `
      <div class="text-center my-2">
        <span class="badge bg-white text-secondary border shadow-xs fw-normal px-3 py-1" style="font-size: 0.75rem;">
          <i class="bi bi-shield-check text-success me-1"></i> Official conversation thread with ${esc(businessName)}
        </span>
      </div>
    `;

    html += messages.map(m => {
      const isMe = m.sender === 'me' || m.senderType === 'client';
      const text = m.text || m[1] || '';

      if (isMe) {
        // Customer / User bubble (Right side - NNic Crimson Theme)
        return `
          <div class="d-flex align-items-end justify-content-end mb-3">
            <div class="d-flex flex-column align-items-end" style="max-width: 75%;">
              <div class="text-muted small me-2 mb-1" style="font-size: 0.72rem;">
                You &middot; Customer
              </div>
              <div class="p-3 rounded-4 text-white shadow-sm"
                   style="background: linear-gradient(135deg, #d63384 0%, #c2185b 100%); word-break: break-word; font-size: 0.93rem; border-bottom-right-radius: 4px !important;">
                ${esc(text)}
              </div>
            </div>
          </div>
        `;
      } else {
        // Business Representative bubble (Left side)
        return `
          <div class="d-flex align-items-start gap-2 mb-3">
            ${av(initials, 32, isMain)}
            <div style="max-width: 75%;">
              <div class="text-muted small ms-2 mb-1" style="font-size: 0.72rem;">
                ${esc(businessName)} &middot; Representative
              </div>
              <div class="p-3 rounded-4 bg-white text-dark border shadow-sm"
                   style="word-break: break-word; font-size: 0.93rem; border-top-left-radius: 4px !important;">
                ${esc(text)}
              </div>
            </div>
          </div>
        `;
      }
    }).join('');

    // Keep scroll position if user scrolled up, otherwise scroll to bottom
    const isAtBottom = bodyEl.scrollHeight - bodyEl.scrollTop - bodyEl.clientHeight < 120;
    bodyEl.innerHTML = html;
    if (isAtBottom || messages.length <= 4) {
      bodyEl.scrollTop = bodyEl.scrollHeight;
    }
  }

  // Handle sending a message
  function handleSendMessage() {
    if (isSending) return;
    const input = document.getElementById('siteMsgInput');
    if (!input || !activeAdminId) return;

    const text = input.value.trim();
    if (!text) {
      input.focus();
      return;
    }

    const clientId = getCurrentClientId();
    const currentAdmin = activeAdminId;
    isSending = true;

    // Optimistically clear input
    input.value = '';

    // Optimistically render bubble into stream
    const bodyEl = document.getElementById('siteMsgBody');
    if (bodyEl) {
      const bubbleHtml = `
        <div class="d-flex align-items-end justify-content-end mb-3">
          <div class="d-flex flex-column align-items-end" style="max-width: 75%;">
            <div class="text-muted small me-2 mb-1" style="font-size: 0.72rem;">
              You &middot; Customer
            </div>
            <div class="p-3 rounded-4 text-white shadow-sm"
                 style="background: linear-gradient(135deg, #d63384 0%, #c2185b 100%); word-break: break-word; font-size: 0.93rem; border-bottom-right-radius: 4px !important;">
              ${esc(text)}
            </div>
          </div>
        </div>
      `;
      // If empty state was showing, replace it
      if (bodyEl.querySelector('.text-secondary.opacity-50')) {
        bodyEl.innerHTML = bubbleHtml;
      } else {
        bodyEl.insertAdjacentHTML('beforeend', bubbleHtml);
      }
      bodyEl.scrollTop = bodyEl.scrollHeight;
    }

    // Update snippet in left conversation list
    const itemEl = document.querySelector(`.messaging-thread-item[data-id="${currentAdmin}"] .conv-last-msg`);
    if (itemEl) {
      itemEl.textContent = text;
    }

    // POST to backend API
    const formData = new FormData();
    formData.append('client_id', clientId);
    formData.append('admin_id', currentAdmin);
    formData.append('text', text);

    fetch(`${API_ENDPOINT}?action=client-send-message`, {
      method: 'POST',
      body: formData
    })
      .then(res => res.json())
      .then(res => {
        isSending = false;
        // Re-sync thread quietly
        selectConversation(currentAdmin, true);
      })
      .catch(err => {
        isSending = false;
        alert('Failed to send message. Please verify your connection.');
      });
  }

  // Initialize Client Messenger
  function initClientMessenger() {
    const listEl = document.getElementById('messagingThreadsList');
    const bodyEl = document.getElementById('siteMsgBody');

    // 1. Show Loading Circle Spinners
    if (listEl) {
      listEl.innerHTML = renderSpinner('Loading store and partner desks...');
    }
    if (bodyEl) {
      bodyEl.innerHTML = renderSpinner('Preparing messaging session...');
    }

    // 2. Setup Input Handlers
    const sendBtn = document.getElementById('siteMsgSendBtn');
    const msgInput = document.getElementById('siteMsgInput');

    if (sendBtn) {
      sendBtn.addEventListener('click', handleSendMessage);
    }
    if (msgInput) {
      msgInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleSendMessage();
        }
      });
    }

    // 3. Search Filter in Conversations
    const searchInput = document.getElementById('threadSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        const query = this.value.toLowerCase().trim();
        const items = document.querySelectorAll('#messagingThreadsList .messaging-thread-item');
        items.forEach(item => {
          const text = item.textContent.toLowerCase();
          item.style.display = text.indexOf(query) >= 0 ? '' : 'none';
        });
      });
    }

    // 4. Fetch Conversations List
    const clientId = getCurrentClientId();
    fetch(`${API_ENDPOINT}?action=client-conversations&client_id=${encodeURIComponent(clientId)}`)
      .then(res => res.json())
      .then(list => {
        allConversations = list || [];
        renderConversationsList(allConversations);

        // Auto-select conversation: Check URL parameter ?business= or ?id=, else ADM-001
        const urlParams = new URLSearchParams(window.location.search);
        const targetId = urlParams.get('business') || urlParams.get('id') || urlParams.get('to') || 'ADM-001';

        // If target exists in list, select it; otherwise select first
        const exists = allConversations.some(c => c.id === targetId);
        const initialId = exists ? targetId : (allConversations[0] ? allConversations[0].id : 'ADM-001');

        selectConversation(initialId, false);

        // Start live polling for active thread updates every 4 seconds
        if (pollTimer) clearInterval(pollTimer);
        pollTimer = setInterval(() => {
          if (activeAdminId && !document.hidden && !isSending) {
            selectConversation(activeAdminId, true);
          }
        }, 4000);
      })
      .catch(err => {
        if (listEl) {
          listEl.innerHTML = `
            <div class="p-4 text-center text-danger small">
              <i class="bi bi-wifi-off fs-3 mb-2 d-block"></i>
              Could not load conversation list. Please try again later.
            </div>
          `;
        }
        if (bodyEl) {
          bodyEl.innerHTML = `
            <div class="m-auto text-center text-muted small py-5">
              Unable to connect to messaging service.
            </div>
          `;
        }
      });
  }

  // Run when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initClientMessenger);
  } else {
    initClientMessenger();
  }

  window.initClientMessenger = initClientMessenger;
})();
