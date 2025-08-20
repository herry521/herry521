document.addEventListener('DOMContentLoaded', () => {
    const gameBoard = document.getElementById('game-board');
    const scoreDisplay = document.getElementById('score');
    const bestScoreDisplay = document.getElementById('best-score');
    const newGameButton = document.getElementById('new-game-button');
    const gameMessage = document.querySelector('.game-message');
    const messageText = gameMessage.querySelector('p');
    const retryButton = gameMessage.querySelector('.retry-button');

    const gridSize = 4;
    let board = [];
    let score = 0;
    let bestScore = localStorage.getItem('bestScore1024') || 0;
    let isGameOver = false;
    let mergedCoords = [];

    function initializeGame() {
        board = Array.from({ length: gridSize }, () => Array(gridSize).fill(0));
        score = 0;
        isGameOver = false;
        bestScoreDisplay.textContent = bestScore;
        updateScore(0, true);
        gameMessage.style.display = 'none';

        gameBoard.innerHTML = '';
        for (let i = 0; i < gridSize * gridSize; i++) {
            const cell = document.createElement('div');
            cell.classList.add('grid-cell');
            gameBoard.appendChild(cell);
        }

        addRandomTile();
        addRandomTile();
        renderBoard();
    }

    function renderBoard(newTileCoords = null) {
        const existingTiles = document.querySelectorAll('.tile');
        existingTiles.forEach(tile => tile.remove());

        for (let r = 0; r < gridSize; r++) {
            for (let c = 0; c < gridSize; c++) {
                if (board[r][c] !== 0) {
                    const isNew = newTileCoords && newTileCoords.r === r && newTileCoords.c === c;
                    const isMerged = mergedCoords.some(coord => coord.r === r && coord.c === c);
                    createTile(r, c, board[r][c], isNew, isMerged);
                }
            }
        }
        mergedCoords = []; // Reset after rendering
    }

    function createTile(row, col, value, isNew = false, isMerged = false) {
        const tile = document.createElement('div');
        tile.classList.add('tile', `tile-${value}`);
        if (isNew) {
            tile.classList.add('new');
        }
        if (isMerged) {
            tile.classList.add('merged');
        }
        const top = row * (100 + 15) + 15;
        const left = col * (100 + 15) + 15;
        tile.style.top = `${top}px`;
        tile.style.left = `${left}px`;

        tile.textContent = value;
        document.querySelector('.game-container').appendChild(tile);
    }

    function addRandomTile() {
        let emptyCells = [];
        for (let r = 0; r < gridSize; r++) {
            for (let c = 0; c < gridSize; c++) {
                if (board[r][c] === 0) {
                    emptyCells.push({ r, c });
                }
            }
        }
        if (emptyCells.length > 0) {
            const { r, c } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
            board[r][c] = Math.random() < 0.9 ? 2 : 4;
            return { r, c };
        }
        return null;
    }

    function handleKeyPress(e) {
        if (isGameOver) return;
        let moved = false;
        switch (e.key) {
            case 'ArrowUp': moved = moveUp(); break;
            case 'ArrowDown': moved = moveDown(); break;
            case 'ArrowLeft': moved = moveLeft(); break;
            case 'ArrowRight': moved = moveRight(); break;
            default: return;
        }
        if (moved) {
            const newTileCoords = addRandomTile();
            renderBoard(newTileCoords);
            if (checkGameOver()) {
                endGame();
            }
        }
    }

    function moveLeft() {
        let moved = false;
        for (let r = 0; r < gridSize; r++) {
            const originalRow = [...board[r]];
            const { row: newRow, merges } = merge(slide(board[r]));
            board[r] = newRow;
            if (originalRow.join(',') !== board[r].join(',')) {
                moved = true;
                merges.forEach(index => mergedCoords.push({r: r, c: index}));
            }
        }
        return moved;
    }

    function moveRight() {
        let moved = false;
        for (let r = 0; r < gridSize; r++) {
            const originalRow = [...board[r]];
            const reversed = [...board[r]].reverse();
            const { row: newReversedRow, merges } = merge(slide(reversed));
            board[r] = newReversedRow.reverse();
            if (originalRow.join(',') !== board[r].join(',')) {
                moved = true;
                merges.forEach(index => mergedCoords.push({r: r, c: 3 - index}));
            }
        }
        return moved;
    }

    function moveUp() {
        let moved = false;
        for (let c = 0; c < gridSize; c++) {
            const originalCol = [board[0][c], board[1][c], board[2][c], board[3][c]];
            const { row: newCol, merges } = merge(slide(originalCol));
            if (originalCol.join(',') !== newCol.join(',')) {
                moved = true;
                merges.forEach(index => mergedCoords.push({r: index, c: c}));
                for (let r = 0; r < gridSize; r++) {
                    board[r][c] = newCol[r];
                }
            }
        }
        return moved;
    }

    function moveDown() {
        let moved = false;
        for (let c = 0; c < gridSize; c++) {
            const originalCol = [board[0][c], board[1][c], board[2][c], board[3][c]];
            const reversed = [...originalCol].reverse();
            const { row: newReversedCol, merges } = merge(slide(reversed));
            const finalCol = newReversedCol.reverse();
            if (originalCol.join(',') !== finalCol.join(',')) {
                moved = true;
                merges.forEach(index => mergedCoords.push({r: 3 - index, c: c}));
                for (let r = 0; r < gridSize; r++) {
                    board[r][c] = finalCol[r];
                }
            }
        }
        return moved;
    }

    function slide(arr) {
        const newArr = arr.filter(val => val);
        return newArr.concat(Array(gridSize - newArr.length).fill(0));
    }

    function merge(arr) {
        let merges = [];
        for (let i = 0; i < gridSize - 1; i++) {
            if (arr[i] !== 0 && arr[i] === arr[i + 1]) {
                arr[i] *= 2;
                updateScore(arr[i]);
                arr[i + 1] = 0;
                merges.push(i);
            }
        }
        return { row: slide(arr), merges: merges };
    }

    function updateScore(points, reset = false) {
        score = reset ? 0 : score + points;
        scoreDisplay.textContent = score;
        if (score > bestScore) {
            bestScore = score;
            bestScoreDisplay.textContent = bestScore;
            localStorage.setItem('bestScore1024', bestScore);
        }
    }

    function checkGameOver() {
        for (let r = 0; r < gridSize; r++) {
            for (let c = 0; c < gridSize; c++) {
                if (board[r][c] === 0) return false;
                if (r < gridSize - 1 && board[r][c] === board[r + 1][c]) return false;
                if (c < gridSize - 1 && board[r][c] === board[r][c + 1]) return false;
            }
        }
        return true;
    }

    function endGame() {
        isGameOver = true;
        messageText.textContent = '游戏结束!';
        gameMessage.style.display = 'flex';
    }

    document.addEventListener('keydown', handleKeyPress);
    newGameButton.addEventListener('click', initializeGame);
    retryButton.addEventListener('click', initializeGame);

    initializeGame();
});
