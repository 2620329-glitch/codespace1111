const mazeElement = document.getElementById('maze');
const statusElement = document.getElementById('status');

let playerX = 0;
let playerY = 0;
let currentTheme = '어두운 숲';
let mazeData = [];
const chunkSize = 64;
let mazeCache = {};
let currentChunkFeatures = null;
let collectedShards = 0;
let requiredShards = 6;
let hp = 100;
let maxHp = 100;
let distortionTurns = 0;
let pressedKeys = {};
let probabilityMethod = 'fixed';
let menuOpen = false;
let currentHint = '';
let hintTimeout = null;
const hintElement = document.getElementById('hint');
const messagesElement = document.getElementById('messages');
const messageHistoryBtn = document.getElementById('message-history-btn');
let messageHistory = [];
let currentMessages = [];
let messageTimeouts = [];
const eventOverlay = document.getElementById('event-overlay');

let currentMode = 'normal';
let wallCollisionDamage = 5;
let wallDamageReduction = 0;
let upgradePoints = 0;
let wallSense = false;
let shardRadar = false;
let blindVisionExpanded = false;
let mazeSeed = Math.floor(Math.random() * 1000000);
let mazeAlgorithm = 'backtracking';
let exitProbability = 0.01;
const easterSequence = ['ArrowUp', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowUp'];
let easterProgress = 0;
let easterUnlocked = false;
let easterMenuOpen = false;

// 업그레이드 포인트 추가 방법 관련 변수
let gameStartTime = Date.now();
let totalMoves = 0;
let consecutiveMoves = 0;
let themesCleared = 0;

// 지뢰찾기 모드 관련 아이템 상태
let mineRemovalCharges = 0;
let shieldActive = false;
let trackedPath = new Set();
let revealTurnsLeft = 0;
let speedBoostTurnsLeft = 0;
let evadeChance = 0;
let precisionSenseTurnsLeft = 0;
let mapMemoryChunks = new Set();
let smartGuideActive = false;

// 함정 관련 변수
let waterBalloonTurns = 0;
let arrowDirection = null;
let arrowTurns = 0;
let wallMoveActive = false;
let wallMoveEndTime = 0;
let shapeChangeActive = false;
let shapeChangeEndTime = 0;
let wallRotateActive = false;
let wallRotateEndTime = 0;
let colorChangeActive = false;
let colorChangeEndTime = 0;
let slowMoveActive = false;
let slowMoveEndTime = 0;
let screenFlashTurns = 0;
let speedPenaltyActive = false;
let speedPenaltyEndTime = 0;
let blindPenaltyActive = false;
let blindPenaltyEndTime = 0;

// 실명 모드 업그레이드
let soundDetection = false;
let soundDetectionTurns = 0;
let memoryMap = false;
let visitedCells = new Set();
let directionSense = false;
let shardGlow = false;
let safePathIndicator = false;
let dangerSense = 0;
let autoHealRate = 0;
let visionFilter = 0;
let darknessResistance = 0;
let darknessResistanceMoves = 0;
let echoLocation = false;

// 맵 설정 변수
let numShards = 6;
let numTraps = 8;
let startHp = 100;
let exitProbSetup = 0.01;
let numExits = 1;

const mazeAlgorithms = [
    { value: 'backtracking', label: '백트래킹' },
    { value: 'randomwalk', label: '랜덤 워크' },
    { value: 'recursiveDivision', label: '분할 폭발' },
    { value: 'prims', label: '프림' },
    { value: 'kruskal', label: '크루스칼' },
    { value: 'huntAndKill', label: '헌트 앤 킬' },
    { value: 'aldousBroder', label: '알더스-브로더' },
    { value: 'eller', label: '엘러' },
    { value: 'binaryTree', label: '바이너리 트리' },
    { value: 'sidewinder', label: '사이드와인더' },
    { value: 'braid', label: '브레이드' },
    { value: 'spiralChaos', label: '스파이럴 카오스' },
    { value: 'dreamcore', label: '드림코어 혼돈' }
];

const themes = {
    '어두운 숲': { wall: '#', empty: ' ', exit: 'E' },
    '버려진 도시': { wall: '▓', empty: '░', exit: 'X' },
    '무한한 사막': { wall: '▲', empty: ' ', exit: '○' },
    '괴이한 꿈': {
        wall: '※',
        empty: ' ',
        exit: '∞',
        wallVariants: ['※', '⊙', '∴', '∼', '⟁', '∇', '⋯', '◇', '✦']
    },
    '잊혀진 무덤': { wall: '☠', empty: ' ', exit: '⚰' },
    '차원의 틈': { wall: '◊', empty: ' ', exit: '∆' }
};

const themeNames = Object.keys(themes);

const upgradeConfig = {
    // 공용 업그레이드
    hpBoost: { label: 'HP 강화', description: '+20 최대 HP', baseCost: 2, costIncrease: 1, currentLevel: 0, maxLevel: 0 },
    wallSense: { label: '벽 감지', description: '지뢰찾기 모드에서 벽 감지', baseCost: 1, currentLevel: 0, maxLevel: 1 },
    wallDamageReduction: { label: '피해 완화', description: '벽 충돌 피해 감소', baseCost: 1, costIncrease: 1, currentLevel: 0, maxLevel: 0 },
    shardRadar: { label: '조각 레이더', description: '근처 조각 위치 감지', baseCost: 2, currentLevel: 0, maxLevel: 1 },
    blindVision: { label: '실명 시야 확장', description: '시야 범위 0.5칸 확대 (무제한 업그레이드)', baseCost: 1, costIncrease: 1, currentLevel: 0, maxLevel: 0 },
    
    // 탐색 모드 전용 업그레이드
    speedBoostExploration: { label: '[탐색] 이동 속도 증가', description: '이동 속도 20% 증가', baseCost: 3, costIncrease: 1, currentLevel: 0, maxLevel: 0, explorationOnly: true },
    autoMapping: { label: '[탐색] 자동 맵핑', description: '방문한 지역 자동 표시', baseCost: 2, currentLevel: 0, maxLevel: 1, explorationOnly: true },
    autoCollectRange: { label: '[탐색] 자동 수집 범위', description: '주변 2칸 내 조각 자동 수집', baseCost: 4, costIncrease: 1, currentLevel: 0, maxLevel: 0, explorationOnly: true },
    exitSense: { label: '[탐색] 출구 감지', description: '출구 방향 표시', baseCost: 3, currentLevel: 0, maxLevel: 1, explorationOnly: true },
    healthRegen: { label: '[탐색] 체력 회복', description: '시간당 HP 1 회복', baseCost: 2, costIncrease: 1, currentLevel: 0, maxLevel: 0, explorationOnly: true },
    miniMap: { label: '[탐색] 미니맵', description: '현재 청크 미니맵 표시', baseCost: 3, currentLevel: 0, maxLevel: 1, explorationOnly: true },
    teleport: { label: '[탐색] 텔레포트', description: '임의의 빈 공간으로 순간 이동 (3회)', baseCost: 5, currentLevel: 0, maxLevel: 3, explorationOnly: true },
    timeStopExploration: { label: '[탐색] 시간 정지', description: '왜곡 턴 5 감소', baseCost: 4, currentLevel: 0, maxLevel: 2, explorationOnly: true },
    wallVision: { label: '[탐색] 벽 투시', description: '벽 뒤 구조 희미하게 표시', baseCost: 3, costIncrease: 1, currentLevel: 0, maxLevel: 0, explorationOnly: true },
    luckBoost: { label: '[탐색] 행운 증가', description: '조각 출현율 50% 증가', baseCost: 2, costIncrease: 1, currentLevel: 0, maxLevel: 0, explorationOnly: true },
    
    // 실명 모드 전용 업그레이드
    soundDetection: { label: '[실명] 음파 탐지', description: '음파 모양 이펙트로 주변 벽 표시 (5초 지속)', baseCost: 2, costIncrease: 1, currentLevel: 0, maxLevel: 0, blindOnly: true },
    memoryMap: { label: '[실명] 기억 맵', description: '지나온 길을 에메랄드색 파티클로 표시', baseCost: 2, currentLevel: 0, maxLevel: 1, blindOnly: true },
    directionSense: { label: '[실명] 방향 감각', description: '북쪽 방향 표시', baseCost: 1, currentLevel: 0, maxLevel: 1, blindOnly: true },
    shardGlow: { label: '[실명] 조각 빛 효과', description: '조각에서 빛나는 효과', baseCost: 2, costIncrease: 1, currentLevel: 0, maxLevel: 0, blindOnly: true },
    safePathIndicator: { label: '[실명] 안전 경로 표시', description: '안전한 이동 경로 표시', baseCost: 3, currentLevel: 0, maxLevel: 1, blindOnly: true },
    dangerSense: { label: '[실명] 위험 감지', description: '함정 감지 범위 확대', baseCost: 2, costIncrease: 1, currentLevel: 0, maxLevel: 0, blindOnly: true },
    autoHeal: { label: '[실명] 자동 회복', description: '시간당 HP 자동 회복', baseCost: 3, costIncrease: 1, currentLevel: 0, maxLevel: 0, blindOnly: true },
    visionFilter: { label: '[실명] 시야 필터', description: '시야 왜곡 감소', baseCost: 2, costIncrease: 1, currentLevel: 0, maxLevel: 0, blindOnly: true },
    darknessResistance: { label: '[실명] 어둠 저항', description: '어둠 효과 저항 (5보 움직이면 효과 사라짐)', baseCost: 2, costIncrease: 1, currentLevel: 0, maxLevel: 0, blindOnly: true },
    echoLocation: { label: '[실명] 반향 위치 측정', description: '벽과의 거리 측정', baseCost: 3, costIncrease: 1, currentLevel: 0, maxLevel: 0, blindOnly: true },
    
    // 지뢰찾기 모드 전용 업그레이드
    mineSweepRange: { label: '[지뢰] 감지 범위 확대', description: '벽 충돌 전 경고 거리 증가', baseCost: 2, costIncrease: 1, currentLevel: 0, maxLevel: 0, minesweeperOnly: true },
    mineRemoval: { label: '[지뢰] 지뢰 제거', description: '인접한 벽 1개 파괴 (게임당 3회)', baseCost: 3, costIncrease: 0, currentLevel: 0, maxLevel: 3, minesweeperOnly: true },
    fragmentMarker: { label: '[지뢰] 조각 표시', description: '조각 위치에 표시 추가 (레이더 향상)', baseCost: 1, costIncrease: 1, currentLevel: 0, maxLevel: 0, minesweeperOnly: true },
    wallBreaker: { label: '[지뢰] 벽 부수기', description: '인접 벽 3칸 부수기 (HP 5 소비)', baseCost: 3, costIncrease: 0, currentLevel: 0, maxLevel: 5, minesweeperOnly: true },
    pathTracer: { label: '[지뢰] 경로 추적', description: '방문한 길 표시 (미아 방지)', baseCost: 2, costIncrease: 1, currentLevel: 0, maxLevel: 0, minesweeperOnly: true },
    mineReveal: { label: '[지뢰] 위험 공개', description: '청크 내 모든 위험지역 표시', baseCost: 4, costIncrease: 0, currentLevel: 0, maxLevel: 2, minesweeperOnly: true },
    shieldBubble: { label: '[지뢰] 보호막', description: '다음 충돌 대미지 50% 감소', baseCost: 2, costIncrease: 1, currentLevel: 0, maxLevel: 0, minesweeperOnly: true },
    speedBoost: { label: '[지뢰] 가속 부스트', description: '이동 속도 일시 증가 (20턴)', baseCost: 2, costIncrease: 0, currentLevel: 0, maxLevel: 4, minesweeperOnly: true },
    evasion: { label: '[지뢰] 회피 능력', description: '충돌 피해 회피율 증가', baseCost: 3, costIncrease: 1, currentLevel: 0, maxLevel: 0, minesweeperOnly: true },
    precisionSense: { label: '[지뢰] 정확한 감지', description: '3칸 범위 위험 감지', baseCost: 2, costIncrease: 1, currentLevel: 0, maxLevel: 0, minesweeperOnly: true },
    timeFreeze: { label: '[지뢰] 시간 정지', description: '왜곡 턴 3 감소', baseCost: 3, costIncrease: 0, currentLevel: 0, maxLevel: 2, minesweeperOnly: true },
    mapMemory: { label: '[지뢰] 지도 기억', description: '방문한 청크 맵 자동 저장', baseCost: 2, costIncrease: 1, currentLevel: 0, maxLevel: 0, minesweeperOnly: true },
    smartGuide: { label: '[지뢰] 스마트 가이드', description: '출구 방향과 거리 표시', baseCost: 3, costIncrease: 0, currentLevel: 0, maxLevel: 2, minesweeperOnly: true },
    echoPulse: { label: '[지뢰] 반향 펄스', description: '근처 장애물과 공간 감지', baseCost: 2, costIncrease: 1, currentLevel: 0, maxLevel: 0, minesweeperOnly: true }
};

function getGlitchText() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()';
    let text = '';
    for (let i = 0; i < 5; i++) {
        text += chars[Math.floor(Math.random() * chars.length)];
    }
    return text;
}

function posKey(x, y) {
    return `${x},${y}`;
}

function randomPick(array, count) {
    const result = [];
    const pool = array.slice();
    while (result.length < count && pool.length) {
        const idx = Math.floor(Math.random() * pool.length);
        result.push(pool.splice(idx, 1)[0]);
    }
    return result;
}

function getWallGlyph() {
    const glyphs = ['⋯', '※', '⊙', '∴', '∼', '⟁', '∇'];
    return glyphs[Math.floor(Math.random() * glyphs.length)];
}

function getValidAlgorithm(algorithm) {
    return mazeAlgorithms.some((algo) => algo.value === algorithm) ? algorithm : 'backtracking';
}

function getThemeWallVariant(theme, x, y) {
    const config = themes[theme];
    if (!config || !config.wallVariants || !config.wallVariants.length) {
        return config && config.wall ? config.wall : getWallGlyph();
    }
    const idx = Math.abs((x * 29 + y * 43)) % config.wallVariants.length;
    return config.wallVariants[idx];
}

function getThemeWallTypeClass(theme, x, y) {
    if (theme !== '괴이한 꿈') return '';
    const typeCount = 4;
    return `dream-${Math.abs((x * 7 + y * 11)) % typeCount}`;
}

function showHint(message, duration = 2500) {
    currentHint = message;
    if (hintElement) {
        hintElement.textContent = message;
    }
    if (hintTimeout) {
        clearTimeout(hintTimeout);
    }
    hintTimeout = setTimeout(() => {
        if (currentHint === message) {
            currentHint = '';
            if (hintElement) {
                hintElement.textContent = '';
            }
        }
    }, duration);
}

function addMessage(message) {
    const timestamp = Date.now();
    const msgObj = { message, timestamp };
    messageHistory.push(msgObj);
    currentMessages.push(msgObj);
    updateMessagesDisplay();
    
    // 5초 후 제거
    const timeout = setTimeout(() => {
        currentMessages = currentMessages.filter(m => m !== msgObj);
        updateMessagesDisplay();
    }, 5000);
    messageTimeouts.push(timeout);
}

function updateMessagesDisplay() {
    if (messagesElement) {
        messagesElement.innerHTML = currentMessages.map(m => `<div>${m.message}</div>`).join('');
    }
}

function showMessageHistory() {
    if (messagesElement) {
        const historyHtml = messageHistory.slice(-20).map(m => `<div>${new Date(m.timestamp).toLocaleTimeString()}: ${m.message}</div>`).join('');
        messagesElement.innerHTML = historyHtml;
        // 10초 후 원래대로
        setTimeout(() => updateMessagesDisplay(), 10000);
    }
}

function getModeLabel(mode) {
    if (mode === 'minesweeper') return '지뢰찾기';
    if (mode === 'blind') return '실명';
    return '탐색';
}

function getUpgradeCost(upgradeKey) {
    const upgrade = upgradeConfig[upgradeKey];
    if (!upgrade) return 0;
    return upgrade.baseCost + (upgrade.costIncrease || 0) * upgrade.currentLevel;
}

function isUpgradeMaxed(upgradeKey) {
    const upgrade = upgradeConfig[upgradeKey];
    return upgrade && upgrade.maxLevel > 0 && upgrade.currentLevel >= upgrade.maxLevel;
}

function renderUpgradeMenu() {
    const pointsElement = document.getElementById('upgrade-points');
    if (pointsElement) {
        pointsElement.textContent = `업그레이드 포인트: ${upgradePoints}`;
    }
    const buttons = document.querySelectorAll('#upgrade-list button');
    buttons.forEach((button) => {
        const key = button.dataset.upgrade;
        const upgrade = upgradeConfig[key];
        if (!upgrade) return;
        
        // 모드별 표시 여부 결정
        const isMinesweeperOnly = upgrade.minesweeperOnly || false;
        const isExplorationOnly = upgrade.explorationOnly || false;
        const isBlindOnly = upgrade.blindOnly || false;
        const shouldShow = (!isMinesweeperOnly && !isExplorationOnly && !isBlindOnly) || 
                          (isMinesweeperOnly && currentMode === 'minesweeper') ||
                          (isExplorationOnly && currentMode === 'normal') ||
                          (isBlindOnly && currentMode === 'blind');
        button.style.display = shouldShow ? '' : 'none';
        
        if (!shouldShow) return;
        
        const cost = getUpgradeCost(key);
        const maxed = isUpgradeMaxed(key);
        const levelText = upgrade.currentLevel > 0 ? ` Lv.${upgrade.currentLevel}` : '';
        let description = upgrade.description;
        
        // 실명 시야 확장 특별 처리
        if (key === 'blindVision') {
            const visionRange = 1 + upgrade.currentLevel * 0.5;
            description = `시야 범위 ${visionRange}칸 확대 (무제한 업그레이드)`;
        }
        
        if (maxed) {
            button.textContent = `${upgrade.label}${levelText} (최대)`;
        } else {
            button.textContent = `${upgrade.label}${levelText} ${description} - ${cost}포인트`;
        }
        button.disabled = upgradePoints < cost || maxed;
    });
}

function applyUpgrade(upgradeKey) {
    const upgrade = upgradeConfig[upgradeKey];
    if (!upgrade) return;
    if (isUpgradeMaxed(upgradeKey)) {
        showHint('이 업그레이드는 더 이상 강화할 수 없습니다.');
        return;
    }
    const cost = getUpgradeCost(upgradeKey);
    if (upgradePoints < cost) {
        showHint('업그레이드 포인트가 부족합니다.');
        return;
    }
    upgradePoints -= cost;
    upgrade.currentLevel += 1;
    applyUpgradeEffect(upgradeKey);
    showHint(getUpgradeHint(upgradeKey, upgrade.currentLevel));
    renderUpgradeMenu();
    updateStatus();
}

function applyUpgradeMultiple(upgradeKey, quantity) {
    const upgrade = upgradeConfig[upgradeKey];
    if (!upgrade) return;
    
    let totalCost = 0;
    let levelsToBuy = 0;
    let currentLevel = upgrade.currentLevel;
    
    // 최대 레벨까지 구매 가능한 수량 계산
    for (let i = 0; i < quantity; i++) {
        if (upgrade.maxLevel > 0 && currentLevel >= upgrade.maxLevel) break;
        const cost = upgrade.baseCost + (upgrade.costIncrease || 0) * currentLevel;
        totalCost += cost;
        levelsToBuy++;
        currentLevel++;
    }
    
    if (levelsToBuy === 0) {
        showHint('이 업그레이드는 더 이상 강화할 수 없습니다.');
        return;
    }
    
    if (upgradePoints < totalCost) {
        showHint(`업그레이드 포인트가 부족합니다. (${totalCost}포인트 필요)`);
        return;
    }
    
    upgradePoints -= totalCost;
    upgrade.currentLevel += levelsToBuy;
    
    // 업그레이드 효과 적용 (단일 적용 함수 재사용)
    for (let i = 0; i < levelsToBuy; i++) {
        applyUpgradeEffect(upgradeKey);
    }
    
    showHint(`${upgrade.label}을 ${levelsToBuy}레벨 업그레이드했습니다! (${totalCost}포인트 소모)`);
    renderUpgradeMenu();
    updateStatus();
}

function getUpgradeHint(upgradeKey, level) {
    switch (upgradeKey) {
        case 'hpBoost':
            return 'HP 최대치가 증가했습니다!';
        case 'wallSense':
            return '벽 감지 업그레이드가 활성화되었습니다.';
        case 'wallDamageReduction':
            return '벽 충돌 피해가 감소했습니다.';
        case 'shardRadar':
            return '조각 레이더가 활성화되었습니다.';
        case 'blindVision':
            return `실명 모드 시야가 확장되었습니다! 현재 레벨 ${level}`;
        
        // 탐색 모드 전용 업그레이드
        case 'speedBoostExploration':
            return `이동 속도가 증가했습니다! (레벨: ${level})`;
        case 'autoMapping':
            return '자동 맵핑이 활성화되었습니다.';
        case 'autoCollectRange':
            return `자동 수집 범위가 확대되었습니다! (레벨: ${level})`;
        case 'exitSense':
            return '출구 감지가 활성화되었습니다.';
        case 'healthRegen':
            return `체력 회복이 활성화되었습니다! (레벨: ${level})`;
        case 'miniMap':
            return '미니맵이 활성화되었습니다.';
        case 'teleport':
            return `텔레포트 기능이 충전되었습니다! (남은 횟수: ${level})`;
        case 'timeStopExploration':
            return '시간이 정지되었습니다! 왜곡 턴이 5 감소했습니다.';
        case 'wallVision':
            return `벽 투시가 강화되었습니다! (레벨: ${level})`;
        case 'luckBoost':
            return `행운이 증가했습니다! (레벨: ${level})`;
        
        // 실명 모드 전용 업그레이드
        case 'soundDetection':
            return `음파 탐지가 강화되었습니다! (레벨: ${level})`;
        case 'memoryMap':
            return '기억 맵이 활성화되었습니다.';
        case 'directionSense':
            return '방향 감각이 활성화되었습니다.';
        case 'shardGlow':
            return `조각 빛 효과가 강화되었습니다! (레벨: ${level})`;
        case 'safePathIndicator':
            return '안전 경로 표시가 활성화되었습니다.';
        case 'dangerSense':
            return `위험 감지가 강화되었습니다! (레벨: ${level})`;
        case 'autoHeal':
            return `자동 회복이 활성화되었습니다! (레벨: ${level})`;
        case 'visionFilter':
            return `시야 필터가 강화되었습니다! (레벨: ${level})`;
        case 'darknessResistance':
            return `어둠 저항이 강화되었습니다! (레벨: ${level})`;
        case 'echoLocation':
            return `반향 위치 측정이 강화되었습니다! (레벨: ${level})`;
        
        // 지뢰찾기 모드 전용 아이템
        case 'mineSweepRange':
            return `감지 범위가 확대되었습니다! (레벨: ${level})`;
        case 'mineRemoval':
            return `지뢰 제거 사용 가능: ${mineRemovalCharges}/3회`;
        case 'fragmentMarker':
            return `조각 표시 기능이 활성화되었습니다! (레벨: ${level})`;
        case 'wallBreaker':
            return `벽 부수기 능력 강화 (레벨: ${level})`;
        case 'pathTracer':
            return `경로 추적이 활성화되었습니다! (레벨: ${level})`;
        case 'mineReveal':
            return `위험 공개가 활성화되었습니다! (${revealTurnsLeft}턴 지속)`;
        case 'shieldBubble':
            return `보호막이 활성화되었습니다!`;
        case 'speedBoost':
            return `속도 부스트가 활성화되었습니다! (20턴)`;
        case 'evasion':
            return `회피 능력이 향상되었습니다! (${evadeChance}% 회피율)`;
        case 'precisionSense':
            return `정확한 감지가 활성화되었습니다! (${precisionSenseTurnsLeft}턴)`;
        case 'timeFreeze':
            return `시간이 정지되었습니다! 왜곡 턴이 3 감소했습니다.`;
        case 'mapMemory':
            return `지도 기억이 활성화되었습니다! (레벨: ${level})`;
        case 'smartGuide':
            return `스마트 가이드가 활성화되었습니다! 출구 방향을 표시합니다.`;
        case 'echoPulse':
            return `반향 펄스가 활성화되었습니다! (레벨: ${level})`;
        default:
            return '업그레이드가 적용되었습니다!';
    }
}

function applyUpgradeEffect(upgradeKey) {
    const upgrade = upgradeConfig[upgradeKey];
    const level = upgrade.currentLevel;
    
    switch (upgradeKey) {
        case 'hpBoost':
            const hpIncrease = 20 + (level - 1) * 5;  // 레벨 1: +20, 레벨 2: +25, 레벨 3: +30...
            hp = Math.min(maxHp + hpIncrease, hp + hpIncrease);
            maxHp += hpIncrease;
            break;
        case 'wallSense':
            wallSense = true;
            break;
        case 'wallDamageReduction':
            const damageReduction = 2 + (level - 1) * 1;  // 레벨 1: -2, 레벨 2: -3, 레벨 3: -4...
            wallDamageReduction += damageReduction;
            break;
        case 'shardRadar':
            shardRadar = true;
            break;
        case 'blindVision':
            // 시야 확장은 렌더링 시 자동 적용 (레벨별 증가)
            break;
        
        // 탐색 모드 전용 업그레이드
        case 'speedBoostExploration':
            speedBoostExploration = true;  // 이동 속도 증가 (렌더링 시 적용)
            break;
        case 'autoMapping':
            autoMapping = true;
            break;
        case 'autoCollectRange':
            autoCollectRange += level;  // 레벨 1: +1, 레벨 2: +2...
            break;
        case 'exitSense':
            exitSense = true;
            break;
        case 'healthRegen':
            healthRegenRate += level;  // 레벨 1: +1, 레벨 2: +2...
            break;
        case 'miniMap':
            miniMap = true;
            break;
        case 'teleport':
            teleportCharges += 3 + (level - 1) * 1;  // 레벨 1: +3, 레벨 2: +4...
            break;
        case 'wallVision':
            wallVision = true;
            break;
        case 'luckBoost':
            luckBoost += 0.5 * level;  // 레벨 1: +0.5, 레벨 2: +1.0...
            break;
        
        // 실명 모드 전용 업그레이드
        case 'soundDetection':
            soundDetection = true;
            break;
        case 'memoryMap':
            memoryMap = true;
            break;
        case 'directionSense':
            directionSense = true;
            break;
        case 'shardGlow':
            shardGlow = true;
            break;
        case 'safePathIndicator':
            safePathIndicator = true;
            break;
        case 'dangerSense':
            dangerSense += level;  // 레벨 1: +1, 레벨 2: +2...
            break;
        case 'autoHeal':
            autoHealRate += level;  // 레벨 1: +1, 레벨 2: +2...
            break;
        case 'visionFilter':
            visionFilter += level;  // 레벨 1: +1, 레벨 2: +2...
            break;
        case 'darknessResistance':
            darknessResistance += level;  // 레벨 1: +1, 레벨 2: +2...
            break;
        case 'echoLocation':
            echoLocation = true;
            break;
        
        // 지뢰찾기 모드 전용 아이템
        case 'mineSweepRange':
            mineSweepRange += level;  // 레벨 1: +1, 레벨 2: +2...
            break;
        case 'fragmentMarker':
            fragmentMarker = true;
            break;
        case 'wallBreaker':
            wallBreakerCharges += level;  // 레벨 1: +1, 레벨 2: +2...
            break;
        case 'pathTracer':
            pathTracer = true;
            break;
        case 'mineReveal':
            revealTurnsLeft = 20 + (level * 10);
            break;
        case 'shieldBubble':
            shieldActive = true;
            break;
        case 'speedBoost':
            speedBoostTurnsLeft = 20 + (level - 1) * 5;  // 레벨 1: 20턴, 레벨 2: 25턴, 레벨 3: 30턴...
            break;
        case 'evasion':
            evadeChance = Math.min(50, 10 + level * 10);
            break;
        case 'precisionSense':
            precisionSenseTurnsLeft = 15 + (level * 5);
            break;
        case 'timeFreeze':
            const timeFreezeReduction = 3 + (level - 1) * 1;  // 레벨 1: -3, 레벨 2: -4, 레벨 3: -5...
            distortionTurns = Math.max(0, distortionTurns - timeFreezeReduction);
            break;
        case 'mapMemory':
            mapMemory = true;
            break;
        case 'smartGuide':
            smartGuideActive = true;
            break;
        case 'echoPulse':
            echoPulse = true;
            break;
    }
}

function startGame() {
    const modeInput = document.querySelector('input[name="game-mode"]:checked');
    const themeSelect = document.querySelector('select[name="start-theme"]');
    
    currentMode = modeInput ? modeInput.value : 'normal';
    currentTheme = themeSelect ? themeSelect.value : '어두운 숲';
    console.log(`[게임 시작] 모드: ${currentMode}, 테마: ${currentTheme}`);
    // 맵 설정은 이스터에그 메뉴에서만 변경 가능
    // 기본값으로 초기화
    numShards = 6;
    numTraps = 8;
    startHp = 100;
    exitProbability = 0.01;
    
    upgradePoints = 0;
    wallDamageReduction = 0;
    wallSense = false;
    shardRadar = false;
    blindVisionExpanded = false;
    maxHp = startHp;
    hp = maxHp;
    collectedShards = 0;
    requiredShards = numShards;
    distortionTurns = 0;
    
    // 업그레이드 포인트 관련 변수 초기화
    gameStartTime = Date.now();
    totalMoves = 0;
    consecutiveMoves = 0;
    themesCleared = 0;
    
    // 지뢰 아이템 상태 초기화
    mineRemovalCharges = 0;
    shieldActive = false;
    trackedPath = new Set();
    revealTurnsLeft = 0;
    speedBoostTurnsLeft = 0;
    evadeChance = 0;
    precisionSenseTurnsLeft = 0;
    mapMemoryChunks = new Set();
    smartGuideActive = false;
    
    playerX = 0;
    playerY = 0;
    mazeCache = {};
    currentChunkFeatures = null;
    const overlay = document.getElementById('mode-select-overlay');
    if (overlay) overlay.style.display = 'none';
    updateStatus();
    renderUpgradeMenu();
    generateMaze(0, 0);
}

function triggerSpecialEvent(intensity = 'medium') {
    const body = document.body;
    if (body) {
        body.classList.add('shake');
        setTimeout(() => {
            body.classList.remove('shake');
        }, intensity === 'high' ? 420 : 240);
    }
}

function triggerTrap(type) {
    switch (type) {
        case 'waterBalloon':
            // 6턴 동안 갇히고 방향 변경
            waterBalloonTurns = 6;
            // 방향 랜덤 변경
            const directions = ['up', 'down', 'left', 'right'];
            const randomDir = directions[Math.floor(Math.random() * directions.length)];
            // 방향 변경은 movePlayer에서 처리
            addMessage('물풍선 함정! 6턴 동안 갇히고 방향이 바뀝니다.');
            break;
        case 'largeArea':
            // 큰 범위 데미지
            hp -= 30;
            addMessage('큰 범위 함정! HP -30');
            break;
        case 'arrow':
            // 화살표 방향 지정, 불일치 시 데미지
            arrowDirection = ['up', 'down', 'left', 'right'][Math.floor(Math.random() * 4)];
            arrowTurns = 10;
            addMessage(`화살표 함정! ${arrowDirection} 방향으로 이동하세요.`);
            break;
        case 'wallMove':
            // 벽 움직임
            wallMoveActive = true;
            wallMoveEndTime = Date.now() + 10000;  // 10초
            addMessage('벽 움직임 함정! 벽이 움직입니다.');
            break;
        case 'shapeChange':
            // 벽 모양 변경
            shapeChangeActive = true;
            shapeChangeEndTime = Date.now() + 600000;  // 10분
            addMessage('모양 변경 함정! 벽 모양이 바뀝니다.');
            break;
        case 'wallRotate':
            // 벽 회전
            wallRotateActive = true;
            wallRotateEndTime = Date.now() + 300000;  // 5분
            addMessage('벽 회전 함정! 벽이 회전합니다.');
            break;
        case 'colorChange':
            // 색깔 변경
            colorChangeActive = true;
            colorChangeEndTime = Date.now() + 240000;  // 4분
            addMessage('색깔 변경 함정! 색깔이 바뀝니다.');
            break;
        case 'roulette':
            // 룰렛 패널티
            const penalties = ['hp-50', 'distortion+10', 'speed-50%', 'blind'];
            const penalty = penalties[Math.floor(Math.random() * penalties.length)];
            applyPenalty(penalty);
            addMessage(`룰렛 함정! 패널티: ${penalty}`);
            break;
        case 'slowMove':
            // 느린 움직임
            slowMoveActive = true;
            slowMoveEndTime = Date.now() + 20000;  // 20초
            addMessage('느린 움직임 함정! 0.5칸씩 움직입니다.');
            break;
        case 'screenFlash':
            // 화면 점멸
            screenFlashTurns = 3;
            addMessage('화면 점멸 함정! 화면이 깜빡입니다.');
            break;
        default:
            hp -= 20;
            addMessage('함정에 걸렸습니다! HP -20');
    }
    triggerSpecialEvent('high');
    if (hp <= 0) {
        handleGameOver();
    }
}

function applyPenalty(penalty) {
    switch (penalty) {
        case 'hp-50':
            hp -= 50;
            break;
        case 'distortion+10':
            distortionTurns += 10;
            break;
        case 'speed-50%':
            speedPenaltyActive = true;
            speedPenaltyEndTime = Date.now() + 30000;  // 30초
            break;
        case 'blind':
            blindPenaltyActive = true;
            blindPenaltyEndTime = Date.now() + 20000;  // 20초
            break;
    }
}

function createChunkFeatures(cacheKey, maze) {
    if (mazeCache[cacheKey] && mazeCache[cacheKey].features) {
        return mazeCache[cacheKey].features;
    }

    const emptyCells = [];
    const wallCells = [];
    for (let i = 0; i < chunkSize; i++) {
        for (let j = 0; j < chunkSize; j++) {
            const cellChar = maze[i][j];
            if (cellChar === themes[currentTheme].wall) {
                wallCells.push(posKey(i, j));
            } else {
                emptyCells.push(posKey(i, j));
            }
        }
    }

    const memoryShards = randomPick(emptyCells, Math.min(numShards, emptyCells.length));
    const distortionZones = randomPick(emptyCells.filter((pos) => !memoryShards.includes(pos)), 5);
    const fogZones = randomPick(emptyCells.filter((pos) => !memoryShards.includes(pos) && !distortionZones.includes(pos)), 18);
    const trapZones = [];
    const availableTraps = emptyCells.filter((pos) => !memoryShards.includes(pos) && !distortionZones.includes(pos) && !fogZones.includes(pos));
    const trapCount = Math.min(numTraps, availableTraps.length);
    for (let i = 0; i < trapCount; i++) {
        const pos = availableTraps[i];
        const trapTypes = ['waterBalloon', 'largeArea', 'arrow', 'wallMove', 'shapeChange', 'wallRotate', 'colorChange', 'roulette', 'slowMove', 'screenFlash'];
        const type = trapTypes[Math.floor(Math.random() * trapTypes.length)];
        trapZones.push({ pos, type });
    }
    const secretZones = randomPick(wallCells, 6);
    const wallMessagePositions = randomPick(wallCells.filter((pos) => !secretZones.includes(pos)), 14);
    const wallMessages = new Map();
    wallMessagePositions.forEach((pos) => {
        wallMessages.set(pos, getWallGlyph());
    });

    const features = {
        secretZones,
        memoryShards,
        distortionZones,
        fogZones,
        trapZones,
        trapRevealed: [],
        wallMessages
    };

    if (!mazeCache[cacheKey]) {
        mazeCache[cacheKey] = { maze, features };
    } else {
        mazeCache[cacheKey].features = features;
    }

    return features;
}

function updateEnvironmentHint() {
    if (!currentChunkFeatures) return;

    const relX = ((playerX % chunkSize) + chunkSize) % chunkSize;
    const relY = ((playerY % chunkSize) + chunkSize) % chunkSize;
    const nearby = [[0, 1], [1, 0], [0, -1], [-1, 0]];

    for (const [dx, dy] of nearby) {
        const checkKey = posKey(relY + dy, relX + dx);
        if (currentChunkFeatures.secretZones.includes(checkKey)) {
            showHint('벽과 가까운 곳에서 뭔가 감지된다.');
            return;
        }
    }

    if (wallSense && currentMode === 'minesweeper') {
        let openCount = 0;
        nearby.forEach(([dx, dy]) => {
            const testY = relY + dy;
            const testX = relX + dx;
            if (mazeData[testY] && mazeData[testY][testX] !== themes[currentTheme].wall) {
                openCount += 1;
            }
        });
        showHint(`주변 ${openCount}곳이 이동 가능한 경로일 수 있습니다.`);
        return;
    }

    if (shardRadar && currentChunkFeatures.memoryShards.length > 0) {
        let minDist = Infinity;
        currentChunkFeatures.memoryShards.forEach((pos) => {
            const [py, px] = pos.split(',').map(Number);
            const dist = Math.abs(py - relY) + Math.abs(px - relX);
            if (dist < minDist) minDist = dist;
        });
        if (minDist !== Infinity) {
            showHint(`조각이 약 ${minDist}칸 이내에 있습니다.`);
            return;
        }
    }

    const currentPos = posKey(relY, relX);
    if (currentChunkFeatures.fogZones.includes(currentPos)) {
        showHint('안개가 해묵은 영역을 감싼다.');
        return;
    }

    if (distortionTurns > 0) {
        showHint('공간이 왜곡되어 있는 것 같다.');
    }
}

function playJumpScareSound() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        oscillator.type = 'square';
        oscillator.frequency.value = 140;
        gain.gain.value = 0.2;
        oscillator.connect(gain);
        gain.connect(audioCtx.destination);
        oscillator.start();
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.45);
        oscillator.stop(audioCtx.currentTime + 0.45);
    } catch (err) {
        console.warn('Jump scare audio not available:', err);
    }
}

function triggerJumpScare() {
    const overlay = document.getElementById('jumpscare-overlay');
    if (!overlay || overlay.classList.contains('active')) return;

    const hints = ['...', '???', '※', '⚠️', '▮▯▮', '▅▆▇'];
    overlay.textContent = hints[Math.floor(Math.random() * hints.length)];
    overlay.classList.add('active');
    document.body.style.filter = 'contrast(1.4) saturate(1.3)';
    playJumpScareSound();

    // 미로 회전 또는 뒤집기
    const effects = ['rotate(180deg)', 'rotate(90deg)', 'scaleY(-1)', 'scaleX(-1)'];
    const randomEffect = effects[Math.floor(Math.random() * effects.length)];
    mazeElement.style.transform = randomEffect;

    setTimeout(() => {
        overlay.classList.remove('active');
        document.body.style.filter = '';
        mazeElement.style.transform = '';
    }, 700);
}

function ensureEntryPath(maze, x, y) {
    for (let oy = -2; oy <= 2; oy++) {
        for (let ox = -2; ox <= 2; ox++) {
            const ny = y + oy;
            const nx = x + ox;
            if (maze[ny] && maze[ny][nx] === themes[currentTheme].wall) {
                maze[ny][nx] = themes[currentTheme].empty;
            }
        }
    }
}

function generateMaze(x, y) {
    const key = `${x},${y},${currentTheme},${probabilityMethod},${mazeAlgorithm},${mazeSeed},${exitProbability}`;
    console.log(`[generateMaze 호출] 위치: (${x}, ${y}), 테마: ${currentTheme}`);
    if (mazeCache[key]) {
        console.log(`[캐시 히트] 미로 데이터 로드됨`);
        mazeData = mazeCache[key].maze;
        currentChunkFeatures = mazeCache[key].features;
        renderMaze();
        updateStatus();
        updateEnvironmentHint();
        return;
    }
    console.log(`[서버 요청] 미로 생성 중...`);
    fetch(`/maze?x=${x}&y=${y}&theme=${encodeURIComponent(currentTheme)}&method=${probabilityMethod}&algorithm=${mazeAlgorithm}&seed=${mazeSeed}&exitProbability=${encodeURIComponent(exitProbability)}`)
        .then(response => response.json())
        .then(data => {
            console.log(`[서버 응답] 미로 데이터 수신 완료`);
            mazeSeed = data.seed || mazeSeed;
            mazeAlgorithm = getValidAlgorithm(data.algorithm || mazeAlgorithm);
            exitProbability = data.exitProbability !== undefined ? data.exitProbability : exitProbability;
            mazeData = data.maze;
            console.log(`[미로 데이터] 크기: ${mazeData.length}x${mazeData[0]?.length}, seed: ${mazeSeed}`);
            const relX = ((playerX % chunkSize) + chunkSize) % chunkSize;
            const relY = ((playerY % chunkSize) + chunkSize) % chunkSize;
            if (mazeData[relY]) {
                ensureEntryPath(mazeData, relX, relY);
            }
            currentChunkFeatures = createChunkFeatures(key, mazeData);
            mazeCache[key] = { maze: mazeData, features: currentChunkFeatures };
            console.log(`[renderMaze 호출] 화면에 미로 그리기 시작`);
            renderMaze();
            updateStatus();
            updateEnvironmentHint();
        })
        .catch(err => console.error('[미로 로드 오류]', err));
}

function renderMaze() {
    mazeElement.innerHTML = '';
    mazeElement.className = `theme-${currentTheme.replace(/\s+/g, '-').toLowerCase()}`;
    mazeElement.style.gridTemplateColumns = `repeat(${chunkSize}, 15px)`;
    mazeElement.style.gridTemplateRows = `repeat(${chunkSize}, 15px)`;
    const relX = ((playerX % chunkSize) + chunkSize) % chunkSize;
    const relY = ((playerY % chunkSize) + chunkSize) % chunkSize;

    for (let i = 0; i < chunkSize; i++) {
        for (let j = 0; j < chunkSize; j++) {
            const cell = document.createElement('div');
            const pos = posKey(i, j);
            cell.classList.add('cell');

            // 실명 모드: 플레이어 위치에서 기본 주변 1칸 표시
            // 업그레이드 레벨에 따라 시야가 추가 확장됨
            const dx = Math.abs(i - relY);
            const dy = Math.abs(j - relX);
            const blindVisionLevel = upgradeConfig.blindVision.currentLevel;
            const isInBlindView = currentMode === 'blind' && (
                (dx <= 1 && dy <= 1) ||
                (blindVisionLevel >= 1 && dx + dy <= 2) ||
                (blindVisionLevel >= 2 && Math.max(dx, dy) <= 2)
            );

            if (i === relY && j === relX) {
                cell.classList.add('player');
                cell.textContent = '●';
            } else if (currentMode === 'blind' && !isInBlindView) {
                // 실명 모드에서 시야 밖은 검은색
                cell.classList.add('empty');
            } else if (currentMode === 'minesweeper' && mazeData[i] && mazeData[i][j] !== themes[currentTheme].exit) {
                cell.classList.add('wall');
            } else if (currentChunkFeatures && currentChunkFeatures.memoryShards.includes(pos)) {
                cell.classList.add('shard');
                cell.textContent = '✦';
                if (shardGlow) {
                    cell.classList.add('shard-glow');
                }
            } else if (currentChunkFeatures && currentChunkFeatures.trapRevealed.includes(pos)) {
                cell.classList.add('trap');
                cell.textContent = '⚠';
            } else if (precisionSense && currentChunkFeatures && currentChunkFeatures.trapZones.some(t => {
                const [tx, ty] = t.pos.split(',').map(Number);
                const distance = Math.abs(tx - i) + Math.abs(ty - j);
                return distance <= 3;
            })) {
                cell.classList.add('trap-detected');
                cell.textContent = '?';
            } else if (currentChunkFeatures && currentChunkFeatures.distortionZones.includes(pos)) {
                cell.classList.add('distortion');
                cell.textContent = '~';
            } else if (currentChunkFeatures && currentChunkFeatures.fogZones.includes(pos)) {
                cell.classList.add('fog');
                cell.textContent = '·';
            } else if (mazeData[i] && mazeData[i][j] === themes[currentTheme].exit) {
                cell.classList.add('exit');
                cell.textContent = getGlitchText();
            } else if (mazeData[i] && mazeData[i][j] === themes[currentTheme].wall) {
                if (currentChunkFeatures && currentChunkFeatures.wallMessages.has(pos)) {
                    cell.classList.add('wall-message');
                    cell.textContent = '';
                    cell.dataset.msg = currentChunkFeatures.wallMessages.get(pos);
                } else {
                    cell.classList.add('wall');
                    if (currentTheme === '괴이한 꿈') {
                        cell.classList.add('dream-wall');
                        const variant = getThemeWallVariant(currentTheme, i, j);
                        const typeClass = getThemeWallTypeClass(currentTheme, i, j);
                        if (typeClass) cell.classList.add(typeClass);
                        cell.textContent = variant;
                    }
                    // 벽 투시
                    if (wallVision) {
                        cell.style.opacity = '0.5';
                    }
                    // 음파 탐지: 주변 벽 표시
                    if (soundDetection && soundDetectionTurns > 0) {
                        const distance = Math.abs(i - relY) + Math.abs(j - relX);
                        if (distance <= 5) {
                            cell.classList.add('sound-detected');
                        }
                    }
                }
            } else {
                cell.classList.add('empty');
                // 방향 감각: 북쪽 표시
                if (directionSense && i === 0 && j === Math.floor(chunkSize / 2)) {
                    cell.textContent = 'N';
                    cell.classList.add('direction-indicator');
                }
                // 기억 맵: 지나온 길 표시
                const chunkX = Math.floor(playerX / chunkSize);
                const chunkY = Math.floor(playerY / chunkSize);
                const absX = chunkX * chunkSize + j;
                const absY = chunkY * chunkSize + i;
                if ((memoryMap || autoMapping) && visitedCells.has(posKey(absX, absY))) {
                    cell.classList.add('visited');
                    cell.textContent = '◆';
                }
            }

            mazeElement.appendChild(cell);
        }
    }
}

function updateStatus() {
    statusElement.textContent = `위치: (${playerX},${playerY}) | HP: ${hp}/${maxHp} | 조각: ${collectedShards}/${requiredShards} | 포인트: ${upgradePoints} | 출구확률: ${Math.round(exitProbability * 100)}% | 테마: ${currentTheme} | 모드: ${getModeLabel(currentMode)} | 출구: ${getMethodLabel(probabilityMethod)}`;
    if (hintElement) {
        hintElement.textContent = currentHint;
    }
}

function getMethodLabel(method) {
    if (method === 'fixed') return '고정 1%';
    if (method === 'weighted') return '중앙 가중';
    if (method === 'always') return '항상 출구';
    return '알 수 없음';
}

function renderEasterMenu() {
    const themeDisplay = document.getElementById('easter-theme-display');
    const modeDisplay = document.getElementById('easter-mode-display');
    const requiredShardsDisplay = document.getElementById('easter-required-shards');
    const collectedShardsDisplay = document.getElementById('easter-collected-shards');
    const upgradePointsDisplay = document.getElementById('easter-upgrade-points');
    const seedDisplay = document.getElementById('easter-maze-seed-display');
    const algorithmDisplay = document.getElementById('easter-algorithm-display');
    const maxHpDisplay = document.getElementById('easter-maxhp-display');
    const exitProbDisplay = document.getElementById('easter-exit-probability-display');
    const themeSelect = document.getElementById('easter-theme-select');
    const algorithmSelect = document.getElementById('easter-algorithm-select');
    const seedInput = document.getElementById('easter-seed-input');
    const maxHpInput = document.getElementById('easter-maxhp-input');
    const exitProbInput = document.getElementById('easter-exit-probability-input');
    const requiredInput = document.getElementById('easter-required-shards-input');
    const numTrapsInput = document.getElementById('easter-num-traps-input');
    const numExitsInput = document.getElementById('easter-num-exits-input');
    const currentUpgradePointsInput = document.getElementById('easter-current-upgrade-points-input');

    if (themeDisplay) themeDisplay.textContent = currentTheme;
    if (modeDisplay) modeDisplay.textContent = getModeLabel(currentMode);
    if (requiredShardsDisplay) requiredShardsDisplay.textContent = requiredShards;
    if (collectedShardsDisplay) collectedShardsDisplay.textContent = collectedShards;
    if (upgradePointsDisplay) upgradePointsDisplay.textContent = upgradePoints;
    if (seedDisplay) seedDisplay.textContent = mazeSeed;
    if (algorithmDisplay) algorithmDisplay.textContent = mazeAlgorithm;
    if (maxHpDisplay) maxHpDisplay.textContent = maxHp;
    if (exitProbDisplay) exitProbDisplay.textContent = `${Math.round(exitProbability * 100)}%`;

    if (themeSelect) {
        themeSelect.innerHTML = themeNames.map((theme) => `<option value="${theme}" ${theme === currentTheme ? 'selected' : ''}>${theme}</option>`).join('');
    }
    if (algorithmSelect) {
        algorithmSelect.innerHTML = mazeAlgorithms.map((algo) => `<option value="${algo.value}" ${algo.value === mazeAlgorithm ? 'selected' : ''}>${algo.label}</option>`).join('');
    }
    if (seedInput) seedInput.value = mazeSeed;
    if (maxHpInput) maxHpInput.value = maxHp;
    if (exitProbInput) exitProbInput.value = (exitProbability * 100).toFixed(1);
    if (requiredInput) requiredInput.value = requiredShards;
    if (numTrapsInput) numTrapsInput.value = numTraps;
    if (numExitsInput) numExitsInput.value = numExits;
    if (currentUpgradePointsInput) currentUpgradePointsInput.value = upgradePoints;
}

function applyEasterSettings() {
    const themeSelect = document.getElementById('easter-theme-select');
    const algorithmSelect = document.getElementById('easter-algorithm-select');
    const seedInput = document.getElementById('easter-seed-input');
    const maxHpInput = document.getElementById('easter-maxhp-input');
    const exitProbInput = document.getElementById('easter-exit-probability-input');
    const requiredInput = document.getElementById('easter-required-shards-input');
    const numTrapsInput = document.getElementById('easter-num-traps-input');
    const numExitsInput = document.getElementById('easter-num-exits-input');
    const currentUpgradePointsInput = document.getElementById('easter-current-upgrade-points-input');

    if (themeSelect) currentTheme = themeSelect.value;
    if (algorithmSelect) mazeAlgorithm = getValidAlgorithm(algorithmSelect.value);
    if (seedInput) mazeSeed = parseInt(seedInput.value, 10) || mazeSeed;
    if (maxHpInput) maxHp = Math.max(1, parseInt(maxHpInput.value, 10) || maxHp);
    if (exitProbInput) {
        const parsed = parseFloat(exitProbInput.value);
        exitProbability = isNaN(parsed) ? exitProbability : Math.min(5, Math.max(0, parsed)) / 100;
    }
    if (requiredInput) requiredShards = Math.max(1, parseInt(requiredInput.value, 10) || requiredShards);
    if (numTrapsInput) numTraps = Math.max(0, parseInt(numTrapsInput.value, 10) || numTraps);
    if (numExitsInput) numExits = Math.max(1, parseInt(numExitsInput.value, 10) || numExits);
    if (currentUpgradePointsInput) upgradePoints = Math.max(0, parseInt(currentUpgradePointsInput.value, 10) || 0);

    if (hp > maxHp) hp = maxHp;
    mazeCache = {};
    currentChunkFeatures = null;
    generateMaze(Math.floor(playerX / chunkSize), Math.floor(playerY / chunkSize));
    updateStatus();
}

function toggleEasterMenu(forceOpen) {
    if (!forceOpen && easterMenuOpen && document.getElementById('probability-menu')) {
        document.getElementById('probability-menu').classList.remove('visible');
    }
    easterMenuOpen = forceOpen === undefined ? !easterMenuOpen : forceOpen;
    menuOpen = easterMenuOpen;
    const overlay = document.getElementById('easter-egg-overlay');
    if (!overlay) return;
    overlay.classList.toggle('active', easterMenuOpen);
    if (easterMenuOpen) {
        renderEasterMenu();
    }
}

function randomizeMazeSeed() {
    mazeSeed = Math.floor(Math.random() * 1000000);
    const seedInput = document.getElementById('easter-seed-input');
    if (seedInput) seedInput.value = mazeSeed;
}

function toggleProbabilityMenu() {
    if (easterMenuOpen) {
        toggleEasterMenu(false);
    }
    menuOpen = !menuOpen;
    const menu = document.getElementById('probability-menu');
    if (menu) {
        menu.classList.toggle('visible', menuOpen);
    }
    if (menuOpen) {
        document.querySelector(`input[name="probability-method"][value="${probabilityMethod}"]`).checked = true;
        renderUpgradeMenu();
    }
}

function handleEasterInput(key) {
    if (key !== easterSequence[easterProgress]) {
        easterProgress = key === easterSequence[0] ? 1 : 0;
        return;
    }
    easterProgress += 1;
    if (easterProgress === easterSequence.length) {
        easterUnlocked = true;
        easterProgress = 0;
        showHint('이스터 에그 시퀀스가 활성화되었습니다. Ctrl+O로 열어보세요.');
    }
}

function setProbabilityMethod(method) {
    probabilityMethod = method;
    updateStatus();
    mazeCache = {};
    generateMaze(Math.floor(playerX / chunkSize), Math.floor(playerY / chunkSize));
}

function movePlayer(dx, dy) {
    // 함정 효과 적용
    if (waterBalloonTurns > 0) {
        // 방향 랜덤 변경
        const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
        const randomDir = dirs[Math.floor(Math.random() * dirs.length)];
        dx = randomDir[0];
        dy = randomDir[1];
    }
    if (slowMoveActive) {
        dx *= 0.5;
        dy *= 0.5;
    }
    if (speedPenaltyActive) {
        dx *= 0.5;
        dy *= 0.5;
    }
    // 속도 증가 적용
    if (speedBoostExploration) {
        dx *= 1.2;
        dy *= 1.2;
    }
    if (speedBoostTurnsLeft > 0) {
        dx *= 1.5;
        dy *= 1.5;
    }

    const newX = playerX + dx;
    const newY = playerY + dy;
    const chunkX = Math.floor(newX / chunkSize);
    const chunkY = Math.floor(newY / chunkSize);
    const relX = ((newX % chunkSize) + chunkSize) % chunkSize;
    const relY = ((newY % chunkSize) + chunkSize) % chunkSize;

    const currentChunkX = Math.floor(playerX / chunkSize);
    const currentChunkY = Math.floor(playerY / chunkSize);
    if (chunkX !== currentChunkX || chunkY !== currentChunkY) {
        generateMaze(chunkX, chunkY);
        playerX = newX;
        playerY = newY;
        return;
    }

    const nextPosKey = posKey(relY, relX);
    const nextCell = mazeData[relY] && mazeData[relY][relX];
    const isWall = nextCell === themes[currentTheme].wall;
    const isSecretWall = currentChunkFeatures && currentChunkFeatures.secretZones.includes(nextPosKey);

    if (currentMode === 'minesweeper' && isWall) {
        let damage = Math.max(1, wallCollisionDamage - wallDamageReduction);
        if (shieldActive) {
            damage = Math.floor(damage * 0.5);
            shieldActive = false;
            addMessage('실드 버블: 피해 50% 감소!');
        }
        if (Math.random() < evadeChance / 100) {
            damage = 0;
            addMessage('회피 성공!');
        }
        hp -= damage;
        if (damage > 0) {
            showHint(`벽에 부딪혀 HP-${damage} !`);
            triggerSpecialEvent('medium');
        }
        if (hp <= 0) {
            handleGameOver();
            return;
        }
        consecutiveMoves = 0;  // 벽에 부딪히면 연속 이동 리셋
        updateStatus();
        return;
    }

    if (isWall && isSecretWall) {
        mazeData[relY][relX] = themes[currentTheme].empty;
        currentChunkFeatures.secretZones = currentChunkFeatures.secretZones.filter((pos) => pos !== nextPosKey);
        showHint('숨겨진 통로가 드러났다.');
    }

    if (mazeData[relY] && mazeData[relY][relX] !== themes[currentTheme].wall) {
        playerX = newX;
        playerY = newY;
        visitedCells.add(posKey(playerX, playerY));
        totalMoves++;
        consecutiveMoves++;

        // 이동 거리 보너스: 100칸마다 1포인트
        if (totalMoves % 100 === 0) {
            upgradePoints += 1;
            showHint('이동 보너스: 업그레이드 포인트 +1');
            renderUpgradeMenu();
        }

        // 연속 이동 보너스: 50연속마다 1포인트
        if (consecutiveMoves % 50 === 0) {
            upgradePoints += 1;
            showHint('연속 이동 보너스: 업그레이드 포인트 +1');
            renderUpgradeMenu();
        }

        // 랜덤 이벤트: 1% 확률로 1포인트
        if (Math.random() < 0.01) {
            upgradePoints += 1;
            showHint('행운의 이벤트: 업그레이드 포인트 +1');
            renderUpgradeMenu();
        }

        if (Math.random() < 0.015) {
            triggerJumpScare();
        }

        const currentPos = posKey(relY, relX);
        if (currentChunkFeatures && currentChunkFeatures.memoryShards.includes(currentPos)) {
            collectedShards += 1;
            upgradePoints += 1;
            currentChunkFeatures.memoryShards = currentChunkFeatures.memoryShards.filter((pos) => pos !== currentPos);
            showHint('기억 조각을 한 조각 발견했다. 업그레이드 포인트 +1');
            triggerSpecialEvent('medium');
        }

        const trap = currentChunkFeatures && currentChunkFeatures.trapZones.find(t => t.pos === currentPos);
        if (trap) {
            triggerTrap(trap.type);
            currentChunkFeatures.trapZones = currentChunkFeatures.trapZones.filter(t => t.pos !== currentPos);
            currentChunkFeatures.trapRevealed.push(currentPos);
            renderMaze();  // 함정 제거 표시
        }

        if (currentChunkFeatures && currentChunkFeatures.distortionZones.includes(currentPos) && distortionTurns === 0) {
            distortionTurns = 18;
            showHint('공간이 비현실적으로 뒤틀린다.');
            triggerSpecialEvent('high');
        }

        if (currentChunkFeatures && currentChunkFeatures.fogZones.includes(currentPos)) {
            showHint('안개가 드리워진다.');
            document.body.classList.add('in-fog');
            triggerSpecialEvent('medium');
        } else {
            document.body.classList.remove('in-fog');
        }

        // 화살표 함정 체크
        if (arrowTurns > 0) {
            const direction = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : dy < 0 ? 'up' : null;
            if (direction && direction !== arrowDirection) {
                hp -= 10;
                addMessage('화살표 방향을 어겼습니다! HP -10');
                triggerSpecialEvent('high');
                if (hp <= 0) {
                    handleGameOver();
                    return;
                }
            }
        }

        // 어둠 저항 이동 카운트
        darknessResistanceMoves++;
        if (darknessResistance > 0 && darknessResistanceMoves >= 5) {
            darknessResistance = 0;
            addMessage('어둠 저항 효과가 사라졌습니다.');
        }

        // 자동 수집 범위
        if (autoCollectRange > 0) {
            for (let di = -autoCollectRange; di <= autoCollectRange; di++) {
                for (let dj = -autoCollectRange; dj <= autoCollectRange; dj++) {
                    if (di === 0 && dj === 0) continue;
                    const checkX = relX + dj;
                    const checkY = relY + di;
                    if (checkX >= 0 && checkX < chunkSize && checkY >= 0 && checkY < chunkSize) {
                        const checkPos = posKey(checkY, checkX);
                        if (currentChunkFeatures.memoryShards.includes(checkPos)) {
                            collectedShards += 1;
                            upgradePoints += 1;
                            currentChunkFeatures.memoryShards = currentChunkFeatures.memoryShards.filter(p => p !== checkPos);
                            addMessage('자동 수집: 기억 조각 발견!');
                            triggerSpecialEvent('medium');
                        }
                    }
                }
            }
        }

        if (mazeData[relY][relX] === themes[currentTheme].exit) {
            if (collectedShards < requiredShards) {
                showHint(`기억 조각 ${requiredShards}개를 모두 모아야 탈출할 수 있다.`);
                triggerSpecialEvent('high');
                return;
            }
            const currentIndex = themeNames.indexOf(currentTheme);
            if (currentIndex < themeNames.length - 1) {
                currentTheme = themeNames[currentIndex + 1];
                collectedShards = 0;
                playerX = 0;
                playerY = 0;
                mazeCache = {};
                generateMaze(0, 0);
                themesCleared++;
                upgradePoints += 5;
                showHint(`다음 차원으로 이동: ${currentTheme} | 테마 클리어 보너스: 업그레이드 포인트 +5`);
                renderUpgradeMenu();
            } else {
                showHint('모든 차원을 통과했습니다! 게임 클리어!');
                themesCleared++;
                upgradePoints += 10;  // 게임 클리어 보너스
                showHint('게임 클리어 보너스: 업그레이드 포인트 +10');
                renderUpgradeMenu();
                // 게임 리셋
                hp = maxHp;
                collectedShards = 0;
                distortionTurns = 0;
                playerX = 0;
                playerY = 0;
                currentTheme = '어두운 숲';
                mazeCache = {};
                currentChunkFeatures = null;
                document.body.classList.remove('in-fog');
                generateMaze(0, 0);
                updateStatus();
            }
            return;
        }

        renderMaze();
        updateStatus();
        updateEnvironmentHint();

        if (distortionTurns > 0) {
            distortionTurns -= 1;
            if (distortionTurns === 0) {
                showHint('공간이 다시 조금 안정된다.');
            }
        }
    }
}

function gameLoop() {
    if (!menuOpen) {
        let dx = 0, dy = 0;
        if (pressedKeys['w'] || pressedKeys['W'] || pressedKeys['ArrowUp']) dy = -1;
        if (pressedKeys['s'] || pressedKeys['S'] || pressedKeys['ArrowDown']) dy = 1;
        if (pressedKeys['a'] || pressedKeys['A'] || pressedKeys['ArrowLeft']) dx = -1;
        if (pressedKeys['d'] || pressedKeys['D'] || pressedKeys['ArrowRight']) dx = 1;
        if (dx !== 0 || dy !== 0) {
            console.log(`[움직임] 방향: (${dx}, ${dy}), 위치: (${playerX}, ${playerY}) → (${playerX + dx}, ${playerY + dy})`);
            if (distortionTurns > 0) {
                dx = -dx;
                dy = -dy;
            }
            movePlayer(dx, dy);
        }
    }
    
    // 함정 효과 처리
    if (waterBalloonTurns > 0) {
        waterBalloonTurns--;
        if (waterBalloonTurns === 0) {
            addMessage('물풍선 효과가 사라졌습니다.');
        }
    }
    if (arrowTurns > 0) {
        arrowTurns--;
        if (arrowTurns === 0) {
            arrowDirection = null;
            addMessage('화살표 함정 효과가 사라졌습니다.');
        }
    }
    if (screenFlashTurns > 0) {
        screenFlashTurns--;
        document.body.classList.add('flash');
        setTimeout(() => document.body.classList.remove('flash'), 300);
        if (screenFlashTurns === 0) {
            addMessage('화면 점멸 효과가 사라졌습니다.');
        }
    }
    // 시간 기반 효과
    const now = Date.now();
    if (wallMoveActive && now > wallMoveEndTime) {
        wallMoveActive = false;
        addMessage('벽 움직임 효과가 사라졌습니다.');
    }
    if (shapeChangeActive && now > shapeChangeEndTime) {
        shapeChangeActive = false;
        addMessage('모양 변경 효과가 사라졌습니다.');
    }
    if (wallRotateActive && now > wallRotateEndTime) {
        wallRotateActive = false;
        addMessage('벽 회전 효과가 사라졌습니다.');
    }
    if (colorChangeActive && now > colorChangeEndTime) {
        colorChangeActive = false;
        addMessage('색깔 변경 효과가 사라졌습니다.');
    }
    if (slowMoveActive && now > slowMoveEndTime) {
        slowMoveActive = false;
        addMessage('느린 움직임 효과가 사라졌습니다.');
    }
    if (speedPenaltyActive && now > speedPenaltyEndTime) {
        speedPenaltyActive = false;
        addMessage('속도 패널티가 사라졌습니다.');
    }
    if (blindPenaltyActive && now > blindPenaltyEndTime) {
        blindPenaltyActive = false;
        addMessage('실명 패널티가 사라졌습니다.');
    }
    // soundDetectionTurns 감소
    if (soundDetectionTurns > 0) {
        soundDetectionTurns--;
        if (soundDetectionTurns === 0) {
            addMessage('음파 탐지 효과가 사라졌습니다.');
        }
    }
    // HP 회복
    if (healthRegenRate > 0) {
        hp = Math.min(maxHp, hp + healthRegenRate / 60);
    }
    if (autoHealRate > 0) {
        hp = Math.min(maxHp, hp + autoHealRate / 60);
    }
    
    // 화면 렌더링 (미로 데이터가 로드되었을 때만)
    if (mazeData && mazeData.length > 0) {
        renderMaze();
        updateStatus();
    } else {
        console.log(`[gameLoop] 미로 데이터 대기 중... mazeData: ${mazeData ? '있음' : '없음'}`);
    }
    
    requestAnimationFrame(gameLoop);
}

function startUnstableLighting() {
    setInterval(() => {
        document.body.classList.add('unstable-lighting');
        setTimeout(() => {
            document.body.classList.remove('unstable-lighting');
        }, 180);
    }, 4200 + Math.random() * 3000);
}

document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        toggleProbabilityMenu();
        return;
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        if (easterUnlocked) {
            toggleEasterMenu();
        } else {
            showHint('숨겨진 시퀀스가 먼저 필요합니다.');
        }
        return;
    }
    if (menuOpen) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        handleEasterInput(e.key);
    }
    pressedKeys[e.key] = true;
});

document.addEventListener('keyup', (e) => {
    pressedKeys[e.key] = false;
});

const menuInputs = document.querySelectorAll('input[name="probability-method"]');
menuInputs.forEach((input) => {
    input.addEventListener('change', (event) => {
        setProbabilityMethod(event.target.value);
    });
});

const closeButton = document.getElementById('close-probability-menu');
if (closeButton) {
    closeButton.addEventListener('click', () => {
        toggleProbabilityMenu();
    });
}

const startButton = document.getElementById('start-game-button');
if (startButton) {
    startButton.addEventListener('click', () => {
        startGame();
    });
}

const upgradeButtons = document.querySelectorAll('#upgrade-list button');
upgradeButtons.forEach((button) => {
    button.addEventListener('click', () => {
        const key = button.dataset.upgrade;
        applyUpgrade(key);
    });
    
    // 우클릭으로 5개 구매
    button.addEventListener('contextmenu', (e) => {
        e.preventDefault(); // 기본 우클릭 메뉴 방지
        const key = button.dataset.upgrade;
        applyUpgradeMultiple(key, 5);
    });
});

const closeEasterButton = document.getElementById('close-easter-menu');
if (closeEasterButton) {
    closeEasterButton.addEventListener('click', () => {
        applyEasterSettings();
        toggleEasterMenu(false);
    });
}

const randomizeSeedButton = document.getElementById('easter-randomize-seed');
if (randomizeSeedButton) {
    randomizeSeedButton.addEventListener('click', () => {
        randomizeMazeSeed();
        renderEasterMenu();
    });
}

renderUpgradeMenu();
console.log('[페이지 로드 완료] 게임 초기화됨. 선택 창이 나타나길 기다리는 중...');
console.log('[선택 창 상태] mode-select-overlay 요소:', document.getElementById('mode-select-overlay') ? '있음' : '없음');
console.log('[선택 창 시작 버튼] start-game-button:', document.getElementById('start-game-button') ? '있음' : '없음');
gameLoop();
startUnstableLighting();

if (messageHistoryBtn) {
    messageHistoryBtn.addEventListener('click', showMessageHistory);
}