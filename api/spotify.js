import fs from "node:fs";
import path from "node:path";
import { Buffer } from "node:buffer";

const spotifyAccountsUrl = "https://accounts.spotify.com/api/token";
const spotifySearchUrl = "https://api.spotify.com/v1/search";
const spotifyTracksUrl = "https://api.spotify.com/v1/tracks";
const defaultTracksPath = path.resolve("src/data/spotifyTracks.json");
const tracksCachePath = path.resolve(".cache/spotify-tracks.json");
const tracksCacheTtlMs = 10 * 60 * 1000;
const allowedArtworkHosts = new Set([
  "i.scdn.co",
  "mosaic.scdn.co",
  "image-cdn-ak.spotifycdn.com",
]);
const knownTrackIds = new Map([
  ["starboy|the weeknd, daft punk", "7MXVkk9YMctZqd1Srtv4MB"],
  ["cologne|junior h, ovi", "1ULnQ2yn5LeQX4LrROm1RD"],
  ["esta noche|charles ans", "5vS3tfCF9cEnK32q7YrVNs"],
  ["innerbloom|rufus du sol", "6CGMZijOAZvTXG21T8t6R0"],
  [
    "ramsterdam - jorn van deynhoven extended remix|ram, jorn van deynhoven",
    "4Qme2qmSqORtRRM9hTC5hH",
  ],
  ["needed you|illenium, dia frampton", "69hRZ2PUkMc61HXFicoMUk"],
]);

let tokenCache = {
  accessToken: "",
  expiresAt: 0,
};
let tracksCache = {
  payload: null,
  signature: "",
  updatedAt: 0,
};
let pendingTracksRequest = null;
let spotifySearchRateLimitUntil = 0;
let spotifySearchRateLimitRetryAfter = "";

class SpotifyApiError extends Error {
  constructor(message, statusCode, retryAfter = "") {
    super(message);
    this.name = "SpotifyApiError";
    this.statusCode = statusCode;
    this.retryAfter = retryAfter;
  }
}

function getRetryDelayMs(retryAfter) {
  const retryValue = Number(retryAfter);

  if (!Number.isFinite(retryValue) || retryValue <= 0) {
    return 60_000;
  }

  const retryDelay = retryValue > 1000 ? retryValue : retryValue * 1000;

  return Math.min(Math.max(retryDelay, 2000), 90_000);
}

export function loadDotEnv(envPath = path.resolve(".env")) {
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);

  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine || trimmedLine.startsWith("#")) continue;

    const separatorIndex = trimmedLine.indexOf("=");
    if (separatorIndex === -1) continue;

    const key = trimmedLine.slice(0, separatorIndex).trim();
    const value = trimmedLine
      .slice(separatorIndex + 1)
      .trim()
      .replace(/^["']|["']$/g, "");

    if (key?.startsWith("SPOTIFY_") || process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function getCredentials() {
  loadDotEnv();

  return {
    clientId: process.env.SPOTIFY_CLIENT_ID,
    clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
    market: process.env.SPOTIFY_MARKET,
  };
}

function readTrackRequests(tracksPath = defaultTracksPath) {
  const rawTracks = JSON.parse(fs.readFileSync(tracksPath, "utf8"));

  if (!Array.isArray(rawTracks)) {
    throw new Error("src/data/spotifyTracks.json must contain an array.");
  }

  return rawTracks
    .map((track) => ({
      title: String(track.title ?? "").trim(),
      artist: String(track.artist ?? "").trim(),
    }))
    .filter((track) => track.title && track.artist);
}

function getTracksCacheSignature({ market, requestedTracks }) {
  return JSON.stringify({
    market: market ?? "",
    tracks: requestedTracks,
  });
}

function readTracksDiskCache(signature) {
  if (!fs.existsSync(tracksCachePath)) return null;

  try {
    const cached = JSON.parse(fs.readFileSync(tracksCachePath, "utf8"));
    if (cached.signature !== signature) return null;

    return cached;
  } catch {
    return null;
  }
}

function writeTracksDiskCache(signature, payload) {
  fs.mkdirSync(path.dirname(tracksCachePath), { recursive: true });
  fs.writeFileSync(
    tracksCachePath,
    JSON.stringify(
      {
        payload,
        signature,
        updatedAt: Date.now(),
      },
      null,
      2,
    ),
  );
}

function getCachedTracks(signature, { allowExpired = false } = {}) {
  const now = Date.now();
  const memoryCacheMatches =
    tracksCache.signature === signature && tracksCache.payload;

  if (
    memoryCacheMatches &&
    (allowExpired || now - tracksCache.updatedAt < tracksCacheTtlMs)
  ) {
    return tracksCache.payload;
  }

  const diskCache = readTracksDiskCache(signature);

  if (
    diskCache?.payload &&
    (allowExpired || now - diskCache.updatedAt < tracksCacheTtlMs)
  ) {
    tracksCache = diskCache;
    return diskCache.payload;
  }

  return null;
}

function setCachedTracks(signature, payload) {
  tracksCache = {
    payload,
    signature,
    updatedAt: Date.now(),
  };
  writeTracksDiskCache(signature, payload);
}

async function requestSpotifyToken(clientId, clientSecret) {
  const now = Date.now();

  if (tokenCache.accessToken && tokenCache.expiresAt > now + 30_000) {
    return tokenCache.accessToken;
  }

  const authorization = Buffer.from(`${clientId}:${clientSecret}`).toString(
    "base64",
  );
  const response = await fetch(spotifyAccountsUrl, {
    method: "POST",
    headers: {
      Authorization: `Basic ${authorization}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
  });

  if (!response.ok) {
    throw new SpotifyApiError(
      `Spotify token request failed with ${response.status}.`,
      response.status,
      response.headers.get("retry-after") ?? "",
    );
  }

  const token = await response.json();
  tokenCache = {
    accessToken: token.access_token,
    expiresAt: now + token.expires_in * 1000,
  };

  return tokenCache.accessToken;
}

function getPrimaryArtist(artist) {
  return artist.split(",")[0].trim();
}

function buildSearchQuery({ title, artist }) {
  return `track:"${title}" artist:"${getPrimaryArtist(artist)}"`;
}

function normalizeLookupText(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function getKnownTrackId({ title, artist }) {
  return knownTrackIds.get(
    `${normalizeLookupText(title)}|${normalizeLookupText(artist)}`,
  );
}

function getTrackPalette(seed) {
  let hash = 0;

  for (const character of seed) {
    hash = (hash << 5) - hash + character.charCodeAt(0);
    hash |= 0;
  }

  const hue = Math.abs(hash) % 360;

  return {
    color: `hsl(${hue} 42% 20%)`,
    tint: `hsl(${hue} 68% 48% / .48)`,
    accent: `hsl(${(hue + 18) % 360} 88% 66%)`,
  };
}

function formatDuration(durationMs) {
  const totalSeconds = Math.round(durationMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");

  return `${minutes}:${seconds}`;
}

function normalizeTrack(spotifyTrack) {
  const image = spotifyTrack.album?.images?.[0]?.url ?? "";
  const artistNames = spotifyTrack.artists.map((artist) => artist.name);
  const palette = getTrackPalette(spotifyTrack.id);

  return {
    id: spotifyTrack.id,
    title: spotifyTrack.name,
    artist: artistNames.join(", "),
    artists: artistNames,
    album: spotifyTrack.album?.name ?? "",
    duration: formatDuration(spotifyTrack.duration_ms),
    durationSeconds: Math.round(spotifyTrack.duration_ms / 1000),
    image,
    spotifyUrl: spotifyTrack.external_urls?.spotify ?? "",
    uri: spotifyTrack.uri,
    ...palette,
  };
}

async function searchTrack(trackRequest, accessToken, market) {
  const query = new URLSearchParams({
    q: buildSearchQuery(trackRequest),
    type: "track",
    limit: "1",
  });

  if (market) {
    query.set("market", market);
  }

  const response = await fetch(`${spotifySearchUrl}?${query}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new SpotifyApiError(
      `Spotify search failed with ${response.status}.`,
      response.status,
      response.headers.get("retry-after") ?? "",
    );
  }

  const result = await response.json();
  const [track] = result.tracks?.items ?? [];

  return track ? normalizeTrack(track) : null;
}

async function getTracksByIds(trackIds, accessToken, market) {
  if (trackIds.length === 0) return [];

  const tracks = [];

  for (const trackId of trackIds) {
    const query = new URLSearchParams();

    if (market) {
      query.set("market", market);
    }

    const queryString = query.toString();
    const response = await fetch(
      `${spotifyTracksUrl}/${trackId}${queryString ? `?${queryString}` : ""}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    if (!response.ok) {
      throw new SpotifyApiError(
        `Spotify track request failed with ${response.status}.`,
        response.status,
        response.headers.get("retry-after") ?? "",
      );
    }

    tracks.push(normalizeTrack(await response.json()));
  }

  return tracks;
}

export async function getSpotifyTracks() {
  const { clientId, clientSecret, market } = getCredentials();
  const requestedTracks = readTrackRequests();
  const signature = getTracksCacheSignature({ market, requestedTracks });
  const cachedTracks = getCachedTracks(signature);

  if (cachedTracks) {
    return cachedTracks;
  }

  const needsSearch = requestedTracks.some((trackRequest) => {
    return !getKnownTrackId(trackRequest);
  });

  if (needsSearch && Date.now() < spotifySearchRateLimitUntil) {
    throw new SpotifyApiError(
      "Spotify search is temporarily rate limited.",
      429,
      spotifySearchRateLimitRetryAfter,
    );
  }

  if (pendingTracksRequest) {
    return pendingTracksRequest;
  }

  if (!clientId || !clientSecret) {
    throw new Error(
      "Missing SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET in .env.",
    );
  }

  pendingTracksRequest = (async () => {
    const accessToken = await requestSpotifyToken(clientId, clientSecret);
    const resolvedTracks = new Array(requestedTracks.length).fill(null);
    const knownTrackRequests = [];
    const searchTrackRequests = [];
    const missingTracks = [];

    requestedTracks.forEach((trackRequest, index) => {
      const knownTrackId = getKnownTrackId(trackRequest);

      if (knownTrackId) {
        knownTrackRequests.push({
          id: knownTrackId,
          index,
          trackRequest,
        });
        return;
      }

      searchTrackRequests.push({
        index,
        trackRequest,
      });
    });

    const knownTracks = await getTracksByIds(
      knownTrackRequests.map(({ id }) => id),
      accessToken,
      market,
    );

    knownTrackRequests.forEach(({ index, trackRequest }, requestIndex) => {
      const track = knownTracks[requestIndex];

      if (track) {
        resolvedTracks[index] = track;
      } else {
        missingTracks.push(trackRequest);
      }
    });

    for (const { index, trackRequest } of searchTrackRequests) {
      const track = await searchTrack(trackRequest, accessToken, market);

      if (track) {
        resolvedTracks[index] = track;
      } else {
        missingTracks.push(trackRequest);
      }
    }

    const payload = {
      tracks: resolvedTracks.filter(Boolean),
      missingTracks,
    };

    setCachedTracks(signature, payload);
    return payload;
  })();

  try {
    return await pendingTracksRequest;
  } catch (error) {
    if (error.statusCode === 429) {
      spotifySearchRateLimitRetryAfter = error.retryAfter;
      spotifySearchRateLimitUntil = Date.now() + getRetryDelayMs(error.retryAfter);
    }

    const staleTracks = getCachedTracks(signature, { allowExpired: true });

    if (staleTracks) {
      return {
        ...staleTracks,
        warning: error.message,
      };
    }

    throw error;
  } finally {
    pendingTracksRequest = null;
  }
}

function sendJson(response, statusCode, payload) {
  response.statusCode = statusCode;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(JSON.stringify(payload));
}

export async function handleSpotifyTracksRequest(_request, response) {
  try {
    const payload = await getSpotifyTracks();
    sendJson(response, 200, payload);
  } catch (error) {
    sendJson(response, error.statusCode ?? 500, {
      error: error.message,
      retryAfter: error.retryAfter,
      retryAfterMs: error.retryAfter
        ? getRetryDelayMs(error.retryAfter)
        : undefined,
    });
  }
}

export async function handleSpotifyArtworkRequest(request, response) {
  try {
    const requestUrl = new URL(request.url, "http://localhost");
    const artworkUrl = new URL(requestUrl.searchParams.get("url") ?? "");

    if (
      artworkUrl.protocol !== "https:" ||
      !allowedArtworkHosts.has(artworkUrl.hostname)
    ) {
      sendJson(response, 400, {
        error: "Unsupported artwork URL.",
      });
      return;
    }

    const artworkResponse = await fetch(artworkUrl);

    if (!artworkResponse.ok) {
      sendJson(response, artworkResponse.status, {
        error: "Unable to load artwork.",
      });
      return;
    }

    const contentType =
      artworkResponse.headers.get("content-type") ?? "image/jpeg";
    const buffer = Buffer.from(await artworkResponse.arrayBuffer());

    response.statusCode = 200;
    response.setHeader("Content-Type", contentType);
    response.setHeader("Cache-Control", "public, max-age=86400");
    response.end(buffer);
  } catch {
    sendJson(response, 400, {
      error: "Invalid artwork URL.",
    });
  }
}

export function createViteSpotifyApiPlugin() {
  return {
    name: "spotify-api",
    configureServer(server) {
      server.middlewares.use("/api/tracks", handleSpotifyTracksRequest);
      server.middlewares.use("/api/artwork", handleSpotifyArtworkRequest);
    },
  };
}
