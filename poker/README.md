# Sunday Club Poker

A standalone free-play Texas Hold'em room for somestuffv2.

## API

The browser uses only HTTP requests:

- POST /api/poker/create creates a private room.
- POST /api/poker/join joins with the six-character code.
- GET /api/poker/room/:code uses HTTP long polling for table updates.
- POST /api/poker/action sends a move to the server.

The server deals cards, owns the stacks and turn order, validates every action,
and sends each player only their own hole cards until showdown. No WebSocket or
client-side peer connection is used.

somestuffserver/poker.js is the API module. The production somestuffserver
dispatcher exposes it automatically at /api/poker; the small local
server.mjs also routes these endpoints for local previews.

## Room lifetime

Rooms are stored in the API process memory and expire after four hours without
activity. Keep the API on a single server instance while a table is active;
restarting the server ends active rooms. Chips are virtual and have no cash
value.

## Preview

Put this folder at somestuffv2/poker. Local pages use
http://127.0.0.1:8787/api/poker; hosted pages use the
somestuffserver.koyeb.app API.
