// ALL fetch calls live here. Online: the Vercel API URL. Locally: your Express on port 5000.
const API = (import.meta.env.VITE_API_URL || "http://localhost:5000") + "/api";

export class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }

  let body = null;
  if (res.status !== 204) {
    try {
      body = await res.json();
    } catch {
      /* no JSON body */
    }
  }

  if (!res.ok) {
    throw new ApiError(
      body?.message || body?.error || "Something went wrong. Please try again.",
      res.status,
      body?.errors || []
    );
  }
  return body;
}

// Your server wraps saved rows as { message, child }; this accepts either shape.
const unwrap = (body) => body?.child ?? body;

export const getChildren = () => request("/children");
export const getChild = (id) => request(`/children/${id}`);
export const createChild = async (data) =>
  unwrap(await request("/children", { method: "POST", body: JSON.stringify(data) }));
export const updateChild = async (id, data) =>
  unwrap(await request(`/children/${id}`, { method: "PUT", body: JSON.stringify(data) }));
export const deleteChild = async (id) => {
  await request(`/children/${id}`, { method: "DELETE" });
};
export const getBarangays = () => request("/barangays");
