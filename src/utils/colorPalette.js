const sampleSize = 48;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function rgbToHsl(red, green, blue) {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;

  if (max === min) {
    return { hue: 0, saturation: 0, lightness };
  }

  const delta = max - min;
  const saturation =
    lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let hue;

  if (max === r) {
    hue = (g - b) / delta + (g < b ? 6 : 0);
  } else if (max === g) {
    hue = (b - r) / delta + 2;
  } else {
    hue = (r - g) / delta + 4;
  }

  return {
    hue: hue * 60,
    saturation,
    lightness,
  };
}

function getFallbackPalette() {
  return null;
}

function getPaletteFromRgb(red, green, blue) {
  const { hue, saturation, lightness } = rgbToHsl(red, green, blue);
  const accentSaturation = Math.round(clamp(saturation * 100 + 20, 64, 90));
  const accentLightness = Math.round(clamp(lightness * 100 + 18, 50, 68));
  const colorSaturation = Math.round(clamp(saturation * 100, 28, 54));
  const hueValue = Math.round(hue);

  return {
    color: `hsl(${hueValue} ${colorSaturation}% 16%)`,
    tint: `hsl(${hueValue} ${accentSaturation}% 48% / .48)`,
    accent: `hsl(${hueValue} ${accentSaturation}% ${accentLightness}%)`,
  };
}

function loadImage(imageUrl, signal) {
  return new Promise((resolve, reject) => {
    const image = new Image();

    const cleanup = () => {
      image.onload = null;
      image.onerror = null;
      signal?.removeEventListener("abort", handleAbort);
    };

    const handleAbort = () => {
      cleanup();
      reject(new DOMException("Palette extraction aborted.", "AbortError"));
    };

    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => {
      cleanup();
      resolve(image);
    };
    image.onerror = () => {
      cleanup();
      reject(new Error("Unable to load album artwork for palette."));
    };

    signal?.addEventListener("abort", handleAbort, { once: true });
    image.src = `/api/artwork?url=${encodeURIComponent(imageUrl)}`;
  });
}

function getDominantPixel(image) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) return null;

  canvas.width = sampleSize;
  canvas.height = sampleSize;
  context.drawImage(image, 0, 0, sampleSize, sampleSize);

  const pixels = context.getImageData(0, 0, sampleSize, sampleSize).data;
  const buckets = new Map();

  for (let index = 0; index < pixels.length; index += 4) {
    const alpha = pixels[index + 3];
    if (alpha < 160) continue;

    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    const hsl = rgbToHsl(red, green, blue);

    if (hsl.lightness < 0.08 || hsl.lightness > 0.92) continue;

    const hueBucket = Math.round(hsl.hue / 14) * 14;
    const saturationBucket = Math.round(hsl.saturation * 10);
    const lightnessBucket = Math.round(hsl.lightness * 10);
    const bucketKey = `${hueBucket}-${saturationBucket}-${lightnessBucket}`;
    const chromaWeight = 0.45 + hsl.saturation;
    const lightnessWeight = 1 - Math.abs(hsl.lightness - 0.52);
    const weight = chromaWeight * lightnessWeight;
    const bucket = buckets.get(bucketKey) ?? {
      red: 0,
      green: 0,
      blue: 0,
      score: 0,
    };

    bucket.red += red * weight;
    bucket.green += green * weight;
    bucket.blue += blue * weight;
    bucket.score += weight;
    buckets.set(bucketKey, bucket);
  }

  let dominantBucket = null;

  buckets.forEach((bucket) => {
    if (!dominantBucket || bucket.score > dominantBucket.score) {
      dominantBucket = bucket;
    }
  });

  if (!dominantBucket) return null;

  return {
    red: dominantBucket.red / dominantBucket.score,
    green: dominantBucket.green / dominantBucket.score,
    blue: dominantBucket.blue / dominantBucket.score,
  };
}

async function getCoverPalette(imageUrl, signal) {
  if (!imageUrl) return getFallbackPalette();

  try {
    const image = await loadImage(imageUrl, signal);
    const dominantPixel = getDominantPixel(image);

    if (!dominantPixel) return getFallbackPalette();

    return getPaletteFromRgb(
      dominantPixel.red,
      dominantPixel.green,
      dominantPixel.blue,
    );
  } catch (error) {
    if (error.name === "AbortError") throw error;
    return getFallbackPalette();
  }
}

export async function enrichTracksWithCoverPalettes(tracks, signal) {
  return Promise.all(
    tracks.map(async (track) => {
      const palette = await getCoverPalette(track.image, signal);

      return palette ? { ...track, ...palette } : track;
    }),
  );
}
