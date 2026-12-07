/**
 * features/messages.js
 * In-app messaging interface (Messenger Meta style on a smaller scale)
 * Powered by ADMINISTRATOR_ACCOUNT, CLIENT, and CLIENT_MESSAGE tables.
 */
(function () {
  var activeClientId = null;
  var currentBusinessName = 'Nnic Prints & Crafts';
  var allConversations = [];

  function esc(s) {
    var d = document.createElement('div');
    d.textContent = s == null ? '' : s;
    return d.innerHTML;
  }

  function av(initials, size) {
    var s = size || 40;
    return '<div class="rounded-circle bg-primary text-white fw-bold d-flex align-items-center justify-content-center flex-shrink-0" style="width:' + s + 'px;height:' + s + 'px;font-size:' + (s * 0.38) + 'px;">'
      + esc(initials || '?')
      + '</div>';
  }

  function renderMessengerLayout(container) {
    container.innerHTML = `
      <div class="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h1 class="h3 mb-0">Messages</h1>
          <p class="text-secondary small mb-0">Live customer inquiries and message threads.</p>
        </div>
      </div>
      <div class="card border shadow-sm overflow-hidden mb-3" style="min-height: 580px;">
        <div class="row g-0" style="min-height: 580px;">
          <!-- Left Column: Conversations List -->
          <div class="col-12 col-md-5 col-lg-4 border-end d-flex flex-column bg-white" style="height: 580px;">
            <div class="p-2 border-bottom bg-light">
              <div class="input-group input-group-sm">
                <span class="input-group-text bg-white border-end-0 text-muted">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001c.03.04.062.078.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1.007 1.007 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0z"/>
                  </svg>
                </span>
                <input type="search" id="convSearch" class="form-control border-start-0" placeholder="Search customer...">
              </div>
            </div>
            <div id="convList" class="flex-grow-1 overflow-auto">
              <div class="p-4 text-center text-muted small">Loading conversations...</div>
            </div>
          </div>

          <!-- Right Column: Chat Window -->
          <div class="col-12 col-md-7 col-lg-8 d-flex flex-column" style="height: 580px; background-color: #f8f9fa;">
            <!-- Chat Header -->
            <div id="chatHeader" class="p-3 border-bottom bg-white d-flex align-items-center justify-content-between" style="min-height: 65px;">
              <div class="text-muted small">Select a conversation to start chatting.</div>
            </div>

            <!-- Chat Messages Stream -->
            <div id="chatMessages" class="flex-grow-1 p-3 overflow-auto d-flex flex-column" style="gap: 10px;">
              <div class="m-auto text-center text-muted small py-5">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="currentColor" class="text-secondary opacity-50 mb-2" viewBox="0 0 16 16">
                  <path d="M5 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0m4 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0m3 1a1 1 0 1 0 0-2 1 1 0 0 0 0 2"/>
                  <path d="m2.165 15.803.02-.004c1.83-.363 2.948-.842 3.468-1.105A9 9 0 0 0 8 15c4.418 0 8-3.134 8-7s-3.582-7-8-7-8 3.134-8 7c0 1.76.743 3.37 1.97 4.6a10.4 10.4 0 0 1-.52 2.436 1 1 0 0 0 1.018 1.25zM10.82 2.2a7.6 7.6 0 0 1 1.037.245C13.88 3.037 15 4.887 15 7s-1.12 3.963-3.143 4.555a7.6 7.6 0 0 1-1.037.245 8 8 0 0 1-2.82 0 8 8 0 0 1-2.82 0C3.12 11.208 2 9.358 2 7s1.12-3.963 3.143-4.555a7.6 7.6 0 0 1 1.037-.245 8 8 0 0 1 2.82 0 8 8 0 0 1 2.82 0"/>
                </svg>
                <div>No conversation selected.</div>
              </div>
            </div>

            <!-- Chat Input Footer -->
            <div id="chatFooter" class="p-2 p-md-3 border-top bg-white d-none">
              <div class="d-flex gap-2 align-items-center">
                <input type="text" id="chatMsgInput" class="form-control rounded-pill px-3" placeholder="Type a message..." autocomplete="off">
                <button type="button" id="chatSendBtn" class="btn btn-primary rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style="width:40px;height:40px;" title="Send">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M15.854.146a.5.5 0 0 1 .11.54l-5.819 14.547a.75.75 0 0 1-1.329.124l-3.178-4.995L.643 7.184a.75.75 0 0 1 .124-1.33L15.314.037a.5.5 0 0 1 .54.11ZM6.636 10.07l2.761 4.338L14.13 2.576zm6.787-8.201L1.591 6.602l4.339 2.76z"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderConversationsList(list) {
    var convListEl = document.getElementById('convList');
    if (!convListEl) return;

    if (!list || !list.length) {
      convListEl.innerHTML = '<div class="p-4 text-center text-muted small">No conversations yet.</div>';
      return;
    }

    var html = list.map(function (c) {
      var id = c.id || c[0];
      var initials = c.initials || c[1];
      var name = c.name || c[2];
      var lastMsg = c.lastMessage || c[3] || 'No messages yet';
      var isActive = id === activeClientId;

      return `
        <div class="conv-item d-flex align-items-center gap-3 p-3 border-bottom text-decoration-none text-body"
             style="cursor: pointer; transition: background-color .15s; ${isActive ? 'background-color: #e7f1ff; border-left: 4px solid #0d6efd !important;' : ''}"
             data-id="${esc(id)}">
          ${av(initials, 42)}
          <div class="flex-grow-1 overflow-hidden">
            <div class="d-flex justify-content-between align-items-baseline mb-1">
              <span class="fw-semibold text-truncate" style="max-width: 140px;">${esc(name)}</span>
              <span class="badge bg-light text-secondary border font-monospace" style="font-size:0.68rem;">${esc(id)}</span>
            </div>
            <div class="text-muted small text-truncate conv-last-msg">${esc(lastMsg)}</div>
          </div>
        </div>
      `;
    }).join('');

    convListEl.innerHTML = html;

    // Attach click events
    convListEl.querySelectorAll('.conv-item').forEach(function (el) {
      el.addEventListener('click', function () {
        var cid = this.getAttribute('data-id');
        selectConversation(cid);
      });
    });
  }

  function selectConversation(clientId) {
    activeClientId = clientId;

    // Highlight in list
    var convListEl = document.getElementById('convList');
    if (convListEl) {
      convListEl.querySelectorAll('.conv-item').forEach(function (el) {
        var isActive = el.getAttribute('data-id') === clientId;
        el.style.backgroundColor = isActive ? '#e7f1ff' : '';
        el.style.borderLeft = isActive ? '4px solid #0d6efd' : '';
      });
    }

    // Show loading in chat
    var headerEl = document.getElementById('chatHeader');
    var messagesEl = document.getElementById('chatMessages');
    var footerEl = document.getElementById('chatFooter');

    if (headerEl) {
      headerEl.innerHTML = '<div class="text-muted small">Loading conversation...</div>';
    }
    if (messagesEl) {
      messagesEl.innerHTML = '<div class="m-auto text-center text-muted small py-4">Loading messages...</div>';
    }

    Promise.resolve(getConversation(clientId))
      .then(function (data) {
        if (!data || !messagesEl) return;

        currentBusinessName = data.businessName || currentBusinessName;
        var clientName = data.name || 'Client';
        var initials = data.initials || 'CL';
        var messages = data.messages || [];

        // Render Header
        if (headerEl) {
          headerEl.innerHTML = `
            <div class="d-flex align-items-center gap-2">
              ${av(initials, 38)}
              <div>
                <h6 class="mb-0 fw-bold">${esc(clientName)}</h6>
                <div class="text-secondary small d-flex align-items-center gap-1" style="font-size:0.75rem;">
                  <span class="badge bg-success-subtle text-success border border-success-subtle py-0 px-1" style="font-size:0.65rem;">Customer</span>
                  <span>&middot;</span>
                  <span class="font-monospace">${esc(clientId)}</span>
                </div>
              </div>
            </div>
            <div class="text-end">
              <span class="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1 small">
                🏬 ${esc(currentBusinessName)}
              </span>
            </div>
          `;
        }

        // Render Messages
        renderMessagesStream(messages, clientName, initials);

        // Show Input Footer
        if (footerEl) {
          footerEl.classList.remove('d-none');
          var input = document.getElementById('chatMsgInput');
          if (input) {
            input.value = '';
            input.focus();
          }
        }
      })
      .catch(function () {
        if (messagesEl) {
          messagesEl.innerHTML = '<div class="m-auto text-center text-danger small py-4">Could not load messages for this conversation.</div>';
        }
      });
  }

  function renderMessagesStream(messages, clientName, initials) {
    var messagesEl = document.getElementById('chatMessages');
    if (!messagesEl) return;

    if (!messages.length) {
      messagesEl.innerHTML = `
        <div class="m-auto text-center text-muted small py-4">
          <p class="mb-1">No previous messages with <b>${esc(clientName)}</b>.</p>
          <p class="small opacity-75">Type below to start the conversation.</p>
        </div>
      `;
      return;
    }

    var html = `
      <div class="text-center my-2">
        <span class="badge text-bg-light border text-secondary fw-normal small px-2 py-1">
          This is the start of your message thread with ${esc(clientName)}
        </span>
      </div>
    `;

    html += messages.map(function (m) {
      var sender = m.sender || m[0];
      var text = m.text || m[1];
      var isMe = sender === 'me';

      if (isMe) {
        return `
          <div class="d-flex align-items-end justify-content-end mb-2">
            <div class="d-flex flex-column align-items-end" style="max-width: 75%;">
              <div class="text-secondary small me-1 mb-1" style="font-size:0.7rem;">You &middot; ${esc(currentBusinessName)}</div>
              <div class="p-2 px-3 rounded-4 bg-primary text-white shadow-xs" style="word-break: break-word; font-size: 0.92rem;">
                ${esc(text)}
              </div>
            </div>
          </div>
        `;
      } else {
        return `
          <div class="d-flex align-items-end gap-2 mb-2">
            ${av(initials, 28)}
            <div style="max-width: 75%;">
              <div class="text-secondary small ms-1 mb-1" style="font-size:0.7rem;">${esc(clientName)}</div>
              <div class="p-2 px-3 rounded-4 bg-white text-dark border shadow-xs" style="word-break: break-word; font-size: 0.92rem;">
                ${esc(text)}
              </div>
            </div>
          </div>
        `;
      }
    }).join('');

    messagesEl.innerHTML = html;
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function handleSend() {
    var input = document.getElementById('chatMsgInput');
    if (!input || !activeClientId) return;

    var text = input.value.trim();
    if (!text) return;

    input.value = '';

    // Append message immediately to UI
    var messagesEl = document.getElementById('chatMessages');
    if (messagesEl) {
      var bubbleHtml = `
        <div class="d-flex align-items-end justify-content-end mb-2">
          <div class="d-flex flex-column align-items-end" style="max-width: 75%;">
            <div class="text-secondary small me-1 mb-1" style="font-size:0.7rem;">You &middot; ${esc(currentBusinessName)}</div>
            <div class="p-2 px-3 rounded-4 bg-primary text-white shadow-xs" style="word-break: break-word; font-size: 0.92rem;">
              ${esc(text)}
            </div>
          </div>
        </div>
      `;
      messagesEl.insertAdjacentHTML('beforeend', bubbleHtml);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    // Update last message in left conversation list
    var convItem = document.querySelector('.conv-item[data-id="' + activeClientId + '"] .conv-last-msg');
    if (convItem) {
      convItem.textContent = text;
    }

    // Send to backend API
    Promise.resolve(sendMessage(activeClientId, text))
      .catch(function () {
        if (typeof setMsg === 'function') {
          setMsg('Message could not be sent. Please try again.');
        }
      });
  }

  function initMessenger() {
    var container = document.getElementById('messengerContainer') || document.getElementById('pg');
    if (!container) return;

    renderMessengerLayout(container);

    // Search filter in conversations
    var searchInput = document.getElementById('convSearch');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        var query = this.value.toLowerCase().trim();
        var items = document.querySelectorAll('#convList .conv-item');
        items.forEach(function (item) {
          var text = item.textContent.toLowerCase();
          item.style.display = text.indexOf(query) >= 0 ? '' : 'none';
        });
      });
    }

    // Send button and Enter key handling
    var sendBtn = document.getElementById('chatSendBtn');
    var msgInput = document.getElementById('chatMsgInput');

    if (sendBtn) {
      sendBtn.addEventListener('click', handleSend);
    }
    if (msgInput) {
      msgInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleSend();
        }
      });
    }

    // Fetch conversations list from database
    var adminId = (typeof ADMIN !== 'undefined') ? ADMIN : 'ADM-001';
    Promise.resolve(getConversations(adminId))
      .then(function (list) {
        allConversations = list || [];
        renderConversationsList(allConversations);

        // Auto-select first conversation, or the one in URL params (?id=...)
        var urlId = new URLSearchParams(location.search).get('id');
        var targetId = urlId;

        if (!targetId && allConversations.length > 0) {
          targetId = allConversations[0].id || allConversations[0][0];
        }

        if (targetId) {
          selectConversation(targetId);
        }
      })
      .catch(function () {
        var convListEl = document.getElementById('convList');
        if (convListEl) {
          convListEl.innerHTML = '<div class="p-4 text-center text-danger small">Could not load conversations.</div>';
        }
      });
  }

  // Expose globally
  window.initMessenger = initMessenger;

  // Run automatically when page is messages
  var p = document.body.getAttribute('data-page');
  if (p === 'messages') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initMessenger);
    } else {
      initMessenger();
    }
  }
})();
