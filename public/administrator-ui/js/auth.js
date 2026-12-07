/* ===================================================================
   auth.js - Administrator Login & Account Registration Logic
   Location: public/administrator-ui/js/auth.js
   
   Runs specifically when the page contains the #login and #signup forms
   (e.g. login_bootstrap.html).
   =================================================================== */

if (typeof $ === 'undefined') {
  function $(id) { return document.getElementById(id); }
}

function showTab(name) {
  var isLogin = name === 'login';
  var loginEl = $('login');
  var signupEl = $('signup');
  var tabLogin = $('tl');
  var tabSignup = $('ts');
  var msgEl = $('msg');

  if (loginEl) loginEl.classList.toggle('d-none', !isLogin);
  if (signupEl) signupEl.classList.toggle('d-none', isLogin);
  if (tabLogin) tabLogin.classList.toggle('active', isLogin);
  if (tabSignup) tabSignup.classList.toggle('active', !isLogin);
  if (msgEl) msgEl.innerHTML = '';
}

function note(type, text) {
  var msgEl = $('msg');
  if (msgEl) {
    msgEl.innerHTML = '<div class="alert alert-' + type + ' py-2" role="alert">' + text + '</div>';
  }
}

function initLoginPage() {
  document.addEventListener('click', function (e) {
    var tabLink = e.target.closest('[data-tab]');
    if (tabLink) {
      e.preventDefault();
      showTab(tabLink.getAttribute('data-tab'));
      return;
    }

    var showBtn = e.target.closest('[data-show]');
    if (showBtn) {
      var input = $(showBtn.getAttribute('data-show'));
      if (input) {
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        showBtn.textContent = show ? 'Hide' : 'Show';
      }
    }
  });

  var loginForm = $('login');
  if (loginForm) {
    loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      this.classList.add('was-validated');
      if (!this.checkValidity()) return;

      var emailInput = $('le');
      var passwordInput = $('lp');
      if (!emailInput || emailInput.value.indexOf('@') < 0) return;

      var email = emailInput.value.trim();
      var password = passwordInput ? passwordInput.value : '';

      if (USE_MOCK_DATA) {
        try {
          sessionStorage.setItem('administratorID', getAdministratorIDByEmail(email));
        } catch (err) {}
        window.location.href = DASHBOARD_URL;
        return;
      }

      apiSend('POST', '/auth/login', { email: email, password: password })
        .then(function (res) {
          if (res && res.administratorId) {
            sessionStorage.setItem('administratorID', res.administratorId);
            if (res.token) sessionStorage.setItem('authToken', res.token);
            window.location.href = DASHBOARD_URL;
          } else {
            note('danger', 'Login failed: unexpected server response.');
          }
        })
        .catch(function (err) {
          note('danger', err.message || 'Invalid email or password.');
        });
    });
  }

  var signupForm = $('signup');
  if (signupForm) {
    var password = $('sw');
    var confirmPassword = $('sx');

    if (confirmPassword && password) {
      confirmPassword.addEventListener('input', function () {
        this.setCustomValidity('');
      });
    }

    signupForm.addEventListener('submit', function (e) {
      e.preventDefault();

      if (confirmPassword && password) {
        confirmPassword.setCustomValidity(confirmPassword.value === password.value ? '' : 'mismatch');
      }

      this.classList.add('was-validated');
      if (!this.checkValidity()) return;

      var payload = {
        business_name:  $('sn') ? $('sn').value.trim() : '',
        business_type:  $('st') ? $('st').value.trim() : '',
        street:         $('ss') ? $('ss').value.trim() : '',
        barangay:       $('sb') ? $('sb').value.trim() : '',
        city:           $('sc') ? $('sc').value.trim() : '',
        province:       $('sp') ? $('sp').value.trim() : '',
        landmark:       $('sl') ? $('sl').value.trim() : '',
        contact_number: $('sk') ? $('sk').value.trim() : '',
        email_address:  $('se') ? $('se').value.trim() : '',
        password:       password ? password.value : ''
      };

      var self = this;

      if (USE_MOCK_DATA) {
        self.reset();
        self.classList.remove('was-validated');
        showTab('login');
        note('success', 'Account request sent. You can log in once the main administrator accepts it.');
        return;
      }

      apiSend('POST', '/auth/register', payload)
        .then(function () {
          self.reset();
          self.classList.remove('was-validated');
          showTab('login');
          note('success', 'Account request sent. You can log in once the main administrator accepts it.');
        })
        .catch(function (err) {
          note('danger', err.message || 'Failed to submit account request.');
        });
    });
  }
}

if ($('login') && $('signup')) {
  initLoginPage();
}
