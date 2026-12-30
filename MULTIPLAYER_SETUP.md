## Split production hosting

See [deployment instructions](DEPLOYMENT.md) for the current exact configuration. Production serves API and sockets on Railway, with static files and invites on Vercel. Combined hosting below applies to local development.

# Guest rooms
Run npm ci, npm run build and npm start from the root with Node 24. Default HOST is 127.0.0.1 and PORT is 2567. Use one Node process for static files, invitation routes and Colyseus sockets. To test across trusted LAN devices, set HOST to 0.0.0.0 and open the host LAN address on both devices. Loopback invitations only work locally. Public hosting needs TLS, WebSocket upgrades, origin checks, rate limits and capacity tests. Rooms are in memory. Node 24 provides node:sqlite. By default apex.sqlite lives in the server working directory. Set AV_RECORDS to a writable persistent volume file and retain it across deployments. No external database daemon is required. Use matching av-race-8 clients. The service message is accepted only when the server has latched the physical stall.

Create a room, optionally set a password and invite another guest via /join/CODE. Both players load the same layout and ready up before host start. Reconnection window is 20 seconds. Rebuild and restart after protocol changes. Run node tests/online.mjs for two Chrome contexts and node tests/authority.mjs for two headless protocol clients. Install Chrome first. Set GAME_URL to the server origin.

## 2.0 Phase 1

Saved garage paint initializes the guest swatch. Room selection can override it. The existing authoritative protocol and SQLite schema are unchanged. The offline fuel option is excluded from room settings.
