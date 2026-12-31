
"use strict";

// IMPORTANT: Local testing only.
// For GitHub Pages, replace this with your deployed backend URL.
const API_URL = "http://127.0.0.1:5000/api/auth";

// ===============================
// LOGIN / SIGNUP
// ===============================

function showLogin() {
    document.getElementById("loginModal").style.display = "flex";
    document.getElementById("loginSection").style.display = "block";
    document.getElementById("signupSection").style.display = "none";
}

function showSignup() {
    document.getElementById("loginModal").style.display = "flex";
    document.getElementById("loginSection").style.display = "none";
    document.getElementById("signupSection").style.display = "block";
}

function hideLogin() {
    document.getElementById("loginModal").style.display = "none";
}

document.getElementById("signupForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const name = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;
    const msg = document.getElementById("signupMessage");

    msg.textContent = "Creating account...";

    try {
        const response = await fetch(API_URL + "/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();

        if (response.ok && data.success) {
            msg.textContent = "Signup successful! Please login.";
            document.getElementById("signupForm").reset();
            setTimeout(showLogin, 1200);
        } else {
            msg.textContent = data.message || "Signup failed!";
        }
    } catch (error) {
        console.error("Signup error:", error);
        msg.textContent = "Backend connection failed!";
    }
});

document.getElementById("loginForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const msg = document.getElementById("loginMessage");

    msg.textContent = "Logging in...";

    try {
        const response = await fetch(API_URL + "/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok && data.success) {
            localStorage.setItem("chessxToken", data.token);
            localStorage.setItem("chessxUser", JSON.stringify(data.user));

            msg.textContent = "Login successful!";
            setTimeout(() => {
                window.location.href = "dashboard.html";
            }, 1000);
        } else {
            msg.textContent = data.message || "Login failed!";
        }
    } catch (error) {
        console.error("Login error:", error);
        msg.textContent = "Backend connection failed!";
    }
});

// ===============================
// CHESS GAME
// ===============================

const game = new Chess();

const boardElement = document.getElementById("board");
const statusElement = document.getElementById("status");
const messageElement = document.getElementById("message");
const movesElement = document.getElementById("moves");
const modeElement = document.getElementById("mode");
const difficultyElement = document.getElementById("difficulty");

let selectedSquare = null;
let legalMoves = [];
let flipped = false;
let computerThinking = false;
let lastMove = null;

const pieceSymbols = {
    wk: "♔", wq: "♕", wr: "♖", wb: "♗", wn: "♘", wp: "♙",
    bk: "♚", bq: "♛", br: "♜", bb: "♝", bn: "♞", bp: "♟"
};

function drawBoard() {
    boardElement.innerHTML = "";

    const files = flipped ? "hgfedcba" : "abcdefgh";
    const ranks = flipped ? "12345678" : "87654321";

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const squareName = files[c] + ranks[r];
            const piece = game.get(squareName);

            const square = document.createElement("button");
            square.type = "button";
            square.className = "square " + ((r + c) % 2 === 0 ? "light" : "dark");
            square.setAttribute("aria-label", squareName);

            if (selectedSquare === squareName) {
                square.classList.add("selected");
            }

            if (lastMove && (lastMove.from === squareName || lastMove.to === squareName)) {
                square.classList.add("last");
            }

            if (legalMoves.some(move => move.to === squareName)) {
                const isCapture = legalMoves.some(move => move.to === squareName && move.captured);
                const mark = document.createElement("span");
                mark.className = isCapture ? "capture-ring" : "legal-dot";
                square.appendChild(mark);
            }

            if (piece) {
                const pieceElement = document.createElement("span");
                pieceElement.className = "piece " + (piece.color === "w" ? "white" : "black");
                pieceElement.textContent = pieceSymbols[piece.color + piece.type];
                square.appendChild(pieceElement);
            }

            if (c === 0) {
                const rankLabel = document.createElement("span");
                rankLabel.className = "coord rank";
                rankLabel.textContent = ranks[r];
                square.appendChild(rankLabel);
            }

            if (r === 7) {
                const fileLabel = document.createElement("span");
                fileLabel.className = "coord file";
                fileLabel.textContent = files[c];
                square.appendChild(fileLabel);
            }

            square.addEventListener("click", () => handleSquareClick(squareName));
            boardElement.appendChild(square);
        }
    }

    updateStatus();
    updateMoves();
}

function handleSquareClick(squareName) {
    if (game.game_over() || computerThinking) return;

    if (modeElement.value === "computer" && game.turn() === "b") return;

    const piece = game.get(squareName);

    if (selectedSquare && legalMoves.some(move => move.to === squareName)) {
        makeMove(selectedSquare, squareName);
        return;
    }

    if (piece && piece.color === game.turn()) {
        selectedSquare = squareName;
        legalMoves = game.moves({ square: squareName, verbose: true });
        messageElement.textContent = "Select a highlighted square.";
    } else {
        selectedSquare = null;
        legalMoves = [];
    }

    drawBoard();
}

function makeMove(from, to) {
    let move;

    try {
        move = game.move({ from, to, promotion: "q" });
    } catch (error) {
        move = null;
    }

    selectedSquare = null;
    legalMoves = [];

    if (!move) {
        drawBoard();
        return;
    }

    lastMove = { from: move.from, to: move.to };
    messageElement.textContent = move.san;

    drawBoard();

    if (modeElement.value === "computer" && !game.game_over() && game.turn() === "b") {
        computerThinking = true;
        messageElement.textContent = "Computer is thinking...";
        setTimeout(computerMove, 600);
    }
}

function computerMove() {
    if (game.game_over()) {
        computerThinking = false;
        return;
    }

    const possibleMoves = game.moves({ verbose: true });

    if (!possibleMoves.length) {
        computerThinking = false;
        updateStatus();
        return;
    }

    let chosenMove;

    if (difficultyElement.value === "easy") {
        chosenMove = possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
    } else {
        const captures = possibleMoves.filter(move => move.captured);
        chosenMove = captures.length
            ? captures[Math.floor(Math.random() * captures.length)]
            : possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
    }

    const move = game.move(chosenMove);
    lastMove = { from: move.from, to: move.to };
    computerThinking = false;
    messageElement.textContent = "Computer played " + move.san;
    drawBoard();
}

function updateStatus() {
    let status = game.turn() === "w" ? "White to move" : "Black to move";

    if (game.in_checkmate()) {
        status = "Checkmate! " + (game.turn() === "w" ? "Black" : "White") + " wins.";
    } else if (game.in_draw()) {
        status = "Game drawn";
    } else if (game.in_check()) {
        status += " — Check!";
    }

    statusElement.textContent = status;

    document.getElementById("top-turn").classList.toggle("active", game.turn() === "b");
    document.getElementById("bottom-turn").classList.toggle("active", game.turn() === "w");

    document.getElementById("top-player").textContent =
        modeElement.value === "computer" ? "Computer" : "Black";
    document.getElementById("top-caption").textContent =
        modeElement.value === "computer" ? "Opponent" : "Player 2";

    document.getElementById("bottom-player").textContent =
        modeElement.value === "computer" ? "You" : "White";
    document.getElementById("bottom-caption").textContent =
        modeElement.value === "computer" ? "Player" : "Player 1";
}

function updateMoves() {
    const history = game.history();

    if (!history.length) {
        movesElement.innerHTML = '<p class="empty">Moves will appear here.</p>';
        return;
    }

    movesElement.innerHTML = "";

    for (let i = 0; i < history.length; i += 2) {
        const row = document.createElement("div");
        row.className = "move-row";

        const number = document.createElement("span");
        number.className = "move-no";
        number.textContent = (Math.floor(i / 2) + 1) + ".";

        const white = document.createElement("span");
        white.textContent = history[i] || "";

        const black = document.createElement("span");
        black.textContent = history[i + 1] || "";

        row.append(number, white, black);
        movesElement.appendChild(row);
    }

    movesElement.scrollTop = movesElement.scrollHeight;
}

function newGame() {
    game.reset();
    selectedSquare = null;
    legalMoves = [];
    lastMove = null;
    computerThinking = false;
    messageElement.textContent = "New game started. White to move.";
    drawBoard();
}

document.getElementById("new-game").addEventListener("click", newGame);

document.getElementById("undo").addEventListener("click", () => {
    if (computerThinking) return;

    game.undo();

    if (modeElement.value === "computer" && game.turn() === "b") {
        game.undo();
    }

    selectedSquare = null;
    legalMoves = [];
    lastMove = null;
    messageElement.textContent = "Last move undone.";
    drawBoard();
});

document.getElementById("flip").addEventListener("click", () => {
    flipped = !flipped;
    drawBoard();
});

document.getElementById("hint").addEventListener("click", () => {
    if (game.game_over()) {
        messageElement.textContent = "The game is over.";
        return;
    }

    const allMoves = game.moves({ verbose: true });

    if (modeElement.value === "computer" && game.turn() === "b") {
        messageElement.textContent = "Wait for your turn.";
        return;
    }

    if (allMoves.length) {
        const hintMove = allMoves[Math.floor(Math.random() * allMoves.length)];
        messageElement.textContent = "Hint: " + hintMove.from + " to " + hintMove.to;
    }
});

document.getElementById("copy-pgn").addEventListener("click", async () => {
    try {
        await navigator.clipboard.writeText(game.pgn());
        messageElement.textContent = "PGN copied!";
    } catch (error) {
        messageElement.textContent = "Could not copy PGN.";
    }
});

modeElement.addEventListener("change", newGame);
difficultyElement.addEventListener("change", newGame);

// Start chess game
drawBoard();
