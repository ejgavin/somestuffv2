# Some Stuff Poker and Blackjack

A standalone multiplayer card room for somestuffv2, with private Texas Hold'em and Blackjack tables.

## API

The browser uses only HTTP requests:

- POST /api/poker/create creates a private room.
- POST /api/poker/join joins with the six-character code.
- GET /api/poker/room/:code uses HTTP long polling for table updates.
- POST /api/poker/action sends a move to the server.

Create rooms with `gameMode: "poker"` or `gameMode: "blackjack"`. Blackjack actions are `hit`, `stand`, and `double`; the server deals, hides the dealer's hole card, settles wins, pushes, busts, and natural blackjacks, then synchronizes each update through the same room polling API.

The server owns the deck, chips, turn order, and payouts and validates every action. Texas Hold'em hides each player's hole cards until showdown. Blackjack shares player hands with the table while hiding the dealer's hole card until the round ends. No WebSocket or client-side peer connection is used.

somestuffserver/poker.js is the API module. The production somestuffserver
dispatcher exposes it automatically at /api/poker. Local previews call that
same production API endpoint.

## Room lifetime

Rooms are stored in the API process memory and expire after four hours without
activity. Keep the API on a single server instance while a table is active;
restarting the server ends active rooms. Chips are virtual and have no cash
value.

## Preview

Put this folder at somestuffv2/poker. Local and hosted pages use the
somestuffserver.koyeb.app API.
