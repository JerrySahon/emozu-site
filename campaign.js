(() => {
  const endpoint = 'https://script.google.com/macros/s/AKfycbyhIGlPQOx8sifKIHcONOcBHsb5ACOCOTRmmxJkmex7qTfh5ywVS4YmFyzZEAVy8Mk/exec';
  const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  const attribution = new URLSearchParams();
  const params = new URL(location.href).searchParams;
  for (const key of utmKeys) {
    const value = params.get(key);
    if (value && /^[a-z\d][a-z\d._-]{0,79}$/i.test(value)) attribution.set(key, value);
  }

  for (const link of document.querySelectorAll('a[data-pass-attribution]')) {
    if (!attribution.size) break;
    const target = new URL(link.href);
    for (const [key, value] of attribution) target.searchParams.set(key, value);
    link.href = target.href;
  }

  const checkoutLabel = document.querySelector('[data-gumroad-checkout]');
  const checkout = checkoutLabel?.dataset.gumroadCheckout;
  const backerForm = document.querySelector('[data-emozu-intent="backing_interest"]');
  if (checkout && /^https:\/\/[a-z\d][a-z\d-]*\.gumroad\.com\/coffee\/?$/i.test(checkout)) {
    checkoutLabel.textContent = 'Make a one-time contribution through our secure checkout.';
    const link = document.createElement('a');
    link.className = 'primary';
    link.href = checkout;
    link.textContent = 'Continue to secure checkout';
    backerForm.replaceWith(link);
    document.querySelector('[data-backing-note]').textContent = 'Payment and receipts are handled by Gumroad.';
  }

  const share = document.querySelector('.campaign-share');
  if (share) {
    const link = share.querySelector('[data-campaign-url]');
    const status = share.querySelector('[role="status"]');
    const copy = share.querySelector('[data-copy-campaign]');
    const shareButton = share.querySelector('[data-share-campaign]');
    const copyLink = async () => {
      try {
        await navigator.clipboard.writeText(link.href);
        status.textContent = 'Link copied.';
      } catch {
        status.textContent = 'Open the campaign link above and copy it from your address bar.';
      }
    };
    copy.hidden = !navigator.clipboard;
    copy.addEventListener('click', copyLink);
    shareButton.hidden = typeof navigator.share !== 'function';
    shareButton.addEventListener('click', async () => {
      try {
        await navigator.share({ title: 'Back Us · Emozu', text: share.dataset.shareText, url: link.href });
      } catch (error) {
        if (error.name !== 'AbortError') await copyLink();
      }
    });
  }

  for (const form of document.querySelectorAll('form[data-emozu-intent]')) {
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      if (button.disabled || !form.checkValidity()) return;
      const data = new FormData(form);
      if (data.get('company')) return;
      const waitlist = form.dataset.emozuIntent === 'waitlist';
      const amount = String(data.get('amount'));
      if (!waitlist && !['10', '25', '50', '100'].includes(amount)) return;
      const status = form.querySelector('.form-status');
      const original = button.textContent;
      status.textContent = '';
      button.disabled = true;
      button.textContent = 'Sending…';
      const intent = waitlist ? 'Parent waitlist' : 'Founding backer launch interest · USD ' + amount + (amount === '100' ? '+' : '');
      const tracking = attribution.size ? ' [' + attribution.toString() + ']' : '';
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {'Content-Type':'text/plain;charset=UTF-8'},
          signal: AbortSignal.timeout(18000),
          body: JSON.stringify({
            role: waitlist ? 'Parent or family' : 'Other',
            contact: String(data.get('email')).trim().toLowerCase(),
            message: intent + tracking,
            page: 'en', name: '', link: '', company: '', file: null,
          }),
        });
        if (!response.ok || !(await response.json()).ok) throw new Error('Submission not accepted');
        status.textContent = waitlist ? 'You’re on the waitlist.' : 'You’re on the launch list.';
        button.textContent = waitlist ? 'Joined' : 'Saved';
      } catch {
        status.textContent = 'We couldn’t save this. Try again or email y@emozu.kids.';
        button.disabled = false;
        button.textContent = original;
      }
    });
  }
})();
