# Next.js Chess Engine

A modern, fully-featured chess web app built with Next.js, React, and TypeScript. Features a strong AI powered by Stockfish, a beautiful animated UI, and full chess rules support.

## Features

- ⚡ **Stockfish AI**: Play against one of the strongest chess engines in the world, running in your browser via Web Worker.
- 🎨 **Modern UI**: Responsive, glassmorphic design with smooth piece movement and move highlighting.
- ⏱️ **Timers & Increments**: Choose from 3, 5, or 10 minute games, with optional increment per move.
- 📝 **Move History**: See all moves in a scrollable, interactive panel.
- ♔ **Full Chess Rules**: Supports castling, en passant, pawn promotion, stalemate, and checkmate.
- 🔄 **Undo & New Game**: Instantly undo moves or start a new game.
- 🧠 **Adaptive AI Level**: Stockfish depth can be adjusted, and the app prompts you to increase/decrease difficulty after each game.
- ✨ **Animations**: Smooth, centered piece movement and animated UI elements.

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   # or
   yarn install
   ```
2. **Run the development server:**
   ```bash
   npm run dev
   # or
   yarn dev
   ```
3. **Open your browser:**
   Visit [http://localhost:3000](http://localhost:3000)

## Project Structure

- `src/app/page.tsx` — Main app UI and game logic
- `src/components/Chessboard.tsx` — Chessboard rendering and piece animation
- `src/engine/ai.ts` — Stockfish AI integration
- `src/engine/chess.ts` — Chess rules and move validation
- `public/stockfish.js` — Stockfish engine (browser build)

## Customization
- Change Stockfish strength in the right panel dropdown
- Adjust timer and increment options before starting a game

## License
MIT

---

Built with ❤️ using Next.js, React, and Stockfish.
