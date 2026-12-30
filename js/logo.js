/* Logo del juego (imagen recortada de Juanse). */
let im;
export async function pintaLogo(c) {
  im ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'logo.webp'; });
  try { const i = await im; c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); } catch (e) { console.warn('logo', e); }
}
