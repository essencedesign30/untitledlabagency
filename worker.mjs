// The build prepends the static page assets and the supported services.
async function acceptRequest(request, env) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return new Response(null, { status: 415 });
  }
  if (!request.body) return new Response(null, { status: 400 });
  const reader = request.body.getReader();
  const chunks = [];
  let length = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > 8192) {
      await reader.cancel();
      return new Response(null, { status: 413 });
    }
    chunks.push(value);
  }
  let fields;
  try { fields = JSON.parse(await new Blob(chunks).text()); }
  catch { return new Response(null, { status: 400 }); }
  const data = {};
  for (const [key, limit] of Object.entries({ name: 120, phone: 40, email: 254, telegram: 64, service: 80 })) {
    const value = fields?.[key];
    if (typeof value !== 'string' || value.length > limit || (!value.trim() && key !== 'telegram')) {
      return new Response(null, { status: 400 });
    }
    data[key] = value.trim();
  }
  if (!services.includes(data.service) || !/^[^\s@]+@[^\s@]+$/.test(data.email) || !/\d/.test(data.phone)) {
    return new Response(null, { status: 400 });
  }
  if (fields.message !== undefined && (typeof fields.message !== 'string' || fields.message.length > 1800)) {
    return new Response(null, { status: 400 });
  }
  data.message = (fields.message || '').trim();
  data.topic = fields.topic === 'Сотрудничество' ? 'Сотрудничество' : 'Проект';
  data.createdAt = new Date().toISOString();
  await env.BUCKET.put('requests/' + crypto.randomUUID() + '.json', JSON.stringify(data), {
    httpMetadata: { contentType: 'application/json' }
  });
  return new Response(null, { status: 201 });
}

export default {
  async fetch(request, env) {
    try {
      const path = new URL(request.url).pathname.replace(/\/$/, '') || '/';
      if (path === '/api/requests' && request.method === 'POST') return await acceptRequest(request, env);
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
      }
      const asset = assets.get(path);
      if (!asset) return new Response('Страница не найдена', { status: 404 });
      return new Response(request.method === 'HEAD' ? null : Uint8Array.from(atob(asset.body), c => c.charCodeAt(0)), {
        headers: { 'Content-Type': asset.type, 'Cache-Control': asset.type.startsWith('image/') ? 'public, max-age=3600' : 'no-cache' }
      });
    } catch {
      return new Response('Не удалось выполнить запрос', { status: 500 });
    }
  }
};
