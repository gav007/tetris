document.addEventListener('DOMContentLoaded', () => {
  // DOM
  const canvas = document.getElementById('tetris');
  const context = canvas.getContext('2d');
  const nextCanvas = document.getElementById('next-piece');
  const nextContext = nextCanvas.getContext('2d');
  const scoreElement = document.getElementById('score');
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');
  const pauseBtn = document.getElementById('pause-btn');
  const musicBtn = document.getElementById('music-btn');
  const levelSelect = document.getElementById('level-select');
  const ghostToggle = document.getElementById('ghost-toggle');
  const gameOverModal = document.getElementById('game-over-modal');
  const pauseModal = document.getElementById('pause-modal');
  const finalScoreElement = document.getElementById('final-score');

  // Prevent double-tap/pinch zoom inside the controls (iOS + Android)
const touchZone = document.getElementById('mobile-controls');
['touchstart','touchend','touchmove'].forEach(ev => {
touchZone.addEventListener(ev, e => e.preventDefault(), { passive: false });
});
// iOS-only pinch gestures
['gesturestart','gesturechange','gestureend'].forEach(ev => {
document.addEventListener(ev, e => e.preventDefault(), { passive: false });
});

    
    // --- Tetromino definitions (4 rotations each) ---
const Z = [
  [ [1,1,0],[0,1,1],[0,0,0] ],
  [ [0,0,1],[0,1,1],[0,1,0] ],
  [ [0,0,0],[1,1,0],[0,1,1] ],
  [ [0,1,0],[1,1,0],[1,0,0] ],
];
const S = [
  [ [0,1,1],[1,1,0],[0,0,0] ],
  [ [0,1,0],[0,1,1],[0,0,1] ],
  [ [0,0,0],[0,1,1],[1,1,0] ],
  [ [1,0,0],[1,1,0],[0,1,0] ],
];
const T = [
  [ [0,1,0],[1,1,1],[0,0,0] ],
  [ [0,1,0],[0,1,1],[0,1,0] ],
  [ [0,0,0],[1,1,1],[0,1,0] ],
  [ [0,1,0],[1,1,0],[0,1,0] ],
];
const O = [
  [ [1,1],[1,1] ],
  [ [1,1],[1,1] ],
  [ [1,1],[1,1] ],
  [ [1,1],[1,1] ],
];
const L = [
  [ [1,0,0],[1,1,1],[0,0,0] ],
  [ [0,1,1],[0,1,0],[0,1,0] ],
  [ [0,0,0],[1,1,1],[0,0,1] ],
  [ [0,1,0],[0,1,0],[1,1,0] ],
];
const J = [
  [ [0,0,1],[1,1,1],[0,0,0] ],
  [ [0,1,0],[0,1,0],[0,1,1] ],
  [ [0,0,0],[1,1,1],[1,0,0] ],
  [ [1,1,0],[0,1,0],[0,1,0] ],
];
const I = [
  [ [0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0] ],
  [ [0,0,1,0],[0,0,1,0],[0,0,1,0],[0,0,1,0] ],
  [ [0,0,0,0],[0,0,0,0],[1,1,1,1],[0,0,0,0] ],
  [ [0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0] ],
];

// Colour palette matches the neon theme
const PIECES = [
  [Z, "#e84118"], // red
  [S, "#4cd137"], // green
  [T, "#9c88ff"], // purple
  [O, "#f9ca24"], // yellow
  [L, "#e67e22"], // orange
  [I, "#00a8ff"], // cyan
  [J, "#487eb0"], // blue
];

    

  // Game constants/state
  const ROW = 20, COL = 10, VACANT = "#1a1a2e";
  const GRAVITY = [1000, 800, 600, 400, 300, 200, 150, 100, 80, 50];
  let SQ = 24;
  let board = [], score = 0, level = 1, linesCleared = 0;
  let dropStart = Date.now(), gameOver = false, isPaused = false;
  let isMusicOn = true, isGhostOn = true;
  let p, nextPiece, ghostPiece, animationId;

  // Key repeat
  let keyRepeatInterval = null, keyRepeatTimeout = null;
  const KEY_REPEAT_DELAY = 200, KEY_REPEAT_RATE = 60;

  // Canvas sizing (fallback width so we never get zero)
  function setupCanvas() {
    const cssWidth = canvas.clientWidth || 300;
    SQ = cssWidth / COL;
    canvas.width = cssWidth;
    canvas.height = ROW * SQ;
    drawBoard();
  }

  // Draw helpers
  function drawSquare(ctx, x, y, color, isGhost = false) {
    ctx.fillStyle = color;
    if (isGhost) { ctx.globalAlpha = 0.3; ctx.fillRect(x*SQ, y*SQ, SQ, SQ); ctx.globalAlpha = 1; }
    else { ctx.fillRect(x*SQ, y*SQ, SQ, SQ); }
    ctx.strokeStyle = "#16213e";
    ctx.strokeRect(x*SQ, y*SQ, SQ, SQ);
  }

  function createBoard() {
    board = Array.from({length: ROW}, () => Array(COL).fill(VACANT));
  }

  function drawBoard() {
    for (let r=0; r<ROW; r++) for (let c=0; c<COL; c++) drawSquare(context, c, r, board[r][c]);
  }

  // Piece
  function Piece(tetromino, color) {
    this.tetromino = tetromino; this.color = color;
    this.tetrominoN = 0; this.activeTetromino = tetromino[0];
    this.x = 3; this.y = -2;
  }
  Piece.prototype.fill = function(color, ctx=context, isGhost=false){
    for (let r=0;r<this.activeTetromino.length;r++)
      for (let c=0;c<this.activeTetromino.length;c++)
        if (this.activeTetromino[r][c]) drawSquare(ctx, this.x+c, this.y+r, color, isGhost);
  };
  Piece.prototype.draw = function(){ this.fill(this.color); };
  Piece.prototype.unDraw = function(){ this.fill(VACANT); };

  Piece.prototype.collision = function(x,y,piece){
    for (let r=0;r<piece.length;r++)
      for (let c=0;c<piece.length;c++){
        if (!piece[r][c]) continue;
        let newX = this.x + c + x, newY = this.y + r + y;
        if (newX < 0 || newX >= COL || newY >= ROW) return true;
        if (newY < 0) continue;
        if (board[newY][newX] !== VACANT) return true;
      }
    return false;
  };

  // Ghost
  function updateGhost() {
    if (!p || !isGhostOn) return;
    ghostPiece = Object.assign(Object.create(Object.getPrototypeOf(p)), p);
    ghostPiece.y = p.y;
    while (!ghostPiece.collision(0,1,ghostPiece.activeTetromino)) ghostPiece.y++;
  }
  function drawGhost(){ if (ghostPiece && isGhostOn) ghostPiece.fill(ghostPiece.color, context, true); }

  // Movement
  Piece.prototype.moveDown = function(){
    if (!this.collision(0,1,this.activeTetromino)) { this.unDraw(); this.y++; this.draw(); }
    else {
      this.lock();
      p = nextPiece; nextPiece = randomPiece(); drawNextPiece();
      if (typeof playSound==='function') playSound('drop');
      if (navigator.vibrate) navigator.vibrate(15);
    }
  };
  Piece.prototype.moveRight = function(){ if (!this.collision(1,0,this.activeTetromino)) { this.unDraw(); this.x++; this.draw(); if (typeof playSound==='function') playSound('move'); } };
  Piece.prototype.moveLeft  = function(){ if (!this.collision(-1,0,this.activeTetromino)) { this.unDraw(); this.x--; this.draw(); if (typeof playSound==='function') playSound('move'); } };
  Piece.prototype.rotate = function(){
    const nextPattern = this.tetromino[(this.tetrominoN+1)%this.tetromino.length];
    let kick = 0; if (this.collision(0,0,nextPattern)) kick = this.x > COL/2 ? -1 : 1;
    if (!this.collision(kick,0,nextPattern)) {
      this.unDraw(); this.x += kick; this.tetrominoN = (this.tetrominoN+1)%this.tetromino.length; this.activeTetromino = this.tetromino[this.tetrominoN];
      this.draw(); if (typeof playSound==='function') playSound('rotate');
    }
  };

  Piece.prototype.lock = function(){
    for (let r=0;r<this.activeTetromino.length;r++)
      for (let c=0;c<this.activeTetromino.length;c++){
        if (!this.activeTetromino[r][c]) continue;
        if (this.y + r < 0) { endGame(); return; }
        board[this.y + r][this.x + c] = this.color;
      }
    removeFullRows();
  };

  function hardDrop(){
    while (!p.collision(0,1,p.activeTetromino)) { p.unDraw(); p.y++; p.draw(); }
    p.lock(); p = nextPiece; nextPiece = randomPiece(); drawNextPiece();
    if (typeof playSound==='function') playSound('drop');
    if (navigator.vibrate) navigator.vibrate(15);
  }

  function removeFullRows(){
    let rows = 0;
    for (let r=0;r<ROW;r++){
      if (board[r].every(cell => cell !== VACANT)) {
        rows++; board.splice(r,1); board.unshift(Array(COL).fill(VACANT));
      }
    }
    if (rows>0){
      score += (rows*10)*level; linesCleared += rows;
      if (Math.floor(linesCleared/10) > level-1) { level++; levelSelect.value = level; if (typeof updateBPM==='function') updateBPM(level); }
      if (typeof playSound==='function') playSound('lineClear');
      if (navigator.vibrate) navigator.vibrate(15);
      if (typeof applyLineClearBoost==='function') applyLineClearBoost();
    }
  }

  function randomPiece(){ const r = Math.floor(Math.random()*PIECES.length); return new Piece(PIECES[r][0], PIECES[r][1]); }

  function drawNextPiece(){
    nextContext.fillStyle = "#000";
    nextContext.fillRect(0,0,nextCanvas.width,nextCanvas.height);
    if (!nextPiece) return;
    const shape = nextPiece.tetromino[0];
    let minC=99,maxC=-1,minR=99,maxR=-1;
    for (let r=0;r<shape.length;r++) for (let c=0;c<shape.length;c++)
      if (shape[r][c]) { minC=Math.min(minC,c); maxC=Math.max(maxC,c); minR=Math.min(minR,r); maxR=Math.max(maxR,r); }
    const cellsW = maxC-minC+1, cellsH = maxR-minR+1;
    const cell = Math.floor(Math.min(nextCanvas.width/(cellsW+1), nextCanvas.height/(cellsH+1)));
    const startX = Math.floor((nextCanvas.width - cellsW*cell)/2);
    const startY = Math.floor((nextCanvas.height - cellsH*cell)/2);
    for (let r=0;r<shape.length;r++) for (let c=0;c<shape.length;c++) if (shape[r][c]) {
      nextContext.fillStyle = nextPiece.color;
      nextContext.fillRect(startX+(c-minC)*cell, startY+(r-minR)*cell, cell, cell);
      nextContext.strokeStyle = "#16213e";
      nextContext.strokeRect(startX+(c-minC)*cell, startY+(r-minR)*cell, cell, cell); // fixed stroke Y
    }
  }

  // Loop
  function gameLoop(){
    if (gameOver || isPaused) return;
    drawBoard(); updateGhost(); drawGhost(); p.draw(); scoreElement.innerHTML = score;
    const now = Date.now(), delta = now - dropStart;
    if (delta > GRAVITY[level-1]) { p.moveDown(); dropStart = Date.now(); }
    animationId = requestAnimationFrame(gameLoop);
  }

  // Controls
  function startGame(){
    if (isMusicOn && typeof stopBgm==='function') stopBgm();
    createBoard(); setupCanvas();
    score = 0; linesCleared = 0; level = +levelSelect.value;
    p = randomPiece(); nextPiece = randomPiece(); drawNextPiece();
    gameOver = false; isPaused = false;
    gameOverModal.classList.add('hidden'); pauseModal.classList.add('hidden');
    startBtn.style.display = 'none';
    if (isMusicOn && typeof playBgm==='function') playBgm();
    if (typeof updateBPM==='function') updateBPM(level);
    gameLoop();
  }

  function endGame(){
    gameOver = true; cancelAnimationFrame(animationId);
    finalScoreElement.innerHTML = score;
    gameOverModal.classList.remove('hidden');
    if (isMusicOn && typeof stopBgm==='function') stopBgm();
    if (typeof playSound==='function') playSound('gameOver');
  }

  function togglePause(){
    isPaused = !isPaused; pauseBtn.innerHTML = isPaused ? "Resume" : "Pause";
    pauseModal.classList.toggle('hidden');
    if (!isPaused) gameLoop();
    if (isMusicOn) { isPaused ? (typeof stopBgm==='function' && stopBgm()) : (typeof playBgm==='function' && playBgm()); }
  }

  function toggleMusic(){
    isMusicOn = !isMusicOn; musicBtn.innerHTML = isMusicOn ? "Music: On" : "Music: Off";
    if (isMusicOn && !isPaused && !gameOver) { if (typeof playBgm==='function') playBgm(); }
    else { if (typeof stopBgm==='function') stopBgm(); }
  }

  // Listeners
  window.addEventListener('resize', setupCanvas);
  startBtn.addEventListener('click', startGame);
  restartBtn.addEventListener('click', () => { gameOverModal.classList.add('hidden'); startGame(); });
  pauseBtn.addEventListener('click', togglePause);
  musicBtn.addEventListener('click', toggleMusic);
  levelSelect.addEventListener('change', () => { level = +levelSelect.value; if (typeof updateBPM==='function') updateBPM(level); });
  ghostToggle.addEventListener('change', () => { isGhostOn = ghostToggle.checked; });

  // Keyboard
  document.addEventListener('keydown', e => {
    if (gameOver || isPaused) return;
    clearTimeout(keyRepeatTimeout); clearInterval(keyRepeatInterval);

    const handleMove = () => {
      if (e.keyCode == 37) p.moveLeft();
      else if (e.keyCode == 38) p.rotate();
      else if (e.keyCode == 39) p.moveRight();
      else if (e.keyCode == 40) p.moveDown();
    };

    if (e.keyCode !== 32) handleMove();         // immediate (not for space)
    if (e.keyCode >= 37 && e.keyCode <= 40) {
      keyRepeatTimeout = setTimeout(() => { keyRepeatInterval = setInterval(handleMove, KEY_REPEAT_RATE); }, KEY_REPEAT_DELAY);
    } else if (e.keyCode == 32) { hardDrop(); } // space
  });
  document.addEventListener('keyup', () => { clearTimeout(keyRepeatTimeout); clearInterval(keyRepeatInterval); });

  // Mobile buttons
  document.getElementById('left-btn').addEventListener('click', () => { if(!gameOver && !isPaused) p.moveLeft(); });
  document.getElementById('rotate-btn').addEventListener('click', () => { if(!gameOver && !isPaused) p.rotate(); });
  document.getElementById('right-btn').addEventListener('click', () => { if(!gameOver && !isPaused) p.moveRight(); });
  document.getElementById('down-btn').addEventListener('click', () => { if(!gameOver && !isPaused) p.moveDown(); });

  // Init
  createBoard(); setupCanvas();
});
