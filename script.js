
/* CHESSX COMPLETE CHESS GAME */

if (typeof Chess === "undefined") {
  alert("Chess library load झाली नाही. Internet connection तपासा आणि page refresh करा.");
} else {
  const game = new Chess();

  const boardEl = document.getElementById("board");
  const modeEl = document.getElementById("mode");
  const difficultyEl = document.getElementById("difficulty");
  const statusEl = document.getElementById("status");
  const messageEl = document.getElementById("message");
  const movesEl = document.getElementById("moves");

  let selected = null;
  let legalMoves = [];
  let flipped = false;
  let lastMove = null;
  let thinking = false;

  const symbols = {
    wk:"♔", wq:"♕", wr:"♖", wb:"♗", wn:"♘", wp:"♙",
    bk:"♚", bq:"♛", br:"♜", bb:"♝", bn:"♞", bp:"♟"
  };

  const files = "abcdefgh";
  const ranks = "87654321";

  function say(text) {
    messageEl.textContent = text;
  }

  function squareName(file, rank) {
    return files[file] + ranks[rank];
  }

  function render() {
    boardEl.innerHTML = "";

    const board = game.board();

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {

        const file = flipped ? 7 - col : col;
        const rank = flipped ? 7 - row : row;

        const name = squareName(file, rank);
        const piece = board[rank][file];

        const el = document.createElement("button");
        el.type = "button";
        el.className = "square " +
          ((file + rank) % 2 === 0 ? "light" : "dark");

        el.setAttribute("aria-label", name);

        if (selected === name) {
          el.classList.add("selected");
        }

        if (lastMove &&
            (lastMove.from === name || lastMove.to === name)) {
          el.classList.add("last");
        }

        if (piece) {
          const span = document.createElement("span");
          span.className = "piece " +
            (piece.color === "w" ? "white" : "black");

          span.textContent = symbols[piece.color + piece.type];
          el.appendChild(span);
        }

        if (legalMoves.some(m => m.to === name)) {
          const mark = document.createElement("span");
          mark.className = piece ? "capture-ring" : "legal-dot";
          el.appendChild(mark);
        }

        if (col === 0) {
          const c = document.createElement("span");
          c.className = "coord rank";
          c.textContent = ranks[rank];
          el.appendChild(c);
        }

        if (row === 7) {
          const c = document.createElement("span");
          c.className = "coord file";
          c.textContent = files[file];
          el.appendChild(c);
        }

        el.addEventListener("click", () => onSquare(name));
        boardEl.appendChild(el);
      }
    }

    updateStatus();
    renderMoves();
    updatePlayers();
  }

  function onSquare(name) {
    if (thinking || game.game_over()) return;

    const piece = game.get(name);

    if (selected) {
      const choices = legalMoves.filter(m => m.to === name);

      if (choices.length) {
        let promotion = "q";

        if (choices.some(m => m.promotion)) {
          const answer = (
            prompt("Promote to: q=Queen, r=Rook, b=Bishop, n=Knight", "q")
            || "q"
          ).toLowerCase();

          promotion = ["q", "r", "b", "n"].includes(answer)
            ? answer : "q";
        }

        const move = game.move({
          from: selected,
          to: name,
          promotion: promotion
        });

        if (move) {
          lastMove = { from: move.from, to: move.to };
          selected = null;
          legalMoves = [];
          render();
          afterHumanMove();
          return;
        }
      }
    }

    if (piece && piece.color === game.turn()) {
      selected = name;
      legalMoves = game.moves({
        square: name,
        verbose: true
      });

      say("Legal moves are highlighted. Choose a destination.");
      render();

    } else {
      selected = null;
      legalMoves = [];
      say("Select one of your own pieces.");
      render();
    }
  }

  function updateStatus() {
    let text = game.turn() === "w"
      ? "White to move"
      : "Black to move";

    if (game.in_checkmate()) {
      text = "Checkmate — " +
        (game.turn() === "w" ? "Black" : "White") + " wins!";
    } else if (game.in_stalemate()) {
      text = "Draw — stalemate.";
    } else if (game.in_draw()) {
      text = "Game drawn.";
    } else if (game.in_check()) {
      text += " · Check!";
    }

    statusEl.textContent = text;

    document.getElementById("undo").disabled =
      game.history().length === 0 || thinking;
  }

  function renderMoves() {
    const history = game.history();

    if (!history.length) {
      movesEl.innerHTML =
        '<p class="empty">Moves will appear here.</p>';
      return;
    }

    movesEl.innerHTML = "";

    for (let i = 0; i < history.length; i += 2) {
      const row = document.createElement("div");
      row.className = "move-row";

      const no = document.createElement("span");
      no.className = "move-no";
      no.textContent = (i / 2 + 1) + ".";

      const white = document.createElement("span");
      white.className = "move-san";
      white.textContent = history[i] || "";

      const black = document.createElement("span");
      black.className = "move-san";
      black.textContent = history[i + 1] || "";

      row.append(no, white, black);
      movesEl.appendChild(row);
    }

    movesEl.scrollTop = movesEl.scrollHeight;
  }

  function updatePlayers() {
    const computer = modeEl.value === "computer";

    document.getElementById("top-player").textContent =
      computer ? "Computer (Black)" : "Black";

    document.getElementById("bottom-player").textContent =
      computer ? "You (White)" : "White";

    document.getElementById("top-caption").textContent =
      computer ? "Computer" : "Player 2";

    document.getElementById("bottom-caption").textContent =
      computer ? "You" : "Player 1";

    document.getElementById("top-turn").classList.toggle(
      "active", game.turn() === "b" && !game.game_over()
    );

    document.getElementById("bottom-turn").classList.toggle(
      "active", game.turn() === "w" && !game.game_over()
    );
  }

  function afterHumanMove() {
    if (game.game_over()) {
      say(statusEl.textContent);
      return;
    }

    say(game.in_check() ? "Check!" : "Move played.");

    if (modeEl.value === "computer" && game.turn() === "b") {
      setTimeout(computerMove, 350);
    }
  }

  function pieceValue(p) {
    return ({p:1, n:3, b:3, r:5, q:9, k:100})[p] || 0;
  }

  function computerMove() {
    if (game.game_over() || modeEl.value !== "computer") return;

    thinking = true;
    updateStatus();
    say("Computer is thinking...");

    const moves = game.moves({ verbose: true });

    if (!moves.length) {
      thinking = false;
      render();
      return;
    }

    let chosen;

    if (difficultyEl.value === "easy") {
      const captures = moves.filter(m => m.captured);
      const pool = captures.length && Math.random() < 0.65
        ? captures : moves;

      chosen = pool[Math.floor(Math.random() * pool.length)];

    } else {
      const score = m =>
        (m.captured
          ? pieceValue(m.captured) * 10 - pieceValue(m.piece)
          : 0) +
        (m.promotion ? 80 : 0) +
        (m.san.includes("+") ? 35 : 0) +
        (m.san.includes("#") ? 10000 : 0) +
        Math.random() * 8;

      chosen = moves.slice().sort(
        (a, b) => score(b) - score(a)
      )[0];
    }

    const played = game.move({
      from: chosen.from,
      to: chosen.to,
      promotion: chosen.promotion || "q"
    });

    if (played) {
      lastMove = { from: played.from, to: played.to };
    }

    thinking = false;
    selected = null;
    legalMoves = [];

    render();

    say(
      game.game_over()
        ? statusEl.textContent
        : "Computer played " + (played ? played.san : "a move") + ". Your turn."
    );
  }

  // NEW GAME
  document.getElementById("new-game").addEventListener("click", () => {
    game.reset();
    selected = null;
    legalMoves = [];
    lastMove = null;
    thinking = false;
    render();
    say("New game started. White moves first.");
  });

  // UNDO
  document.getElementById("undo").addEventListener("click", () => {
    if (thinking || !game.history().length) return;

    game.undo();

    if (
      modeEl.value === "computer" &&
      game.turn() === "b" &&
      game.history().length
    ) {
      game.undo();
    }

    selected = null;
    legalMoves = [];

    const history = game.history({ verbose: true });

    lastMove = history.length
      ? {
          from: history[history.length - 1].from,
          to: history[history.length - 1].to
        }
      : null;

    render();
    say("Last move undone.");
  });

  // FLIP BOARD
  document.getElementById("flip").addEventListener("click", () => {
    flipped = !flipped;
    render();
  });

  // HINT
  document.getElementById("hint").addEventListener("click", () => {
    if (game.game_over()) {
      say("The game is over.");
      return;
    }

    const moves = game.moves({ verbose: true });

    if (!moves.length) return;

    const captures = moves.filter(m => m.captured);
    const pick = captures[0] || moves[
      Math.floor(Math.random() * moves.length)
    ];

    selected = pick.from;
    legalMoves = game.moves({
      square: selected,
      verbose: true
    });

    render();
    say("Hint: consider moving " + pick.from + " to " + pick.to + ".");
  });

  // CHANGE GAME MODE
  modeEl.addEventListener("change", () => {
    game.reset();
    selected = null;
    legalMoves = [];
    lastMove = null;
    thinking = false;
    render();
    say("Mode changed. A fresh game has started.");
  });

  // COMPUTER DIFFICULTY
  difficultyEl.addEventListener("change", () => {
    say(
      "Computer strength set to " +
      difficultyEl.options[difficultyEl.selectedIndex].text + "."
    );
  });

  // COPY PGN
  document.getElementById("copy-pgn").addEventListener("click", async () => {
    const pgn = game.pgn() || "No moves yet.";

    try {
      await navigator.clipboard.writeText(pgn);
      say("PGN copied.");
    } catch (error) {
      say("Clipboard unavailable. PGN: " + pgn);
    }
  });

  // START GAME
  render();
}
