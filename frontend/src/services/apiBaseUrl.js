const LOCAL_API_URL = 'http://localhost:5000';

export function getApiBaseUrl() {
  const configuredUrl = import.meta.env.VITE_API_URL?.trim();
  const rawUrl = configuredUrl || (import.meta.env.DEV ? LOCAL_API_URL : '');

  if (!rawUrl) {
    throw new Error(
      'Backend URL is not configured. Set VITE_API_URL in Vercel to your Render service URL, then redeploy.'
    );
  }

  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error('VITE_API_URL must be a complete URL, such as https://your-service.onrender.com.');
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('VITE_API_URL must use HTTP or HTTPS.');
  }
  if (!import.meta.env.DEV && url.protocol !== 'https:') {
    throw new Error('VITE_API_URL must use HTTPS when the website is deployed.');
  }

  const path = url.pathname.replace(/\/+$/, '');
  url.pathname = path.endsWith('/api') ? path : `${path}/api`;
  url.search = '';
  url.hash = '';

  return url.toString().replace(/\/+$/, '');
}
