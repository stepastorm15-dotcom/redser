# Chess Sandbox

A small Node.js + WebSocket chess playground. The app lives in this subdirectory so the existing Redser project at the repository root is untouched.

## Run locally

```bash
cd chess-sandbox
npm install
npm start
```

Open http://localhost:3000.

## Deploy

The Node WebSocket server can run on a Node host with root directory `chess-sandbox`, runtime Node, and start command `npm start`.

### Cloudflare multiplayer backend

A separate WebSocket backend is available using a Durable Object per room. It stores room state in Durable Object storage and uses hibernatable WebSockets. To deploy it:

```bash
cd chess-sandbox
npm install
npx wrangler login
npm run deploy:cloudflare
```

After deployment, copy the Worker `workers.dev` HTTPS origin (for example, `https://chess-sandbox-rooms.<account>.workers.dev`). In `public/index.html`, set the `content` value of `meta[name="chess-ws-url"]` to the same origin with `https://` changed to `wss://`. The client appends the room code to this URL automatically. Then publish the static `public/` directory on GitHub Pages as usual.

The Cloudflare adapter stores each room in its own Durable Object, keeps WebSocket sessions across idle hibernation, and runs configured team AI from server alarms (so AI turns do not depend on the room owner's browser). The three AI levels use different move-selection pools; this is a lightweight heuristic, not a deep chess engine. The adapter is a first deployment target and should be tested with two browser sessions before public play. The existing Node server remains available for local development and Node hosting; its multiplayer AI still runs in the owner's browser.
 
## Current scope

The board includes undo/redo (also Ctrl+Z/Ctrl+Y), board rotation, check highlighting, a captured-piece tray, sound toggle, JSON import/export, and automatic local-session saving in the browser. Room invitations can be copied, and chat/join fields support Enter. These are client-side conveniences; multiplayer undo is restricted to the room owner.


Includes solo sandbox, a basic classic-move mode, shared rooms, invitation links, chat, owner board editing, four team colours, custom rider and archer piece types. Archers can fire along their file, have three shots, then reload over three turn passes; firing includes a short sound effect. Room board state is also written to `data/rooms.json` and restored when the Node.js server restarts. Connected players and chat history are not persisted; the first player to reconnect becomes the room owner. Persistence survives restarts only when the host preserves the service filesystem (ephemeral hosts may discard it on redeploy). This is an early playable version, not a tournament-grade chess engine: server-side validation is still partial, and accounts, full anti-cheat protection, and durable hosted storage are not implemented.\n\n## Local chess bot\n\nClassic chess mode includes a lightweight local bot. Enable it with the “Играть против бота” button; the human plays White and the bot plays Black. It chooses from the moves currently accepted by the classic-mode move validator, preferring captures, central squares, and pawn advancement. This is a simple heuristic opponent, not a strong chess engine.\n\n\n## Bot levels and board editing\n\nThe local bot has three levels: “Глупый”, “Нормальный”, and “Умный”. It uses alpha-beta search, capture/promotion-aware move ordering, and a material/positional evaluation; weaker levels deliberately make more mistakes. Board tools remain available during bot games so players can place or remove pieces and disable squares mid-game. The engine is still a lightweight custom opponent, not a full FIDE-rules engine. The board is displayed above the editor, and the dedicated “Битва против ИИ” tab starts a local game with the human playing White.\n

## Added piece presentation

The sandbox now includes a decorative flag-bearer token (⚑), board coordinate labels, keyboard navigation between focused squares, and persistent board orientation and sound preferences. JSON export/import now preserves move history, captured pieces, castling rights, en-passant target, and last move. The flag-bearer is a sandbox decoration only; no chess movement rule has been assigned to it.


Recent reliability pass: multiplayer validation now accepts the decorative flag-bearer and permits an archer to shoot the first occupied square in its line, including a friendly piece, matching the client sandbox rule. Archer shots that would expose the shooter king are rejected before creating undo/capture history. JSON import validates archer ammunition and reload values; export records its timestamp. The board controls have additional mobile layout and keyboard-focus improvements.


Additional polish: local autosaves now retain the finished-game flag, websocket messages are parsed defensively, chat is bounded to the latest 80 messages and autoscrolls, and connection errors show a retry hint. Piece rendering tolerates unknown piece identifiers without crashing.

## Multiplayer move validation

Guest moves are now checked by the server against the moving piece's movement geometry, path obstruction, team ownership, promotion, en-passant capture, and castling rook displacement. This reduces forged board updates: the server checks king safety, castling transit safety, archer shot paths, and retains en-passant eligibility from the immediately preceding double-step. Castling rights are tracked server-side and revoked when a king or corner rook moves or the corner rook is captured. This is still not a complete anti-cheat system or a tournament-grade chess engine.

The HTTP server serves the PWA manifest with its dedicated `application/manifest+json` media type, avoids stale manifest caching, and adds a restrictive Permissions-Policy alongside the existing content-security and referrer policies. Multiplayer board payloads are schema-checked before both owner edits and guest moves are accepted.

## Server smoke tests

Run `npm test` from this directory. The built-in Node.js test runner starts an isolated local server process and checks the app shell, security headers, HEAD handling, PWA manifest MIME/cache headers, unsupported methods, path traversal protection, and WebSocket room team assignment/capacity, and server-side acceptance/rejection of guest rook moves.


The multiplayer smoke suite also exercises a legal kingside castle, rejects forged en-passant captures, verifies that a genuine pawn double-step creates an en-passant target, checks archer ammunition, and rejects castling after a king has moved even if the room owner edits it back to its starting square.


## Royal War 3×3

The local-only “Королевская война 3×3” mode combines nine connected 10×10 boards into one 30×30 battlefield. White starts at the south edge, Black at the north, Red at the east, and Green at the west. Each army has an expanded ten-piece back rank, including two flag-bearers. The central flag can be picked up and carried by a flag-bearer to the team's home edge. The last surviving king wins a half-victory if the flag was not delivered, or a full victory if that team delivered it. Losing your king means defeat. The mode includes a sandbox toggle, arbitrary piece placement, square removal/restoration, and team-coloured square painting. This is an experimental local ruleset, not a network multiplayer mode.
