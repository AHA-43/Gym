/**
 * Save an image to the phone. On iPhone the share sheet offers «حفظ الصورة»
 * (Photos app). Falls back to a download elsewhere. Nothing is uploaded.
 */
export async function saveImageToPhone(blob: Blob, filename: string, title = 'خطتي'): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], filename, { type: blob.type || 'image/jpeg' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title });
      return 'shared';
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}

async function loadImage(blob: Blob): Promise<ImageBitmap> {
  return createImageBitmap(blob);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draws `img` to cover the box (object-fit: cover). */
function drawCover(ctx: CanvasRenderingContext2D, img: ImageBitmap, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height);
  const sw = w / s;
  const sh = h / s;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

/** Branded before/after collage (1080×1350, Instagram-portrait), RTL Arabic. */
export async function buildCompareImage(o: {
  before: Blob;
  after: Blob;
  beforeLabel: string;
  afterLabel: string;
  weeks: number;
  name: string;
}): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  await Promise.all([document.fonts.load('700 64px "Thmanyah Sans"'), document.fonts.load('400 36px "Thmanyah Sans"')]).catch(() => {});

  // Blush background with soft blobs
  ctx.fillStyle = '#FFF7FA';
  ctx.fillRect(0, 0, W, H);
  const g1 = ctx.createRadialGradient(W, 0, 0, W, 0, 700);
  g1.addColorStop(0, 'rgba(238,143,170,0.45)');
  g1.addColorStop(1, 'rgba(238,143,170,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);
  const g2 = ctx.createRadialGradient(0, H, 0, 0, H, 700);
  g2.addColorStop(0, 'rgba(110,168,220,0.35)');
  g2.addColorStop(1, 'rgba(110,168,220,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#A8395C';
  ctx.font = '700 72px "Thmanyah Sans", sans-serif';
  ctx.fillText(`رحلة ${o.name} 💗`, W / 2, 130);
  ctx.fillStyle = '#56627C';
  ctx.font = '400 38px "Thmanyah Sans", sans-serif';
  ctx.fillText(`${o.weeks} أسبوع من الشغل والالتزام`, W / 2, 190);

  const [a, b] = await Promise.all([loadImage(o.before), loadImage(o.after)]);
  const pw = 470;
  const ph = 760;
  const top = 250;
  const xs = [W - 60 - pw, 60]; // RTL: «before» on the right
  [a, b].forEach((img, i) => {
    const x = xs[i]!;
    ctx.save();
    ctx.shadowColor = 'rgba(168,57,92,0.25)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    roundRect(ctx, x, top, pw, ph, 40);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.restore();
    ctx.save();
    roundRect(ctx, x + 10, top + 10, pw - 20, ph - 20, 32);
    ctx.clip();
    drawCover(ctx, img, x + 10, top + 10, pw - 20, ph - 20);
    ctx.restore();
    // label pill
    const label = i === 0 ? o.beforeLabel : o.afterLabel;
    ctx.font = '700 36px "Thmanyah Sans", sans-serif';
    const lw = Math.min(pw - 40, ctx.measureText(label).width + 60);
    roundRect(ctx, x + (pw - lw) / 2, top + ph + 26, lw, 66, 33);
    ctx.fillStyle = i === 0 ? '#E3F0FB' : '#FDE3EB';
    ctx.fill();
    ctx.fillStyle = i === 0 ? '#2A649A' : '#A8395C';
    ctx.fillText(label, x + pw / 2, top + ph + 72);
  });

  ctx.fillStyle = '#2E3A59';
  ctx.font = '700 44px "Thmanyah Sans", sans-serif';
  ctx.fillText('كسري الحديد 💪✨', W / 2, H - 90);
  ctx.fillStyle = '#56627C';
  ctx.font = '400 28px "Thmanyah Sans", sans-serif';
  ctx.fillText('خطتي', W / 2, H - 45);

  return new Promise((res) => c.toBlob((bl) => res(bl!), 'image/jpeg', 0.9));
}
