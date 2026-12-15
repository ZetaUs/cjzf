const CORS_HEADERS = {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS',
    'access-control-allow-headers': 'content-type,x-admin-token'
};

function json(data, status) {
    return new Response(JSON.stringify(data), {
        status: status || 200,
        headers: Object.assign({
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store'
        }, CORS_HEADERS)
    });
}

async function readList(env, key) {
    const raw = await env.NY_KV.get(key);
    if (!raw) {
        return [];
    }
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        return [];
    }
}

async function writeList(env, key, list) {
    await env.NY_KV.put(key, JSON.stringify(list));
}

function isAdmin(request, env) {
    if (!env.ADMIN_TOKEN) {
        return true;
    }
    return (request.headers.get('x-admin-token') || '') === env.ADMIN_TOKEN;
}

function readName(body) {
    return body && typeof body.name === 'string' ? body.name.trim().slice(0, 20) : '';
}

export async function onRequest(context) {
    const request = context.request;
    const env = context.env;
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '');

    if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (!env.NY_KV) {
        return json({ error: 'KV 未绑定，请在 Cloudflare 中绑定 NY_KV' }, 500);
    }

    if (path === '/api/blessers') {
        if (request.method === 'GET') {
            const list = await readList(env, 'blessers');
            return json({ list: list });
        }
        if (!isAdmin(request, env)) {
            return json({ error: 'unauthorized' }, 401);
        }
        if (request.method === 'POST') {
            const name = readName(await request.json().catch(function () {
                return null;
            }));
            if (!name) {
                return json({ error: 'name required' }, 400);
            }
            const list = await readList(env, 'blessers');
            if (!list.some(function (item) { return item.name === name; })) {
                list.push({ name: name, ts: Date.now() });
                await writeList(env, 'blessers', list);
            }
            return json({ list: list });
        }
        if (request.method === 'DELETE') {
            const name = url.searchParams.get('name') || '';
            const list = await readList(env, 'blessers');
            const next = list.filter(function (item) { return item.name !== name; });
            await writeList(env, 'blessers', next);
            return json({ list: next });
        }
    }

    if (path === '/api/refunds') {
        if (request.method === 'GET') {
            if (!isAdmin(request, env)) {
                return json({ error: 'unauthorized' }, 401);
            }
            const list = await readList(env, 'refunds');
            return json({ list: list });
        }
        if (request.method === 'POST') {
            const name = readName(await request.json().catch(function () {
                return null;
            }));
            if (!name) {
                return json({ error: 'name required' }, 400);
            }
            const list = await readList(env, 'refunds');
            list.push({ name: name, ts: Date.now() });
            await writeList(env, 'refunds', list);
            return json({ list: list });
        }
        if (request.method === 'DELETE') {
            if (!isAdmin(request, env)) {
                return json({ error: 'unauthorized' }, 401);
            }
            const ts = Number(url.searchParams.get('ts'));
            const list = await readList(env, 'refunds');
            const next = list.filter(function (item) { return item.ts !== ts; });
            await writeList(env, 'refunds', next);
            return json({ list: next });
        }
    }

    return json({ error: 'not found' }, 404);
}