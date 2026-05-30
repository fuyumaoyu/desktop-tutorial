const canvas = document.querySelector("#gameBoard");
const ctx = canvas.getContext("2d");
const scoreEl = document.querySelector("#score");
const bestScoreEl = document.querySelector("#bestScore");
const overlay = document.querySelector("#overlay");
const startButton = document.querySelector("#startButton");
const pauseButton = document.querySelector("#pauseButton");
const restartButton = document.querySelector("#restartButton");
const touchButtons = document.querySelectorAll("[data-direction]");

const cellCount = 24;
const cellSize = canvas.width / cellCount;
const tickMs = 120;
const storageKey = "snake-best-score";

let snake;
let food;
let direction;
let nextDirection;
let score;
let bestScore;
let timerId;
let running;
let paused;
let gameOver;

const directions = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

function resetGame() {
  snake = [
    { x: 11, y: 12 },
    { x: 10, y: 12 },
    { x: 9, y: 12 },
  ];
  direction = directions.right;
  nextDirection = directions.right;
  score = 0;
  running = false;
  paused = false;
  gameOver = false;
  food = createFood();
  scoreEl.textContent = score;
  pauseButton.textContent = "Pause";
  draw();
}

function loadBestScore() {
  bestScore = Number(localStorage.getItem(storageKey)) || 0;
  bestScoreEl.textContent = bestScore;
}

function startGame() {
  if (running && !gameOver) {
    return;
  }

  if (gameOver) {
    resetGame();
  }

  running = true;
  paused = false;
  overlay.classList.add("hidden");
  pauseButton.textContent = "Pause";
  clearInterval(timerId);
  timerId = setInterval(tick, tickMs);
}

function pauseGame() {
  if (!running || gameOver) {
    return;
  }

  paused = !paused;
  pauseButton.textContent = paused ? "Resume" : "Pause";
  overlay.classList.toggle("hidden", !paused);
  overlay.querySelector("h2").textContent = "Paused";
  overlay.querySelector("p").textContent = "Press Space or Resume to keep playing.";
  startButton.textContent = "Resume";
}

function restartGame() {
  clearInterval(timerId);
  resetGame();
  overlay.classList.remove("hidden");
  overlay.querySelector("h2").textContent = "Ready?";
  overlay.querySelector("p").textContent = "Use arrow keys or WASD to move. Press Space to pause.";
  startButton.textContent = "Start Game";
}

function tick() {
  if (paused || gameOver) {
    return;
  }

  direction = nextDirection;
  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y,
  };

  if (hasCollision(head)) {
    endGame();
    return;
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score += 10;
    scoreEl.textContent = score;
    food = createFood();
  } else {
    snake.pop();
  }

  draw();
}

function hasCollision(head) {
  const hitWall = head.x < 0 || head.x >= cellCount || head.y < 0 || head.y >= cellCount;
  const hitSelf = snake.some((segment) => segment.x === head.x && segment.y === head.y);
  return hitWall || hitSelf;
}

function createFood() {
  let candidate;

  do {
    candidate = {
      x: Math.floor(Math.random() * cellCount),
      y: Math.floor(Math.random() * cellCount),
    };
  } while (snake.some((segment) => segment.x === candidate.x && segment.y === candidate.y));

  return candidate;
}

function endGame() {
  clearInterval(timerId);
  running = false;
  gameOver = true;

  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(storageKey, String(bestScore));
    bestScoreEl.textContent = bestScore;
  }

  overlay.classList.remove("hidden");
  overlay.querySelector("h2").textContent = "Game Over";
  overlay.querySelector("p").textContent = `Final score: ${score}. Try again?`;
  startButton.textContent = "Play Again";
}

function setDirection(name) {
  const requested = directions[name];
  const reversing = requested.x + direction.x === 0 && requested.y + direction.y === 0;

  if (!requested || reversing) {
    return;
  }

  nextDirection = requested;
}

function draw() {
  ctx.fillStyle = "#181d22";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();
  drawFood();
  drawSnake();
}

function drawGrid() {
  ctx.strokeStyle = "#263039";
  ctx.lineWidth = 1;

  for (let i = 1; i < cellCount; i += 1) {
    const position = i * cellSize;
    ctx.beginPath();
    ctx.moveTo(position, 0);
    ctx.lineTo(position, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, position);
    ctx.lineTo(canvas.width, position);
    ctx.stroke();
  }
}

function drawSnake() {
  snake.forEach((segment, index) => {
    ctx.fillStyle = index === 0 ? "#80edb8" : "#48d597";
    drawCell(segment.x, segment.y, 6);
  });
}

function drawFood() {
  ctx.fillStyle = "#ff6b6b";
  ctx.beginPath();
  ctx.arc(
    food.x * cellSize + cellSize / 2,
    food.y * cellSize + cellSize / 2,
    cellSize * 0.36,
    0,
    Math.PI * 2
  );
  ctx.fill();
}

function drawCell(x, y, radius) {
  const inset = 2;
  const size = cellSize - inset * 2;
  const left = x * cellSize + inset;
  const top = y * cellSize + inset;

  ctx.beginPath();
  ctx.roundRect(left, top, size, size, radius);
  ctx.fill();
}

function handleKeydown(event) {
  const keyMap = {
    ArrowUp: "up",
    w: "up",
    W: "up",
    ArrowDown: "down",
    s: "down",
    S: "down",
    ArrowLeft: "left",
    a: "left",
    A: "left",
    ArrowRight: "right",
    d: "right",
    D: "right",
  };

  if (event.code === "Space") {
    event.preventDefault();
    pauseGame();
    return;
  }

  if (keyMap[event.key]) {
    event.preventDefault();
    setDirection(keyMap[event.key]);
    if (!running) {
      startGame();
    }
  }
}

startButton.addEventListener("click", startGame);
pauseButton.addEventListener("click", pauseGame);
restartButton.addEventListener("click", restartGame);
document.addEventListener("keydown", handleKeydown);
touchButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setDirection(button.dataset.direction);
    if (!running) {
      startGame();
    }
  });
});

loadBestScore();
resetGame();
