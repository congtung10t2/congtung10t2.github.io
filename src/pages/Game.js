import { Link } from "react-router-dom";
import "../App.css";

const NAME = "Hoang Cong Tung";

// The game is a self-contained page in public/game, so it is embedded as-is.
export default function Game() {
  return (
    <div className="game-page">
      <div className="wrap">
        <header className="top" id="top">
          <div className="brand">{NAME}</div>
          <nav>
            <Link to="/">Home</Link>
            <Link to="/game">Game</Link>
          </nav>
        </header>
      </div>
      <iframe
        title="PokéLands 3D — Adventure"
        src={`${process.env.PUBLIC_URL}/game/index.html`}
        allow="autoplay; fullscreen"
        style={{ width: "100%", height: "calc(100vh - 90px)", minHeight: 520, border: 0, display: "block" }}
      />
    </div>
  );
}
