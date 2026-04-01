const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";
async function request(method, path, body) {
    const res = await fetch(`${BASE_URL}${path}`, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
        const text = await res.text().catch(() => "Unknown error");
        throw new Error(`API ${method} ${path} failed (${res.status}): ${text}`);
    }
    if (res.status === 204)
        return undefined;
    return res.json();
}
export function useApi() {
    return {
        get: (path) => request("GET", path),
        post: (path, body) => request("POST", path, body),
        put: (path, body) => request("PUT", path, body),
        del: (path) => request("DELETE", path),
    };
}
//# sourceMappingURL=useApi.js.map