import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  handleSpotifyArtworkRequest,
  handleSpotifyTracksRequest,
} from "./api/spotify.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, "dist");
const port = Number(process.env.PORT ?? 4173);

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".jpg": "image/jpeg",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

function sendFile(response, filePath) {
  const extension = path.extname(filePath);
  response.statusCode = 200;
  response.setHeader(
    "Content-Type",
    contentTypes[extension] ?? "application/octet-stream",
  );
  fs.createReadStream(filePath).pipe(response);
}

function resolvePublicFile(urlPath) {
  const normalizedUrlPath = decodeURIComponent(urlPath.split("?")[0]);
  const requestedPath =
    normalizedUrlPath === "/" ? "/index.html" : normalizedUrlPath;
  const filePath = path.normalize(path.join(distDir, requestedPath));

  if (!filePath.startsWith(distDir)) {
    return null;
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    return filePath;
  }

  return path.join(distDir, "index.html");
}

const server = http.createServer((request, response) => {
  if (request.url?.startsWith("/api/tracks")) {
    handleSpotifyTracksRequest(request, response);
    return;
  }

  if (request.url?.startsWith("/api/artwork")) {
    handleSpotifyArtworkRequest(request, response);
    return;
  }

  if (!fs.existsSync(distDir)) {
    response.statusCode = 404;
    response.end("Run npm run build before npm start.");
    return;
  }

  const filePath = resolvePublicFile(request.url ?? "/");

  if (!filePath) {
    response.statusCode = 403;
    response.end("Forbidden");
    return;
  }

  sendFile(response, filePath);
});

server.listen(port, () => {
  console.log(`SpotifyWebPlayer server running at http://localhost:${port}`);
});
