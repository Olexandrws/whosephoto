// Site order form -> Google Apps Script web app (form-backend/Code.gs) -> the owner's Telegram.
// Photos are shrunk in the browser to <= 2000 px JPEG before sending (no third-party service, no tracker).
(function () {
  const f = document.getElementById('order-form');
  if (!f) return;
  const ru = document.documentElement.lang === 'ru';
  const say = (en, r) => (ru ? r : en);
  const status = f.querySelector('.form-status');
  const shrink = (file) => new Promise((ok, bad) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 2000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => bad(new Error('not an image')); img.src = url;
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const endpoint = f.dataset.endpoint;
    const files = [...f.photos.files].slice(0, 5);
    if (!files.length) { status.textContent = say('Please add at least one photo.', 'Добавьте хотя бы одно фото.'); return; }
    if (!endpoint || endpoint.startsWith('[')) { status.textContent = say('The form is not connected yet — please use Telegram.', 'Форма ещё не подключена — напишите в Telegram.'); return; }
    status.textContent = say('Sending…', 'Отправляем…'); f.querySelector('button').disabled = true;
    try {
      const photos = await Promise.all(files.map(shrink));
      const body = { story: f.story.value, contact: f.contact.value, film: f.film.value, publish: f.publish.checked, website: f.website.value, lang: ru ? 'ru' : 'en', photos };
      const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
      let j = { ok: r.ok }; try { j = await r.json(); } catch (_) {}
      if (!j.ok) throw new Error(j.error || 'failed');
      f.reset(); status.textContent = say('Received! We will reply to your contact soon. You pay only if you want the film.', 'Получили! Скоро ответим по вашему контакту. Платите, только если захотите фильм.');
    } catch (err) {
      status.textContent = say('Could not send. Please try again or write to us in Telegram.', 'Не получилось отправить. Попробуйте ещё раз или напишите в Telegram.');
    } finally { f.querySelector('button').disabled = false; }
  });
})();
