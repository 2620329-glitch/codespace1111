const express = require('express');
const app = express();
const port = 3003;

app.use(express.static('public'));

const themes = {
    '어두운 숲': { wall: '#', empty: ' ', exit: 'E' },
    '버려진 도시': { wall: '▓', empty: '░', exit: 'X' },
    '무한한 사막': { wall: '▲', empty: ' ', exit: '○' },
    '괴이한 꿈': { wall: '※', empty: ' ', exit: '∞' },
    '잊혀진 무덤': { wall: '☠', empty: ' ', exit: '⚰' },
    '차원의 틈': { wall: '◊', empty: ' ', exit: '∆' }
};

function createSeededRng(seed) {
    let value = Number.isFinite(seed) ? seed : 0;
    return function() {
        value = Math.imul(value + 0x6D2B79F5, 0x1B873593);
        let t = value;
        t ^= t >>> 15;
        t = Math.imul(t, t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function generateMazeBacktracking(size, rng) {
    const maze = Array.from({ length: size }, () => Array(size).fill('#'));

    function carve(x, y) {
        const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]];
        directions.sort(() => rng() - 0.5);

        for (const [dx, dy] of directions) {
            const nx = x + dx * 2;
            const ny = y + dy * 2;
            if (nx > 0 && nx < size - 1 && ny > 0 && ny < size - 1 && maze[ny][nx] === '#') {
                maze[y + dy][x + dx] = ' ';
                maze[ny][nx] = ' ';
                carve(nx, ny);
            }
        }
    }

    maze[1][1] = ' ';
    carve(1, 1);
    return maze;
}

function generateMazeRandomWalk(size, rng) {
    const maze = Array.from({ length: size }, () => Array(size).fill('#'));
    const directions = [[0, 2], [2, 0], [0, -2], [-2, 0]];
    const stack = [{ x: 1, y: 1 }];
    maze[1][1] = ' ';

    while (stack.length) {
        const index = Math.floor(rng() * stack.length);
        const cell = stack[index];
        const available = directions.filter(([dx, dy]) => {
            const nx = cell.x + dx;
            const ny = cell.y + dy;
            return nx > 0 && nx < size - 1 && ny > 0 && ny < size - 1 && maze[ny][nx] === '#';
        });
        if (available.length === 0) {
            stack.splice(index, 1);
            continue;
        }
        const [dx, dy] = available[Math.floor(rng() * available.length)];
        maze[cell.y + dy / 2][cell.x + dx / 2] = ' ';
        maze[cell.y + dy][cell.x + dx] = ' ';
        stack.push({ x: cell.x + dx, y: cell.y + dy });
    }

    return maze;
}

function generateMazeRecursiveDivision(size, rng) {
    const maze = Array.from({ length: size }, () => Array(size).fill('#'));

    function carve(x1, y1, x2, y2) {
        const width = x2 - x1;
        const height = y2 - y1;
        if (width < 2 || height < 2) return;

        const vertical = rng() < 0.5;
        if (vertical) {
            const wallX = x1 + 2 * Math.floor(rng() * (Math.floor(width / 2))) + 1;
            const holeY = y1 + 2 * Math.floor(rng() * (Math.floor((height + 1) / 2)));
            for (let y = y1; y <= y2; y++) {
                maze[y][wallX] = '#';
            }
            maze[holeY][wallX] = ' ';
            carve(x1, y1, wallX - 1, y2);
            carve(wallX + 1, y1, x2, y2);
        } else {
            const wallY = y1 + 2 * Math.floor(rng() * (Math.floor(height / 2))) + 1;
            const holeX = x1 + 2 * Math.floor(rng() * (Math.floor((width + 1) / 2)));
            for (let x = x1; x <= x2; x++) {
                maze[wallY][x] = '#';
            }
            maze[wallY][holeX] = ' ';
            carve(x1, y1, x2, wallY - 1);
            carve(x1, wallY + 1, x2, y2);
        }
    }

    for (let y = 0; y < size; y += 2) {
        for (let x = 0; x < size; x += 2) {
            maze[y][x] = ' ';
        }
    }
    carve(0, 0, size - 1, size - 1);
    return maze;
}

function generateMazePrims(size, rng) {
    const maze = Array.from({ length: size }, () => Array(size).fill('#'));
    const walls = [];
    maze[1][1] = ' ';
    [[0, 2], [2, 0], [0, -2], [-2, 0]].forEach(([dx, dy]) => {
        walls.push({ x: 1 + dx, y: 1 + dy, px: 1, py: 1 });
    });

    while (walls.length) {
        const index = Math.floor(rng() * walls.length);
        const wall = walls.splice(index, 1)[0];
        const { x, y, px, py } = wall;
        if (x <= 0 || x >= size - 1 || y <= 0 || y >= size - 1 || maze[y][x] === ' ') continue;
        const oppositeX = x + (x - px);
        const oppositeY = y + (y - py);
        if (oppositeX <= 0 || oppositeX >= size - 1 || oppositeY <= 0 || oppositeY >= size - 1) continue;
        if (maze[oppositeY][oppositeX] === '#') {
            maze[y][x] = ' ';
            maze[oppositeY][oppositeX] = ' ';
            [[0, 2], [2, 0], [0, -2], [-2, 0]].forEach(([dx, dy]) => {
                const nx = oppositeX + dx;
                const ny = oppositeY + dy;
                if (nx > 0 && nx < size - 1 && ny > 0 && ny < size - 1 && maze[ny][nx] === '#') {
                    walls.push({ x: nx, y: ny, px: oppositeX, py: oppositeY });
                }
            });
        }
    }
    return maze;
}

function generateMazeKruskal(size, rng) {
    const maze = Array.from({ length: size }, () => Array(size).fill('#'));
    const cells = [];
    const parent = {};

    function find(id) {
        parent[id] = parent[id] === id ? id : find(parent[id]);
        return parent[id];
    }

    function union(a, b) {
        parent[find(a)] = find(b);
    }

    for (let y = 1; y < size; y += 2) {
        for (let x = 1; x < size; x += 2) {
            maze[y][x] = ' ';
            const id = `${x},${y}`;
            parent[id] = id;
            if (x < size - 2) cells.push({ x: x + 1, y, a: id, b: `${x + 2},${y}` });
            if (y < size - 2) cells.push({ x, y: y + 1, a: id, b: `${x},${y + 2}` });
        }
    }
    cells.sort(() => rng() - 0.5);
    cells.forEach((wall) => {
        if (find(wall.a) !== find(wall.b)) {
            union(wall.a, wall.b);
            maze[wall.y][wall.x] = ' ';
        }
    });
    return maze;
}

function generateMazeHuntAndKill(size, rng) {
    const maze = Array.from({ length: size }, () => Array(size).fill('#'));
    const directions = [[0, 2], [2, 0], [0, -2], [-2, 0]];
    let cx = 1;
    let cy = 1;
    maze[cy][cx] = ' ';

    while (true) {
        const neighbors = directions.filter(([dx, dy]) => {
            const nx = cx + dx;
            const ny = cy + dy;
            return nx > 0 && nx < size - 1 && ny > 0 && ny < size - 1 && maze[ny][nx] === '#';
        });
        if (neighbors.length) {
            const [dx, dy] = neighbors[Math.floor(rng() * neighbors.length)];
            maze[cy + dy / 2][cx + dx / 2] = ' ';
            cx += dx;
            cy += dy;
            maze[cy][cx] = ' ';
            continue;
        }

        let found = false;
        for (let y = 1; y < size; y += 2) {
            for (let x = 1; x < size; x += 2) {
                if (maze[y][x] === '#') continue;
                const target = directions.filter(([dx, dy]) => {
                    const nx = x + dx;
                    const ny = y + dy;
                    return nx > 0 && nx < size - 1 && ny > 0 && ny < size - 1 && maze[ny][nx] === '#';
                });
                if (target.length) {
                    const [dx, dy] = target[Math.floor(rng() * target.length)];
                    maze[y + dy / 2][x + dx / 2] = ' ';
                    cx = x + dx;
                    cy = y + dy;
                    maze[cy][cx] = ' ';
                    found = true;
                    break;
                }
            }
            if (found) break;
        }
        if (!found) break;
    }
    return maze;
}

function generateMazeAldousBroder(size, rng) {
    const maze = Array.from({ length: size }, () => Array(size).fill('#'));
    const visited = new Set();
    let cx = 1;
    let cy = 1;
    maze[cy][cx] = ' ';
    visited.add(`${cx},${cy}`);
    const directions = [[0, 2], [2, 0], [0, -2], [-2, 0]];

    while (visited.size < Math.ceil(size / 2) * Math.ceil(size / 2)) {
        const [dx, dy] = directions[Math.floor(rng() * directions.length)];
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx <= 0 || nx >= size - 1 || ny <= 0 || ny >= size - 1) continue;
        if (!visited.has(`${nx},${ny}`)) {
            maze[cy + dy / 2][cx + dx / 2] = ' ';
            maze[ny][nx] = ' ';
            visited.add(`${nx},${ny}`);
        }
        cx = nx;
        cy = ny;
    }
    return maze;
}

function generateMazeEller(size, rng) {
    const maze = Array.from({ length: size }, () => Array(size).fill('#'));
    const cells = [];
    for (let x = 1; x < size; x += 2) {
        cells.push({ id: x, set: x });
    }
    for (let y = 1; y < size; y += 2) {
        const row = cells.map((cell) => ({ ...cell, right: rng() < 0.5 }));
        row.forEach((cell, index) => {
            const x = 1 + index * 2;
            maze[y][x] = ' ';
            if (cell.right && index < row.length - 1) {
                maze[y][x + 1] = ' ';
                row[index + 1].set = cell.set;
            }
        });
        row.forEach((cell, index) => {
            const x = 1 + index * 2;
            if (rng() < 0.5 || (index > 0 && row[index - 1].set === cell.set)) {
                maze[y + 1][x] = ' ';
            }
        });
    }
    for (let y = 1; y < size; y += 2) {
        for (let x = 1; x < size; x += 2) {
            if (maze[y][x] === ' ') continue;
            maze[y][x] = ' ';
        }
    }
    return maze;
}

function generateMazeBinaryTree(size, rng) {
    const maze = Array.from({ length: size }, () => Array(size).fill('#'));
    for (let y = 1; y < size; y += 2) {
        for (let x = 1; x < size; x += 2) {
            maze[y][x] = ' ';
            const carveNorth = rng() < 0.5;
            if (y > 1 && (!carveNorth || x === size - 2)) {
                maze[y - 1][x] = ' ';
            } else if (x < size - 2) {
                maze[y][x + 1] = ' ';
            }
        }
    }
    return maze;
}

function generateMazeSidewinder(size, rng) {
    const maze = Array.from({ length: size }, () => Array(size).fill('#'));
    for (let y = 1; y < size; y += 2) {
        let run = [];
        for (let x = 1; x < size; x += 2) {
            maze[y][x] = ' ';
            run.push({ x, y });
            const carveEast = x < size - 2 && rng() < 0.7;
            if (carveEast) {
                maze[y][x + 1] = ' ';
            } else {
                const cell = run[Math.floor(rng() * run.length)];
                if (cell.y > 1) {
                    maze[cell.y - 1][cell.x] = ' ';
                }
                run = [];
            }
        }
    }
    return maze;
}

function generateMazeBraid(size, rng) {
    const maze = generateMazeBacktracking(size, rng);
    const deadEnds = [];
    for (let y = 1; y < size - 1; y += 2) {
        for (let x = 1; x < size - 1; x += 2) {
            const paths = [[0, 1], [1, 0], [0, -1], [-1, 0]].filter(([dx, dy]) => maze[y + dy][x + dx] === ' ');
            if (paths.length === 1) deadEnds.push({ x, y });
        }
    }
    deadEnds.forEach((cell) => {
        if (rng() < 0.4) {
            const neighbors = [[0, 1], [1, 0], [0, -1], [-1, 0]].filter(([dx, dy]) => maze[cell.y + dy][cell.x + dx] === '#');
            if (neighbors.length) {
                const [dx, dy] = neighbors[Math.floor(rng() * neighbors.length)];
                maze[cell.y + dy][cell.x + dx] = ' ';
            }
        }
    });
    return maze;
}

function generateMazeSpiralChaos(size, rng) {
    const maze = Array.from({ length: size }, () => Array(size).fill('#'));
    let minX = 1, minY = 1, maxX = size - 2, maxY = size - 2;
    let x = 1;
    let y = 1;
    let direction = 0;
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    while (minX <= maxX && minY <= maxY) {
        maze[y][x] = ' ';
        const [dx, dy] = dirs[direction];
        const nx = x + dx * 2;
        const ny = y + dy * 2;
        if (nx < minX || nx > maxX || ny < minY || ny > maxY) {
            if (direction === 0) minY += 2;
            else if (direction === 1) maxX -= 2;
            else if (direction === 2) maxY -= 2;
            else minX += 2;
            direction = (direction + 1) % 4;
            continue;
        }
        maze[y + dy][x + dx] = ' ';
        x += dx * 2;
        y += dy * 2;
        if (rng() < 0.25) {
            const branches = [[0, 2], [2, 0], [0, -2], [-2, 0]].filter(([bx, by]) => {
                const bx2 = x + bx;
                const by2 = y + by;
                return bx2 > 0 && bx2 < size - 1 && by2 > 0 && by2 < size - 1 && maze[by2][bx2] === '#';
            });
            if (branches.length) {
                const [bx, by] = branches[Math.floor(rng() * branches.length)];
                maze[y + by / 2][x + bx / 2] = ' ';
                maze[y + by][x + bx] = ' ';
            }
        }
    }
    return maze;
}

function generateMazeDreamcore(size, rng) {
    const maze = Array.from({ length: size }, () => Array(size).fill('#'));
    const center = Math.floor(size / 2);
    let x = center;
    let y = center;
    maze[y][x] = ' ';

    const directions = [
        [1, 0], [0, 1], [-1, 0], [0, -1],
        [1, 1], [-1, 1], [1, -1], [-1, -1]
    ];
    const steps = size * size * 0.75;

    for (let i = 0; i < steps; i++) {
        const [dx, dy] = directions[Math.floor(rng() * directions.length)];
        const nx = Math.min(size - 2, Math.max(1, x + dx));
        const ny = Math.min(size - 2, Math.max(1, y + dy));

        if (maze[ny][nx] === '#') {
            maze[(y + ny) >> 1][(x + nx) >> 1] = ' ';
            maze[ny][nx] = ' ';
        }

        x = nx;
        y = ny;

        if (rng() < 0.16) {
            const pulses = Math.floor(rng() * 3) + 1;
            for (let p = 0; p < pulses; p++) {
                const offsetX = Math.floor(rng() * 5) - 2;
                const offsetY = Math.floor(rng() * 5) - 2;
                const px = Math.min(size - 2, Math.max(1, x + offsetX));
                const py = Math.min(size - 2, Math.max(1, y + offsetY));
                maze[py][px] = ' ';
                if (rng() < 0.5) {
                    maze[Math.min(size - 2, Math.max(1, py + 1))][px] = ' ';
                    maze[py][Math.min(size - 2, Math.max(1, px + 1))] = ' ';
                }
            }
        }

        if (rng() < 0.08) {
            const portalX = Math.floor(rng() * (size - 4)) + 2;
            const portalY = Math.floor(rng() * (size - 4)) + 2;
            maze[portalY][portalX] = ' ';
            for (let k = 0; k < 3; k++) {
                const dir = directions[Math.floor(rng() * directions.length)];
                const px = Math.min(size - 2, Math.max(1, portalX + dir[0] * (k + 1)));
                const py = Math.min(size - 2, Math.max(1, portalY + dir[1] * (k + 1)));
                maze[py][px] = ' ';
            }
        }
    }

    for (let radius = 2; radius < size - 2; radius += 7) {
        const angleIndex = Math.floor(rng() * 4);
        const offsets = [
            [radius, 1],
            [1, radius],
            [size - 2 - radius, size - 2],
            [size - 2, size - 2 - radius]
        ];
        const [px, py] = offsets[angleIndex];
        maze[py][px] = ' ';
        if (rng() < 0.56) {
            maze[py][Math.min(size - 2, px + 1)] = ' ';
            maze[Math.min(size - 2, py + 1)][px] = ' ';
            maze[Math.min(size - 2, py + 1)][Math.min(size - 2, px + 1)] = ' ';
        }
    }

    for (let wall = 2; wall < size - 2; wall += 8) {
        const start = Math.floor(rng() * (size - 6)) + 2;
        for (let k = 0; k < 4; k++) {
            const lineX = Math.min(size - 2, start + k * 2);
            const lineY = Math.min(size - 2, wall + Math.floor(rng() * 3) - 1);
            maze[lineY][lineX] = ' ';
        }
    }

    return maze;
}

function generateMaze(size, algorithm = 'backtracking', rng = Math.random) {
    switch (algorithm) {
        case 'randomwalk': return generateMazeRandomWalk(size, rng);
        case 'recursiveDivision': return generateMazeRecursiveDivision(size, rng);
        case 'prims': return generateMazePrims(size, rng);
        case 'kruskal': return generateMazeKruskal(size, rng);
        case 'huntAndKill': return generateMazeHuntAndKill(size, rng);
        case 'aldousBroder': return generateMazeAldousBroder(size, rng);
        case 'eller': return generateMazeEller(size, rng);
        case 'binaryTree': return generateMazeBinaryTree(size, rng);
        case 'sidewinder': return generateMazeSidewinder(size, rng);
        case 'braid': return generateMazeBraid(size, rng);
        case 'spiralChaos': return generateMazeSpiralChaos(size, rng);
        case 'dreamcore': return generateMazeDreamcore(size, rng);
        default: return generateMazeBacktracking(size, rng);
    }
}

function generateMazeChunk(x, y, theme, method = 'fixed', algorithm = 'backtracking', seed = null, exitProbabilityValue = 0.01) {
    const size = 64;
    const rng = seed !== null ? createSeededRng(seed) : Math.random;
    let maze = generateMaze(size, algorithm, rng);

    // 테마 적용
    for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
            if (maze[i][j] === '#') {
                maze[i][j] = themes[theme].wall;
            } else {
                maze[i][j] = themes[theme].empty;
            }
        }
    }

    const safePoints = [
        { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 },
        { x: 0, y: 2 }, { x: 2, y: 0 }, { x: size - 1, y: 0 }, { x: size - 1, y: 1 },
        { x: 0, y: size - 1 }, { x: 1, y: size - 1 }, { x: size - 1, y: size - 2 }, { x: size - 2, y: size - 1 }
    ];
    safePoints.forEach((point) => {
        if (maze[point.y] && maze[point.y][point.x] === themes[theme].wall) {
            maze[point.y][point.x] = themes[theme].empty;
        }
    });

    const shouldPlaceExit = (() => {
        if (method === 'always') {
            return true;
        }
        if (method === 'weighted') {
            return rng() < 0.04;
        }
        return rng() < exitProbabilityValue;
    })();

    if (shouldPlaceExit) {
        let exitX, exitY;
        do {
            exitX = Math.floor(rng() * size);
            exitY = Math.floor(rng() * size);
        } while (maze[exitY][exitX] === themes[theme].wall);
        maze[exitY][exitX] = themes[theme].exit;
    }

    return maze;
}

app.get('/maze', (req, res) => {
    const x = parseInt(req.query.x) || 0;
    const y = parseInt(req.query.y) || 0;
    const theme = req.query.theme || '어두운 숲';
    const method = req.query.method || 'fixed';
    const algorithm = req.query.algorithm || 'backtracking';
    const seed = req.query.seed ? parseInt(req.query.seed, 10) : Date.now();
    const exitProbabilityValue = req.query.exitProbability ? parseFloat(req.query.exitProbability) : 0.01;
    console.log(`[미로 생성] 위치: (${x}, ${y}), 테마: ${theme}, 방법: ${method}, 알고리즘: ${algorithm}, seed: ${seed}`);
    const maze = generateMazeChunk(x, y, theme, method, algorithm, seed, exitProbabilityValue);
    console.log(`[미로 생성 완료] 크기: ${maze.length}x${maze[0].length}`);
    res.json({ maze, seed, algorithm, exitProbability: exitProbabilityValue });
});

app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});

app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
});
