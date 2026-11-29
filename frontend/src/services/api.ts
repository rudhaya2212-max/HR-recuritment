const RAW_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/+$/, '');
export const API_BASE = RAW_BASE.endsWith('/api/v1') ? RAW_BASE : `${RAW_BASE}/api/v1`;

export function getToken(): string | null {
  return localStorage.getItem('offertrust_token');
}

function formatErrorDetail(err: any, fallback: string): string {
  if (!err) return fallback;
  if (typeof err.detail === 'string') return err.detail;
  if (Array.isArray(err.detail) && err.detail.length > 0) {
    return err.detail
      .map((item: any) => {
        const loc = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : '';
        return loc ? `${loc}: ${item.msg}` : item.msg;
      })
      .join('; ');
  }
  if (typeof err.message === 'string') return err.message;
  return fallback;
}

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      `Unable to reach the OFFERTRUST backend server (${API_BASE}). Please make sure the FastAPI server is running on port 8000.`
    );
  }

  if (!res.ok) {
    let detail = `Server error (${res.status})`;
    try {
      const err = await res.json();
      detail = formatErrorDetail(err, detail);
    } catch {
      // ignore non-JSON body
    }
    throw new Error(detail);
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return res.json();
  }
  return res.text() as unknown as T;
}

export async function downloadVaultFile(offerId: number, filename: string) {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/vault/offers/${offerId}/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new Error(`Unable to reach the OFFERTRUST backend server (${API_BASE}).`);
  }
  if (!res.ok) throw new Error('Failed to decrypt and download document');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
