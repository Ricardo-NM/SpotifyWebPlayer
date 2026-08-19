import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { createViteSpotifyApiPlugin } from "./api/spotify.js";

export default defineConfig({
  plugins: [tailwindcss(), createViteSpotifyApiPlugin()],
});
