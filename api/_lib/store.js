import { del, get, list, put } from '@vercel/blob';
import { createHash } from 'node:crypto';
import * as webpush from 'web-push';
/** Private Vercel Blob: one JSON file per subscription. Holds no workout data. */
const PREFIX = 'reminders/';
export const idFor = (endpoint) => createHash('sha256').update(endpoint).digest('hex').slice(0, 32);
const pathFor = (id) => `${PREFIX}${id}.json`;
export async function saveRecord(r) {
    await put(pathFor(r.id), JSON.stringify(r), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
    });
}
export async function loadRecord(id) {
    const res = await get(pathFor(id), { access: 'private', useCache: false });
    if (!res || !res.stream)
        return null;
    return JSON.parse(await new Response(res.stream).text());
}
export async function deleteRecord(id) {
    await del(pathFor(id));
}
export async function allRecords() {
    const out = [];
    let cursor;
    do {
        const page = await list({ prefix: PREFIX, cursor, limit: 1000 });
        for (const b of page.blobs) {
            const id = b.pathname.slice(PREFIX.length).replace(/\.json$/, '');
            const r = await loadRecord(id);
            if (r)
                out.push(r);
        }
        cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return out;
}
export function configurePush() {
    const pub = process.env.VAPID_PUBLIC_KEY;
    const priv = process.env.VAPID_PRIVATE_KEY;
    if (!pub || !priv)
        throw new Error('VAPID keys missing');
    webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? 'https://khotati-gamma.vercel.app', pub, priv);
}
/** Returns false when the subscription is gone (404/410) so the caller can delete it. */
export async function sendPush(r, payload) {
    try {
        await webpush.sendNotification(r.subscription, JSON.stringify(payload), { TTL: 60 * 60 * 6, urgency: 'normal' });
        return true;
    }
    catch (e) {
        const code = e.statusCode;
        if (code === 404 || code === 410)
            return false;
        throw e;
    }
}
export function readJson(body) {
    if (typeof body === 'string') {
        try {
            return JSON.parse(body);
        }
        catch {
            return null;
        }
    }
    return body;
}
