const CORS_HEADERS = {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS',
    'access-control-allow-headers': 'content-type,x-admin-token',
    'access-control-max-age': '86400'
};

const JSON_HEADERS = {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
};

const MAX_NAME_LENGTH = 20;
const MAX_BLESSERS = 500;
const MAX_REFUNDS = 500;

function json(data, status) {
    return new Response(JSON.stringify(data), {
        status: status || 200,
        headers: Object.assign({}, JSON_HEADERS, CORS_HEADERS)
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

async function readName(request) {
    const body = await request.json().catch(function () {
        return null;
    });
    if (!body || typeof body.name !== 'string') {
        return '';
    }
    return body.name.trim().slice(0, MAX_NAME_LENGTH);
}

async function handleBlessers(request, env, url) {
    if (request.method === 'GET') {
        const list = await readList(env, 'blessers');
        return json({ list: list });
    }

    if (!isAdmin(request, env)) {
        return json({ error: 'unauthorized' }, 401);
    }

    if (request.method === 'POST') {
        const name = await readName(request);
        if (!name) {
            return json({ error: 'name required' }, 400);
        }
        const list = await readList(env, 'blessers');
        const exists = list.some(function (item) {
            return item.name === name;
        });
        if (!exists) {
            if (list.length >= MAX_BLESSERS) {
                return json({ error: 'list full' }, 409);
            }
            list.push({ name: name, ts: Date.now() });
            await writeList(env, 'blessers', list);
        }
        return json({ list: list });
    }

    if (request.method === 'DELETE') {
        const name = (url.searchParams.get('name') || '').trim();
        if (!name) {
            return json({ error: 'name required' }, 400);
        }
        const list = await readList(env, 'blessers');
        const next = list.filter(function (item) {
            return item.name !== name;
        });
        await writeList(env, 'blessers', next);
        return json({ list: next });
    }

    return json({ error: 'method not allowed' }, 405);
}

async function handleRefunds(request, env, url) {
    if (request.method === 'GET') {
        if (!isAdmin(request, env)) {
            return json({ error: 'unauthorized' }, 401);
        }
        const list = await readList(env, 'refunds');
        return json({ list: list });
    }

    if (request.method === 'POST') {
        const name = await readName(request);
        if (!name) {
            return json({ error: 'name required' }, 400);
        }
        const list = await readList(env, 'refunds');
        if (list.length >= MAX_REFUNDS) {
            return json({ error: 'list full' }, 409);
        }
        list.push({ name: name, ts: Date.now() });
        await writeList(env, 'refunds', list);
        return json({ ok: true });
    }

    if (request.method === 'DELETE') {
        if (!isAdmin(request, env)) {
            return json({ error: 'unauthorized' }, 401);
        }
        const ts = Number(url.searchParams.get('ts'));
        if (!Number.isFinite(ts)) {
            return json({ error: 'ts required' }, 400);
        }
        const list = await readList(env, 'refunds');
        const next = list.filter(function (item) {
            return item.ts !== ts;
        });
        await writeList(env, 'refunds', next);
        return json({ list: next });
    }

    return json({ error: 'method not allowed' }, 405);
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        const path = url.pathname.replace(/\/+$/, '');

        if (request.method === 'OPTIONS') {
            return new Response(null, { status: 204, headers: CORS_HEADERS });
        }

        if (!env.NY_KV) {
            return json({ error: 'KV not bound, bind namespace to NY_KV' }, 500);
        }

        if (path === '' || path === '/api' || path === '/api/health') {
            return json({
                ok: true,
                service: 'new-years-blessing-api',
                kv: true,
                adminTokenSet: Boolean(env.ADMIN_TOKEN),
                time: new Date().toISOString()
            });
        }

        if (path === '/api/blessers') {
            return handleBlessers(request, env, url);
        }

        if (path === '/api/refunds') {
            return handleRefunds(request, env, url);
        }

        return json({ error: 'not found' }, 404);
    }
};