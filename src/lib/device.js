const query = (q) => typeof window !== 'undefined' && window.matchMedia(q).matches;

export const isTouch = () => query('(pointer: coarse)');
export const reducedMotion = () => query('(prefers-reduced-motion: reduce)');

/** Name of the graphics chip, read once from a throwaway context. */
function gpuName() {
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return String(name);
  } catch {
    return '';
  }
}

/** Light settings for phones and integrated graphics, full ones everywhere else. */
export function quality() {
  const low = isTouch() || (navigator.hardwareConcurrency ?? 8) <= 4 || /Intel|UHD|Iris|Mali|Adreno|SwiftShader|Basic Render/i.test(gpuName());
  return low
    ? { low, dpr: Math.min(window.devicePixelRatio, isTouch() ? 1.5 : 1), shadow: 1024, deck: isTouch() ? 1024 : 2048 }
    : { low, dpr: Math.min(window.devicePixelRatio, 1.75), shadow: 2048, deck: 2048 };
}
