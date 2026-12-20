"""Lock a case study page with a password (static hosting, no server).

The readable page lives in private/<name>.html, outside the served portfolio/ folder.
This writes portfolio/<name>.html with the same head, header and footer, and the
case content (hero + main) encrypted: PBKDF2-SHA256 -> AES-256-GCM, decrypted in
the browser with WebCrypto. Images are not encrypted.

Usage: python3 -I tools/lock_page.py bumble "<password>"
Passwords are matched case-insensitively with spaces ignored.
"""
import base64, os, re, sys
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ITER = 250_000
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
name, password = sys.argv[1], sys.argv[2]
src = open(os.path.join(root, 'private', f'{name}.html'), encoding='utf-8').read()

norm = re.sub(r'\s+', '', password).lower().encode()
salt, iv = os.urandom(16), os.urandom(12)
key = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITER).derive(norm)

start = src.index('<div class="case-hero"')
end = src.index('</main>') + len('</main>')
payload = src[start:end]
ct = AESGCM(key).encrypt(iv, payload.encode('utf-8'), None)
b64 = lambda b: base64.b64encode(b).decode()

body_open = re.search(r'<body[^>]*>', src).group(0)
band_class = re.search(r'class="([^"]*)"', body_open)
band_style = re.search(r'style="([^"]*)"', body_open)
title = re.search(r'<p class="case__name">(.*?)</p>', payload).group(1)

head_end = src.index(body_open) + len(body_open)
header_end = src.index('</header>') + len('</header>')
footer_start = src.index('  <footer class="site-footer"')
footer_end = src.index('</footer>') + len('</footer>')
# Scripts that came after the footer: external ones load after unlock, inline ones run after unlock
tail = src[footer_end:src.index('</body>')]
ext = re.findall(r'<script src="([^"]+)"', tail)
inline = re.findall(r'<script>(.*?)</script>', tail, re.S)

gate = f'''
  <!-- Locked: the case below is encrypted (tools/lock_page.py). Enter the password to read it. -->
  <main id="main" class="case lock" data-lock>
    <form class="lock__form">
      <p class="case__name">{title}</p>
      <h1 class="case__title">This one&rsquo;s password protected</h1>
      <p class="lock__lede">Pop in the password from my note to take a look.</p>
      <div class="lock__row">
        <label class="visually-hidden" for="lock-pw">Password</label>
        <input id="lock-pw" class="lock__input" type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" placeholder="Password" required>
        <button class="lock__btn" type="submit">Unlock</button>
      </div>
      <p class="lock__msg" role="status" aria-live="polite"></p>
    </form>
  </main>
'''

script = '''
  <script>
    (() => {
      const DATA = { salt: '%s', iv: '%s', ct: '%s', iter: %d };
      const KEY = 'unlock:%s';
      const from64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
      const norm = (s) => s.replace(/\\s+/g, '').toLowerCase();
      const gate = document.querySelector('[data-lock]');
      const form = gate.querySelector('form'), input = gate.querySelector('input'), msg = gate.querySelector('.lock__msg'), btn = gate.querySelector('button');

      async function open(pw) {
        const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(norm(pw)), 'PBKDF2', false, ['deriveKey']);
        const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: from64(DATA.salt), iterations: DATA.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
        const html = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: from64(DATA.iv) }, key, from64(DATA.ct)));
        try { sessionStorage.setItem(KEY, norm(pw)); } catch (e) {}
        %s
        gate.outerHTML = html;
        after();
        document.querySelector('.case__title')?.setAttribute('tabindex', '-1');
        if (!restoring) document.querySelector('.case__title')?.focus({ preventScroll: true });
      }

      function after() {
%s
%s
      }

      let restoring = false;
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        btn.disabled = true; msg.textContent = '';
        try { await open(input.value); }
        catch (err) { msg.textContent = 'Not quite, try again.'; input.select(); }
        finally { btn.disabled = false; }
      });
      // Already unlocked in this tab: open straight away
      let saved = null;
      try { saved = sessionStorage.getItem(KEY); } catch (e) {}
      if (saved) { restoring = true; open(saved).catch(() => { restoring = false; }); }
    })();
  </script>
''' % (
    b64(salt), b64(iv), b64(ct), ITER, name,
    (f"document.body.className = {band_class.group(1)!r};" if band_class else '') +
    (f" document.body.setAttribute('style', {band_style.group(1)!r});" if band_style else ''),
    '\n'.join(f"        {{ const s = document.createElement('script'); s.src = {u!r}; document.body.append(s); }}" for u in ext),
    '\n'.join('        ' + code.strip().replace('\n', '\n        ') for code in inline),
)

head = src[:head_end]
head = re.sub(r'<body[^>]*>', '<body>', head)
out = head + src[head_end:header_end] + '\n' + gate + '\n' + src[footer_start:footer_end] + '\n' + script + '</body>\n</html>\n'
open(os.path.join(root, 'portfolio', f'{name}.html'), 'w', encoding='utf-8').write(out)
print('locked', name, len(payload), 'chars')
