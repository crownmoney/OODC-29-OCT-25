// Is this browser tab running the latest deployed calculator?
declare const __BUILD_ID__: string;
export const BUILD_ID: string = typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : 'dev';

/** true = a newer version is live (this tab is out of date). Network problems count as "not outdated". */
export const isOutdated = async (): Promise<boolean> => {
  if (BUILD_ID === 'dev') return false;
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return false;
    const { build } = await res.json();
    return typeof build === 'string' && build !== BUILD_ID;
  } catch {
    return false;
  }
};
