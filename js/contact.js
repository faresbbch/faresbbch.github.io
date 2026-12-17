// Sends the postcard without leaving the page.
// Without an access key, it opens the visitor's own mail app with the message already written.
const form = document.querySelector('.postcard');
const status = document.querySelector('.status');
const button = form.querySelector('button');
const direct = form.dataset.mail;

form.addEventListener('submit', async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  if (!data.access_key) {
    const body = `${data.message}\n\n${data.name}\n${data.email}`;
    location.href = `mailto:${direct}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = 'Your mail app should open with your message, ready to send.';
    return;
  }
  button.disabled = true;
  status.textContent = 'Sending…';
  try {
    const answer = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data),
    });
    if (!answer.ok) throw new Error(answer.status);
    form.reset();
    status.textContent = 'Thank you, your message has been sent.';
  } catch {
    // the text stays in the form, so nothing is lost
    status.textContent = `Your message could not be sent. You can write to ${direct} instead.`;
  }
  button.disabled = false;
});
