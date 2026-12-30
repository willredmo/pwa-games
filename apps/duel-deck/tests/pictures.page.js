// Runs inside a test page: stores pictures small, and compares two of them, with canvas alone.
(() => {
  const canvas = (w, h) => {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    return cv.getContext("2d", { willReadFrequently: true });
  };
  const load = async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = canvas(img.naturalWidth, img.naturalHeight);
    c.drawImage(img, 0, 0);
    return c;
  };
  /** As it will be stored. New pictures go through this too, so an unchanged one matches its reference exactly. */
  const encode = (c, quality = 0.8) => c.canvas.toDataURL("image/webp", quality);

  // A pixel counts as changed when a colour channel moved by more than this (of 255).
  const STEP = 32;
  /** Compares one box of two pictures: how many pixels changed, and a picture of where (on a dimmed copy). */
  function compare(a, [ax, ay], b, [bx, by], w, h) {
    const p = a.getImageData(ax, ay, w, h), q = b.getImageData(bx, by, w, h), out = new ImageData(w, h);
    let changed = 0;
    for (let i = 0; i < p.data.length; i += 4) {
      const far = Math.max(Math.abs(p.data[i] - q.data[i]), Math.abs(p.data[i + 1] - q.data[i + 1]), Math.abs(p.data[i + 2] - q.data[i + 2])) > STEP;
      const grey = (q.data[i] + q.data[i + 1] + q.data[i + 2]) / 12 + 20;
      out.data.set(far ? [255, 60, 200, 255] : [grey, grey, grey, 255], i);
      if (far) changed++;
    }
    return { changed, where: out };
  }

  /** Before, after and difference in three rows, one column per box. */
  function report(title, boxes, w, h) {
    const HEAD = 26, SIDE = 78, c = canvas(SIDE + boxes.length * (w + 4), HEAD + 3 * (h + 4) + 18);
    c.fillStyle = "#15111f";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.fillStyle = "#fff";
    c.font = "600 14px sans-serif";
    c.fillText(title, 8, 18);
    c.font = "12px sans-serif";
    ["Before", "After", "Difference"].forEach((s, r) => c.fillText(s, 8, HEAD + r * (h + 4) + h / 2));
    boxes.forEach((b, i) => {
      const x = SIDE + i * (w + 4);
      if (b.before) c.drawImage(b.before.canvas, ...b.beforeAt, w, h, x, HEAD, w, h);
      if (b.after) c.drawImage(b.after.canvas, ...b.afterAt, w, h, x, HEAD + h + 4, w, h);
      if (b.where) c.putImageData(b.where, x, HEAD + 2 * (h + 4));
      c.fillText(b.label, x + 2, c.canvas.height - 6);
    });
    return c.canvas.toDataURL("image/png");
  }
  window.pictures = { canvas, load, encode, compare, report };
})();
