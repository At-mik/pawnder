const BACKEND_URL =
  import.meta.env.VITE_SOCKET_URL?.trim()
  || (typeof window !== 'undefined' ? window.location.origin : '');

export const resolveImageUrl = (url, fallback) => {
  if (!url) {
    return fallback;
  }

  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }

  if (url.startsWith('/')) {
    return BACKEND_URL ? `${BACKEND_URL}${url}` : url;
  }

  return BACKEND_URL ? `${BACKEND_URL}/${url}` : url;
};
