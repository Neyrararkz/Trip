// Общий кеш для всех API: localStorage + срок жизни.
const PREFIX = 'trip:cache:';
export const MINUTE = 60 * 1000;
export const HOUR = 60 * MINUTE;

const pending = new Map(); // запросы, которые идут прямо сейчас

function read(key, ttl, storage) {
  try {
    const item = JSON.parse(storage.getItem(PREFIX + key));
    return item && Date.now() - item.savedAt < ttl ? item.data : undefined;
  } catch {
    return undefined;
  }
}

function write(key, data, storage) {
  try {
    storage.setItem(PREFIX + key, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // нет места или приватный режим — работаем без кеша
  }
}

// Одинаковые одновременные вызовы получают один и тот же промис. Ошибки не кешируются.
export function cached(key, ttl, load, storage = localStorage) {
  const saved = read(key, ttl, storage);
  if (saved !== undefined) return Promise.resolve(saved);
  if (!pending.has(key)) {
    const promise = load()
      .then((data) => {
        write(key, data, storage);
        return data;
      })
      .finally(() => pending.delete(key));
    pending.set(key, promise);
  }
  return pending.get(key);
}

// fetch с понятными ошибками. 404 и 204 -> null, что это значит, решает модуль сервиса.
export async function getJson(url, service) {
  let res;
  try {
    res = await fetch(url);
  } catch {
    throw new Error(`${service}: нет связи. Проверьте интернет.`);
  }
  if (res.status === 404 || res.status === 204) return null;
  if (res.status === 429) throw new Error(`${service}: слишком много запросов, попробуйте позже.`);
  if (!res.ok) throw new Error(`${service}: ошибка сервера (${res.status}).`);
  try {
    return await res.json();
  } catch {
    throw new Error(`${service}: непонятный ответ сервера.`);
  }
}
