const BASE = "/api";

export class ApiError extends Error {
  constructor(status, data) {
    super(typeof data === "object" && data?.detail ? data.detail : `Ошибка сервера (${status})`);
    this.status = status;
    this.data = data;
  }
}

async function request(path, { method = "GET", body, signal } = {}) {
  const res = await fetch(BASE + path, {
    method,
    signal,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { detail: text };
  }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

export const api = {
  cars: (signal) => request("/cars/", { signal }),
  car: (slug, signal) => request(`/cars/${slug}/`, { signal }),
  compare: (slugs, signal) => request(`/compare/?cars=${slugs.join(",")}`, { signal }),
  price: (selection, signal) => request("/price/", { method: "POST", body: selection, signal }),
  saveConfiguration: (selection) => request("/configurations/", { method: "POST", body: selection }),
  configuration: (code, signal) => request(`/configurations/${code}/`, { signal }),
  createOrder: (data) => request("/orders/", { method: "POST", body: data }),
  order: (number, signal) => request(`/orders/${number}/`, { signal }),
};
