// Server-side ElevenLabs client. Never import this from the web app, the portfolio
// or the iOS shell: anything that runs on a phone or in a browser would expose the key.
import { fileURLToPath } from 'node:url';
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';

// Load ELEVENLABS_API_KEY from the repo's .env (git-ignored) when it exists.
// A key already set in the environment wins; in cloud sessions the proxy adds it to requests.
try {
  process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)));
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

// The SDK reads ELEVENLABS_API_KEY from the environment.
export const elevenlabs = new ElevenLabsClient();
