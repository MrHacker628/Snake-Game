// Grab the canvas element from index.html
const canvas = document.getElementById('gameCanvas');

// Get the drawing tool (like a paintbrush for the canvas)
const ctx = canvas.getContext('2d');

// =============================================
// STEP 2 — Drawing the Snake on the Grid
// =============================================
// ---- GRID SETUP ----
// We divide the canvas into a grid of cells
// Canvas is 480px wide, 480px tall
// Each cell is 20px, so we get 24 columns and 24 rows (480 / 20 = 24)
const CELL_SIZE = 20;   // each grid square = 20px
const COLS = 24;     // number of columns
const ROWS = 24;    // number of rows

// ---- THE SNAKE ----
// Snake is an ARRAY of positions {x, y}
// x = which column, y = which row
// First item = HEAD, last item = TAIL
let snake = [
    { x: 12, y: 12 },        // HEAD
    { x: 11, y: 12 },   // BODY
    { x: 10, y: 12 }    // TAIL
];

// ---- DIRECTION ----
// This tells the snake which way to move each step
// x: 1  = moving RIGHT (x increases)
// x: -1 = moving LEFT  (x decreases)
// y: 1  = moving DOWN  (y increases)
// y: -1 = moving UP    (y decreases)
// NOTE: in canvas, y=0 is TOP of screen, so y+1 goes DOWN
let direction = { x: 1, y: 0 }; // start moving right


// ---- WHY nextDirection? ----
// Imagine you press DOWN and RIGHT super fast in the same frame
// If we change direction immediately, snake could reverse into itself
// So we store the NEXT direction separately
// and only apply it at the START of each game step (safer!)
let nextDirection = { x: 1, y: 0 };

// This variable tracks if game is running or not
// When false, gameStep will do nothing (game is over)
let isGameOver = false;

let score = 0;   // track the score

// Speed starts at 150ms, gets faster as you eat more food
// Lower number = faster snake
let speed = 150;


// =============================================
// STEP 7 — Speed Increase + Sound Effects
// =============================================

// New Audio() just points to the file — dead simple!
const eatSound   = new Audio('sounds/eat.wav');
const crashSound = new Audio('sounds/crash.wav');

function playEatSound() {
  eatSound.currentTime = 0;  // restart from beginning each time
  eatSound.play();
}

function playCollisionSound() {
  crashSound.currentTime = 0;
  crashSound.play();
}

// =============================================
// STEP 6 — Adding Food + Score + Snake Grows
// =============================================
// ---- PLACE FOOD ----
// Pick a random x and y on the grid
// BUT make sure it doesn't spawn ON the snake
function placeFood() {
    let position;

    // do-while loop = keep trying random positions
    // UNTIL we find one that's NOT on the snake
    do {
        position = {
            //COLS = 24 -> Math.random() gives:
            // 0 → 0.999 ex:- 0.43 * 24 = 10.32  → Math.floor() = 10
            x: Math.floor(Math.random() * COLS), // random column (0 to 23)
            y: Math.floor(Math.random() * ROWS)  // random row (0 to 23)
        };
        // .some() checks if this position matches ANY snake segment
        // if it does → loop again and pick a new position
    } while (snake.some(seg => seg.x === position.x && seg.y === position.y));

    return position;
}

// Create the first food when game starts
let food = placeFood();

// ---- DRAW FOOD ----
function drawFood() {
    // Draw a red circle for food 
    const centerX = food.x * CELL_SIZE + CELL_SIZE / 2; // center of the cell
    const centerY = food.y * CELL_SIZE + CELL_SIZE / 2;
    const radius = CELL_SIZE / 2 - 3;                   // slightly smaller than cell

    ctx.fillStyle = '#ff4444';   // red color
    ctx.beginPath();             // start drawing a shape
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);  // draw circle
    ctx.fill();                  // fill it with color

}

// ---- DRAW SCORE ----
function drawScore() {
    ctx.fillStyle = '#ffffff';       // white text
    ctx.font = '18px Arial';
    ctx.textAlign = 'left';          // align left
    ctx.fillText('Score: ' + score, 10, 20);  // top left corner
}



// =============================================
// STEP 4 — Arrow Key Controls
// =============================================


// ---- KEYBOARD INPUT ----
// 'keydown' fires every time user presses a key
document.addEventListener('keydown', function (event) {
    // event.key tells us WHICH key was pressed
    if (event.key === 'ArrowUp') {
        // Only allow UP if we're not currently moving DOWN
        // Why? Because if snake moves down and you press up
        // the new head would go into the body = instant death 
        if (direction.y !== 1) {
            nextDirection = { x: 0, y: -1 }; // set next direction to UP
        }
    }

    if (event.key === 'ArrowDown') {
        // Only allow DOWN if not currently moving UP
        if (direction.y !== -1) {
            nextDirection = { x: 0, y: 1 }; // set next direction to DOWN
        }
    }

    if (event.key === 'ArrowLeft') {
        // Only allow LEFT if not currently moving RIGHT
        if (direction.x !== 1) {
            nextDirection = { x: -1, y: 0 }; // set next direction to LEFT
        }
    }

    if (event.key === 'ArrowRight') {
        // Only allow RIGHT if not currently moving LEFT
        if (direction.x !== -1) {
            nextDirection = { x: 1, y: 0 }; // set next direction to RIGHT
        }
    }
});




// =============================================
// STEP 5 — Wall Collision + Game Over
// =============================================
// ---- CHECK WALL COLLISION ----
function hitWall(head) {
    // head.x < 0     = went past LEFT wall
    // head.x >= COLS = went past RIGHT wall  (COLS = 24, so x can only be 0-23)
    // head.y < 0     = went past TOP wall
    // head.y >= ROWS = went past BOTTOM wall
    return head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS;
}

// ---- CHECK SELF COLLISION ----
function hitSelf(head) {
    // .some() loops through every segment and checks if ANY of them
    // have the same x and y as the new head
    // If yes → snake ran into itself → game over
    return snake.some(function (segment) {
        return segment.x === head.x && segment.y === head.y;
    });
}

// ---- GAME OVER ----
function endGame() {
    isGameOver = true; // stop the game loop from doing anything

    clearInterval(gameLoop); // stop the game loop from running 
    playCollisionSound();

    // Draw a GAME OVER message on the canvas
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';           // semi-transparent black background
    ctx.fillRect(0, 0, canvas.width, canvas.height);   // cover the whole screen

    ctx.fillStyle = '#ff4444';                         // red text
    ctx.font = 'bold 40px Arial';
    ctx.textAlign = 'center';                          // center horizontally
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2);  // draw text

    ctx.fillStyle = '#ffffff';                         // white smaller text
    ctx.font = '20px Arial';
    ctx.fillText('Press F5 to restart', canvas.width / 2, canvas.height / 2 + 40);
}


// =============================================
// STEP 3 — Making the Snake Move
// =============================================
// ---- MOVE THE SNAKE ----
function moveSnake() {

    // NOW we apply the next direction (safe to do at start of each step)
    direction = nextDirection;

    // Step 1: Calculate where the NEW HEAD will be
    // Take current head position and add the direction to it
    const currentHead = snake[0]; // current head is first item in array
    const newHead = {
        x: currentHead.x + direction.x, // e.g. 12 + 1 = 13 (moved right)
        y: currentHead.y + direction.y // e.g. 12 + 0 = 12 (same row) //e.g. 12 + 0 = 12 (no vertical change)
    };

    // ⚠️ Check collisions BEFORE adding new head to snake
    // Why before? Because we check if newHead overlaps with body
    // If we added it first, it would always find itself!
    if (hitWall(newHead) || hitSelf(newHead)) {
        endGame();
        return;   // stop the function here, don't move
    }


    // Step 2: Add the new head to the FRONT of the snake array
    snake.unshift(newHead);
    // unshift() = add to beginning of array
    // snake is now: [newHead, oldHead, body, tail]

    // ---- DID WE EAT FOOD? ----
    if (newHead.x === food.x && newHead.y === food.y) {
        // YES! Head is on the food position
        score = score + 10;    // add 10 to score
        playEatSound(); 
        food = placeFood();   // place new food somewhere else

        speed = Math.max(50, speed - 10);  // reduce by 10ms, minimum 50ms
        clearInterval(gameLoop);           // stop old loop
        gameLoop = setInterval(gameStep, speed);  // start new faster loop


        // DON'T call snake.pop() here!
        // Skipping pop() means the tail stays → snake grows by 1! 🐍
    } else {
        // NO food eaten → remove tail as normal (snake stays same size)

        // Step 3: Remove the TAIL (last item in array)
        snake.pop();
        // pop() = remove last item from array
        // snake is now: [newHead, oldHead, body]
        // looks like it moved forward!
    }

}



// ---- DRAW ONE CELL (one box of the snake) ----
// We'll call this function for every part of the snake
function drawCell(x, y, color) {
    ctx.fillStyle = color; // Set the fill color

    ctx.fillRect(
        x * CELL_SIZE + 1, // x position in pixels // +1 so there's a tiny gap between cells
        y * CELL_SIZE + 1,   // same for vertical
        CELL_SIZE - 2,      // width of the cell (minus 2 for the gap)  // -2 to match the +1 on both sides
        CELL_SIZE - 2       // height of the cell (same as width)


    );
}

// ---- DRAW THE WHOLE SNAKE ----
function drawSnake() {
    snake.forEach(function (segment, index) {

        // index 0 = head → make it brighter green
        // rest = body → slightly darker green
        if (index === 0) {
            drawCell(segment.x, segment.y, '#ff0000');  // bright = head
        } else {
            drawCell(segment.x, segment.y, '#aa0000');  // darker = body
        }

    });
}

// ---- CLEAR THE SCREEN ----
// This wipes the whole canvas before redrawing
// (we'll use this every frame later)
function clearScreen() {
    ctx.fillStyle = '#111';                          // dark background color
    ctx.fillRect(0, 0, canvas.width, canvas.height); // fill whole canvas
}


// ---- GAME LOOP ----
// This runs every 150ms (about 6-7 times per second)
// Each time it:  1) moves snake  2) clears screen  3) redraws snake
function gameStep() {

    clearScreen();   // 1. clear
    drawFood();      // 2. draw food
    drawSnake();     // 3. draw snake
    drawScore();     // 4. draw score
    moveSnake();     // 5. move (collision check inside)
}


// setInterval = "run this function every X milliseconds forever"
// 150ms = pretty normal snake speed
let gameLoop = setInterval(gameStep, speed);


// // TEST — draw a green box just to confirm everything is connected
// ctx.fillStyle = '#00ff88'; // Set the color to neon green
// // box at position (100, 100), size 50x50
// ctx.fillRect(100, 100, 50, 50); // Draw a neon green square at (100, 100) with width and height of 50


