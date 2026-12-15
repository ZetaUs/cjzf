const API_BASE = '';
const STORAGE_KEY = 'ny-blessers';
const REFUND_KEY = 'ny-refunds';

function readLocal(key) {
    try {
        return JSON.parse(localStorage.getItem(key) || '[]');
    } catch (error) {
        return [];
    }
}

function writeLocal(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        return;
    }
}

async function apiRequest(path, options) {
    const config = Object.assign({ headers: {} }, options || {});
    if (config.body) {
        config.headers['content-type'] = 'application/json';
    }
    const response = await fetch(API_BASE + path, config);
    if (!response.ok) {
        throw new Error('HTTP ' + response.status);
    }
    return response.json();
}

async function loadBlessers() {
    try {
        const data = await apiRequest('/api/blessers');
        return Array.isArray(data.list) ? data.list : [];
    } catch (error) {
        return readLocal(STORAGE_KEY);
    }
}

async function submitRefund(name) {
    const record = { name: name, ts: Date.now() };
    try {
        await apiRequest('/api/refunds', {
            method: 'POST',
            body: JSON.stringify(record)
        });
    } catch (error) {
        const list = readLocal(REFUND_KEY);
        list.push(record);
        writeLocal(REFUND_KEY, list);
    }
}
