/**
 * Resolves product image URLs dynamically for both local dev and production cloud deployment.
 */
export const getImageUrl = (url?: string | null): string => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
  
  const isLocal = typeof window !== 'undefined' && 
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname.startsWith('192.168.'));

  let backendHost = 'http://localhost:8000';
  if (import.meta.env.VITE_API_URL) {
    backendHost = import.meta.env.VITE_API_URL.replace('/api/v1', '');
  } else if (!isLocal) {
    backendHost = 'https://ck-rms-production.up.railway.app';
  }

  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return `${backendHost}${cleanPath}`;
};
