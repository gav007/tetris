document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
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

    // Game Constants
    const ROW = 20;
    const COL = 10;
    const VACANT = "#1a1a2e";
    const GRAVITY = [1000, 800, 600, 400, 300, 200, 150, 100, 80, 50];
    let SQ = 24;

    // Game State
    let board = [];
    let score = 0;
    let level = 1;
    let linesCleared = 0;
    let dropStart = Date.now();
    let gameOver = false;
    let isPaused = false;
    let isMusicOn = true;
    let isGhostOn = true;
    let p, nextPiece, ghostPiece;
    let animationId;

    // Key repeat variables
    let keyRepeatInterval = null;
    let keyRepeatTimeout = null;
    const KEY_REPEAT_DELAY = 200; // ms
    const KEY_REPEAT_RATE = 60; // ms

    // Canvas Setup
    function setupCanvas() {
        const cssWidth = canvas.clientWidth;
        SQ = cssWidth / COL;
        canvas.width = cssWidth;
        canvas.height = ROW * SQ;
        drawBoard();
    }

    // Drawing Functions
    function drawSquare(ctx, x, y, color, isGhost = false) {
        ctx.fillStyle = color;
        if (isGhost) {
            ctx.globalAlpha = 0.3;
            ctx.fillRect(x * SQ, y * SQ, SQ, SQ);
            ctx.globalAlpha = 1.0;
        } else {
            ctx.fillRect(x * SQ, y * SQ, SQ, SQ);
        }
        ctx.strokeStyle = "#16213e";
        ctx.strokeRect(x * SQ, y * SQ, SQ, SQ);
    }

    function createBoard() {
        for (let r = 0; r < ROW; r++) {
            board[r] = [];
            for (let c = 0; c < COL; c++) {
                board[r][c] = VACANT;
            }
        }
    }

    function drawBoard() {
        for (let r = 0; r < ROW; r++) {
            for (let c = 0; c < COL; c++) {
                drawSquare(context, c, r, board[r][c]);
            }
        }
    }

    // Piece Object
    function Piece(tetromino, color) {
        this.tetromino = tetromino;
        this.color = color;
        this.tetrominoN = 0;
        this.activeTetromino = this.tetromino[this.tetrominoN];
        this.x = 3;
        this.y = -2;
    }

    Piece.prototype.fill = function(color, ctx = context, isGhost = false) {
        for (let r = 0; r < this.activeTetromino.length; r++) {
            for (let c = 0; c < this.activeTetromino.length; c++) {
                if (this.activeTetromino[r][c]) {
                    drawSquare(ctx, this.x + c, this.y + r, color, isGhost);
                }
            }
        }
    };

    Piece.prototype.draw = function() { this.fill(this.color); };
    Piece.prototype.unDraw = function() { this.fill(VACANT); };

    Piece.prototype.collision = function(x, y, piece) {
        for (let r = 0; r < piece.length; r++) {
            for (let c = 0; c < piece.length; c++) {
                if (!piece[r][c]) continue;
                let newX = this.x + c + x;
                let newY = this.y + r + y;
                if (newX < 0 || newX >= COL || newY >= ROW) return true;
                if (newY < 0) continue;
                if (board[newY][newX] != VACANT) return true;
            }
        }
        return false;
    };

    // Ghost Piece
    function updateGhost() {
        if (!p || !isGhostOn) return;
        ghostPiece = Object.assign(Object.create(Object.getPrototypeOf(p)), p);
        ghostPiece.y = p.y;
        while (!ghostPiece.collision(0, 1, ghostPiece.activeTetromino)) {
            ghostPiece.y++;
        }
    }

    function drawGhost() {
        if(ghostPiece && isGhostOn) ghostPiece.fill(ghostPiece.color, context, true);
    }

    // Game Logic
    Piece.prototype.moveDown = function() {
        if (!this.collision(0, 1, this.activeTetromino)) {
            this.unDraw();
            this.y++;
            this.draw();
        } else {
            this.lock();
            p = nextPiece;
            nextPiece = randomPiece();
            drawNextPiece();
            playSound('drop');
            if (navigator.vibrate) navigator.vibrate(15); // Haptic feedback
        }
    };

    Piece.prototype.moveRight = function() { if (!this.collision(1, 0, this.activeTetromino)) { this.unDraw(); this.x++; this.draw(); playSound('move'); } };
    Piece.prototype.moveLeft = function() { if (!this.collision(-1, 0, this.activeTetromino)) { this.unDraw(); this.x--; this.draw(); playSound('move'); } };

    Piece.prototype.rotate = function() {
        let nextPattern = this.tetromino[(this.tetrominoN + 1) % this.tetromino.length];
        let kick = 0;
        if (this.collision(0, 0, nextPattern)) kick = this.x > COL / 2 ? -1 : 1;
        if (!this.collision(kick, 0, nextPattern)) {
            this.unDraw(); this.x += kick; this.tetrominoN = (this.tetrominoN + 1) % this.tetromino.length; this.activeTetromino = this.tetromino[this.tetrominoN]; this.draw(); playSound('rotate');
        }
    };

    Piece.prototype.lock = function() {
        for (let r = 0; r < this.activeTetromino.length; r++) {
            for (let c = 0; c < this.activeTetromino.length; c++) {
                if (!this.activeTetromino[r][c]) continue;
                if (this.y + r < 0) { endGame(); return; }
                board[this.y + r][this.x + c] = this.color;
            }
        }
        removeFullRows();
    };

    function hardDrop() {
        while (!p.collision(0, 1, p.activeTetromino)) {
            p.unDraw();
            p.y++;
            p.draw();
        }
        p.lock();
        p = nextPiece;
        nextPiece = randomPiece();
        drawNextPiece();
        playSound('drop');
        if (navigator.vibrate) navigator.vibrate(15); // Haptic feedback
    }

    function removeFullRows() {
        let rowsCleared = 0;
        for (let r = 0; r < ROW; r++) {
            if (board[r].every(cell => cell !== VACANT)) {
                rowsCleared++;
                board.splice(r, 1);
                board.unshift(Array(COL).fill(VACANT));
            }
        }
        if (rowsCleared > 0) {
            score += (rowsCleared * 10) * level;
            linesCleared += rowsCleared;
            if (Math.floor(linesCleared / 10) > level - 1) {
                level++;
                levelSelect.value = level;
                updateBPM(level); // Update BPM on level up
            }
            playSound('lineClear');
            if (navigator.vibrate) navigator.vibrate(15); // Haptic feedback
            // Apply line clear boost (call from sounds.js)
            if (typeof applyLineClearBoost === 'function') {
                applyLineClearBoost();
            }
        }
    }

    function randomPiece() { let r = Math.floor(Math.random() * PIECES.length); return new Piece(PIECES[r][0], PIECES[r][1]); }

    function drawNextPiece() {
      nextContext.fillStyle = "#000";
      nextContext.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
      if(!nextPiece) return;
      const shape = nextPiece.tetromino[0];
      let minC=99,maxC=-1,minR=99,maxR=-1;
      for (let r=0;r<shape.length;r++)
        for (let c=0;c<shape.length;c++)
          if (shape[r][c]) { minC=Math.min(minC,c); maxC=Math.max(maxC,c); minR=Math.min(minR,r); maxR=Math.max(maxR,r); }
      const cellsW = maxC-minC+1, cellsH = maxR-minR+1;
      const cell = Math.floor(Math.min(nextCanvas.width/(cellsW+1), nextCanvas.height/(cellsH+1)));
      const startX = Math.floor((nextCanvas.width - cellsW*cell)/2);
      const startY = Math.floor((nextCanvas.height - cellsH*cell)/2);
      for (let r=0;r<shape.length;r++)
        for (let c=0;c<shape.length;c++)
          if (shape[r][c]) {
            nextContext.fillStyle = nextPiece.color;
            nextContext.fillRect(startX + (c-minC)*cell, startY + (r-minR)*cell, cell, cell);
            nextContext.strokeStyle = "#16213e";
            nextContext.strokeRect(startX + (c-minC)*cell, startY + (r-r)*cell, cell, cell);
          }
    }

    // Game Loop
    function gameLoop() {
        if (gameOver || isPaused) return;
        
        drawBoard();
        updateGhost();
        drawGhost();
        p.draw();
        scoreElement.innerHTML = score;

        let now = Date.now();
        let delta = now - dropStart;
        if (delta > GRAVITY[level - 1]) {
            p.moveDown();
            dropStart = Date.now();
        }
        animationId = requestAnimationFrame(gameLoop);
    }

    // Game Controls
    function startGame() {
        if (isMusicOn) stopBgm();
        createBoard();
        setupCanvas();
        score = 0; linesCleared = 0; level = levelSelect.value;
        p = randomPiece(); nextPiece = randomPiece();
        drawNextPiece();
        gameOver = false; isPaused = false;
        gameOverModal.classList.add('hidden');
        pauseModal.classList.add('hidden');
        startBtn.style.display = 'none';
        if (isMusicOn) playBgm();
        updateBPM(level); // Initial BPM update
        gameLoop();
    }

    function endGame() {
        gameOver = true;
        cancelAnimationFrame(animationId);
        finalScoreElement.innerHTML = score;
        gameOverModal.classList.remove('hidden');
        if (isMusicOn) stopBgm();
        playSound('gameOver');
    }

    function togglePause() {
        isPaused = !isPaused;
        pauseBtn.innerHTML = isPaused ? "Resume" : "Pause";
        pauseModal.classList.toggle('hidden');
        if (!isPaused) gameLoop();
        if (isMusicOn) { isPaused ? stopBgm() : playBgm(); }
    }

    function toggleMusic() {
        isMusicOn = !isMusicOn;
        musicBtn.innerHTML = isMusicOn ? "Music: On" : "Music: Off";
        if (isMusicOn && !isPaused && !gameOver) playBgm();
        else stopBgm();
    }

    // Event Listeners
    window.addEventListener('resize', setupCanvas);
    startBtn.addEventListener('click', startGame);
    restartBtn.addEventListener('click', () => { gameOverModal.classList.add('hidden'); startGame(); });
    pauseBtn.addEventListener('click', togglePause);
    musicBtn.addEventListener('click', toggleMusic);
    levelSelect.addEventListener('change', () => { 
        level = levelSelect.value; 
        updateBPM(level); // Update BPM when level is manually changed
    });
    ghostToggle.addEventListener('change', () => { isGhostOn = ghostToggle.checked; });

    // Keyboard Controls
    document.addEventListener('keydown', e => {
        if (gameOver || isPaused) return;

        // Clear any existing repeat timers
        clearTimeout(keyRepeatTimeout);
        clearInterval(keyRepeatInterval);

        const handleMove = () => {
            if (e.keyCode == 37) p.moveLeft();
            else if (e.keyCode == 38) p.rotate();
            else if (e.keyCode == 39) p.moveRight();
            else if (e.keyCode == 40) p.moveDown();
        };

        // Initial action on keydown
        if (e.keyCode !== 32) { // Exclude spacebar from repeat
            handleMove();
        }

        // Set up repeat for held keys
        if (e.keyCode >= 37 && e.keyCode <= 40) { // Arrow keys
            keyRepeatTimeout = setTimeout(() => {
                keyRepeatInterval = setInterval(handleMove, KEY_REPEAT_RATE);
            }, KEY_REPEAT_DELAY);
        } else if (e.keyCode == 32) { // Spacebar for hard drop
            hardDrop();
        }
    });

    document.addEventListener('keyup', e => {
        clearTimeout(keyRepeatTimeout);
        clearInterval(keyRepeatInterval);
    });

    // Mobile Controls
    document.getElementById('left-btn').addEventListener('click', () => { if(!gameOver && !isPaused) p.moveLeft(); });
    document.getElementById('rotate-btn').addEventListener('click', () => { if(!gameOver && !isPaused) p.rotate(); });
    document.getElementById('right-btn').addEventListener('click', () => { if(!gameOver && !isPaused) p.moveRight(); });
    document.getElementById('down-btn').addEventListener('click', () => { if(!gameOver && !isPaused) p.moveDown(); });

    // Initial Setup
    createBoard();
    setupCanvas();
});
