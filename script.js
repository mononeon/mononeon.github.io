// Application State 
let n = 3;
let magicArray = [];
let pegStates = { 1: [], 2: [], 3: [] }; 
let generatedMoves = [];
let currentMoveIndex = 0;
let isSolvedAndValid = false;

// Playback State
let isPlaying = false;
let isAnimating = false; 
let animationSpeed = 700;
let playTimeout = null;
let runId = 0; 

// Manual State
let isManualMode = false;
let selectedDiskId = null;

const colors = [
    '#ff7675', '#74b9ff', '#55efc4', '#ffeaa7', '#a29bfe', '#fd79a8', 
    '#00cec9', '#81ecec', '#fab1a0', '#e17055', '#0984e3', '#6c5ce7',
    '#b2bec3', '#ff9ff3', '#1dd1a1'
];

// DOM Elements
const diskCountInput = document.getElementById('diskCount');
const magicInputsContainer = document.getElementById('magicInputsContainer');
const speedControl = document.getElementById('speedControl');
const disksLayer = document.getElementById('disks-layer');
const statusDisplay = document.getElementById('statusDisplay');
const bracket = document.getElementById('dimension-arrow');

const rowMove = document.getElementById('row-move');
const moveInput = document.getElementById('moveInput');
const lblTotalMoves = document.getElementById('lblTotalMoves');
const lblDisk = document.getElementById('lblDisk');
const lblPath = document.getElementById('lblPath');

const playBtn = document.getElementById('playBtn');
const stepFwdBtn = document.getElementById('stepFwdBtn');
const stepBackBtn = document.getElementById('stepBackBtn');
const resetBtn = document.getElementById('resetBtn');
const modeBtn = document.getElementById('modeBtn');

function init() {
    buildMagicInputs();
    resetBoard();
    
    diskCountInput.addEventListener('input', (e) => {
        n = parseInt(e.target.value);
        document.getElementById('diskCountDisplay').innerText = n;
        buildMagicInputs();
        resetBoard();
    });

    speedControl.addEventListener('input', (e) => animationSpeed = parseInt(e.target.value));

    playBtn.addEventListener('click', togglePlay);
    stepFwdBtn.addEventListener('click', () => executeStep(true));
    stepBackBtn.addEventListener('click', () => executeStep(false));
    resetBtn.addEventListener('click', resetBoard);
    modeBtn.addEventListener('click', toggleMode);

    moveInput.addEventListener('change', (e) => {
        if (isManualMode) return;
        let target = parseInt(e.target.value);
        if (isNaN(target) || target < 0) target = 0;
        if (target > generatedMoves.length) target = generatedMoves.length;
        jumpToMove(target);
    });

    window.addEventListener('resize', () => {
        if (!isAnimating) updateVisualPositions(true);
    });

    document.querySelectorAll('.peg-zone').forEach(zone => {
        zone.addEventListener('click', () => handlePegClick(parseInt(zone.dataset.peg)));
    });
}

function buildMagicInputs() {
    magicInputsContainer.innerHTML = '';
    for (let i = 1; i <= n; i++) {
        const row = document.createElement('div');
        row.className = 'magic-row';
        row.innerHTML = `<label>Disk ${i} (Size ${i}):</label><input type="number" id="magic-${i}" min="0" max="${i-1}" value="0">`;
        
        const input = row.querySelector('input');
        input.addEventListener('input', (e) => {
            let val = parseInt(e.target.value);
            if (val > i - 1) e.target.value = i - 1;
            if (val < 0) e.target.value = 0;
            resetBoard();
        }); 
        magicInputsContainer.appendChild(row);
    }
}

function getMagicArray() {
    let a = [0]; 
    for (let i = 1; i <= n; i++) {
        const val = parseInt(document.getElementById(`magic-${i}`).value);
        a.push(isNaN(val) ? 0 : Math.max(0, val)); 
    }
    return a;
}

function generateMoves() {
    generatedMoves = [];
    magicArray = getMagicArray(); 
    
    let s = Array(n + 1).fill(1); 
    let d = Array(n + 1).fill(3); 

    const solve = (m) => {
        if (m === 0) return;
        if (s[m] === d[m]) { solve(m - 1); return; }

        let save = [...d];
        let aux = 6 - s[m] - d[m];
        let k = m - 1 - magicArray[m];

        for (let i = 1; i <= k; i++) d[i] = aux;
        for (let i = k + 1; i < m; i++) d[i] = s[m];

        solve(m - 1);
        generatedMoves.push({ disk: m, from: s[m], to: d[m] });
        s[m] = d[m];
        for (let i = 1; i < m; i++) d[i] = save[i];
        solve(m - 1);
    };

    solve(n);
    isSolvedAndValid = true;
    lblTotalMoves.innerText = generatedMoves.length;
    moveInput.max = generatedMoves.length;
    return true;
}

function resetBoard() {
    runId++; 
    isPlaying = false;
    isAnimating = false;
    clearTimeout(playTimeout);
    playBtn.innerText = "Play";
    isSolvedAndValid = false;
    currentMoveIndex = 0;
    bracket.style.display = 'none';
    selectedDiskId = null;
    
    statusDisplay.innerHTML = isManualMode ? "Manual Mode. Click a green disk." : "Ready. Press Play or Step.";
    statusDisplay.className = "status-bar";

    pegStates = { 1: [], 2: [], 3: [] };
    for (let i = n; i >= 1; i--) pegStates[1].push(i); 

    disksLayer.innerHTML = '';
    const minW = 12; 
    const maxW = 28; 

    for (let i = 1; i <= n; i++) {
        const disk = document.createElement('div');
        disk.className = 'disk';
        disk.id = `disk-${i}`;
        disk.innerText = i;
        disk.style.backgroundColor = colors[(i - 1) % colors.length];
        disk.style.zIndex = 100 - i;
        
        const widthPct = n === 1 ? 20 : minW + ((i - 1) / (n - 1)) * (maxW - minW);
        disk.style.width = `${widthPct}%`;
        disk.style.transition = `transform 0s`;
        
        disk.addEventListener('click', (e) => {
            if (isManualMode) {
                e.stopPropagation(); 
                handleDiskClick(i);
            }
        });

        disksLayer.appendChild(disk);
    }

    if (!isManualMode) {
        generateMoves();
    } else {
        magicArray = getMagicArray();
    }

    requestAnimationFrame(() => {
        updateVisualPositions(true);
        updateLHS(null);
        updateUI();
    });
}

function jumpToMove(targetIndex) {
    if (isAnimating || isPlaying) {
        isPlaying = false;
        isAnimating = false;
        runId++; 
        clearTimeout(playTimeout);
        playBtn.innerText = "Play";
        bracket.style.display = 'none';
    }

    pegStates = { 1: [], 2: [], 3: [] };
    for (let i = n; i >= 1; i--) pegStates[1].push(i);

    for (let i = 0; i < targetIndex; i++) {
        const move = generatedMoves[i];
        pegStates[move.from] = pegStates[move.from].filter(d => d !== move.disk);
        pegStates[move.to].push(move.disk);
        pegStates[move.to].sort((a, b) => b - a); 
    }

    currentMoveIndex = targetIndex;
    updateVisualPositions(true); 
    updateLHS(targetIndex > 0 ? generatedMoves[targetIndex - 1] : null, true);
    updateUI();
}

function toggleMode() {
    isManualMode = !isManualMode;
    modeBtn.innerText = isManualMode ? "Mode: Manual" : "Mode: Auto Play";
    resetBoard();
}

function handleDiskClick(diskId) {
    const diskEl = document.getElementById(`disk-${diskId}`);
    if (!diskEl.classList.contains('movable')) return;

    if (selectedDiskId) {
        document.getElementById(`disk-${selectedDiskId}`).classList.remove('selected-disk');
    }

    if (selectedDiskId === diskId) {
        selectedDiskId = null;
        statusDisplay.innerHTML = "Deselected.";
        return;
    }

    selectedDiskId = diskId;
    diskEl.classList.add('selected-disk');
    statusDisplay.innerHTML = `Disk ${diskId} selected. Click a peg to place it.`;
}

function handlePegClick(targetPeg) {
    if (!isManualMode || !selectedDiskId) return;

    const sourcePeg = Object.keys(pegStates).find(peg => pegStates[peg].includes(selectedDiskId));
    if (parseInt(sourcePeg) === targetPeg) {
        document.getElementById(`disk-${selectedDiskId}`).classList.remove('selected-disk');
        selectedDiskId = null;
        statusDisplay.innerHTML = "Move cancelled.";
        return;
    }

    const targetStack = pegStates[targetPeg];
    if (targetStack.length > 0) {
        const topDisk = targetStack[targetStack.length - 1];
        if (selectedDiskId > topDisk) {
            statusDisplay.innerHTML = `Invalid! Cannot place Disk ${selectedDiskId} on Disk ${topDisk}.`;
            return;
        }
    }

    pegStates[sourcePeg] = pegStates[sourcePeg].filter(d => d !== selectedDiskId);
    pegStates[targetPeg].push(selectedDiskId);
    pegStates[targetPeg].sort((a, b) => b - a);
    
    const manualMove = { disk: selectedDiskId, from: parseInt(sourcePeg), to: targetPeg };
    
    document.getElementById(`disk-${selectedDiskId}`).classList.remove('selected-disk');
    selectedDiskId = null;
    
    updateVisualPositions(false); 
    updateLHS(manualMove, true); 
    updateUI();
    statusDisplay.innerHTML = "Move successful.";
}

function refreshMovableDisks() {
    document.querySelectorAll('.disk').forEach(el => {
        el.classList.remove('movable', 'selected-disk');
    });

    if (!isManualMode) return;

    for (let peg = 1; peg <= 3; peg++) {
        const stack = pegStates[peg];
        for (let i = 0; i < stack.length; i++) {
            const diskId = stack[i];
            const requiredOnTop = magicArray[diskId];
            const actualOnTop = (stack.length - 1) - i; 

            if (actualOnTop === requiredOnTop) {
                document.getElementById(`disk-${diskId}`).classList.add('movable');
            }
        }
    }
}

const delay = ms => new Promise(res => setTimeout(res, ms));

function getDiskCoords(peg, level) {
    const board = document.getElementById('board');
    const boardHeight = board.clientHeight;
    const pegZoneWidth = board.clientWidth / 3;
    
    const physicalHeight = Math.min(35, Math.floor((boardHeight - 20) / n)); 
    const x = ((peg - 1) * pegZoneWidth) + (pegZoneWidth / 2);
    const y = boardHeight - (level * physicalHeight) - physicalHeight;
    
    return { x, y, h: physicalHeight, pw: pegZoneWidth };
}

async function showDimensionBracket(diskId, peg, requiredDisks, currentRun) {
    const diskLevel = pegStates[peg].indexOf(diskId);
    const diskCoords = getDiskCoords(peg, diskLevel);
    
    let bracketX, arrowTop, arrowBottom;

    if (requiredDisks === 0) {
        bracketX = diskCoords.x + (diskCoords.pw * 0.35);
        arrowBottom = diskCoords.y;
        arrowTop = arrowBottom - 25;
    } else {
        const topReqCoords = getDiskCoords(peg, diskLevel + requiredDisks);
        const bottomReqCoords = getDiskCoords(peg, diskLevel + 1);
        bracketX = topReqCoords.x + (topReqCoords.pw * 0.35); 
        arrowTop = topReqCoords.y;
        arrowBottom = bottomReqCoords.y + bottomReqCoords.h;
    }
    
    bracket.style.left = `${bracketX}px`;
    bracket.style.top = `${arrowTop}px`;
    bracket.style.height = `${arrowBottom - arrowTop}px`;
    
    document.getElementById('dim-text').innerText = `a = ${requiredDisks}`;
    bracket.style.display = 'block';
    
    await delay(animationSpeed * 0.8);
    if (runId !== currentRun) return; 
    
    bracket.style.display = 'none';
}

async function animateDisk(diskId, fromPeg, startIndex, toPeg, targetIndex, currentRun) {
    const diskEl = document.getElementById(`disk-${diskId}`);
    if (!diskEl) return;
    
    const originalZ = diskEl.style.zIndex;
    diskEl.style.zIndex = 200;
    
    const startC = getDiskCoords(fromPeg, startIndex);
    const targetC = getDiskCoords(toPeg, targetIndex);
    
    const clearanceY = 10; 
    const stepTime = animationSpeed / 3;
    
    diskEl.style.transition = `transform ${stepTime}ms linear`;
    
    diskEl.style.transform = `translate(calc(${startC.x}px - 50%), ${clearanceY}px)`;
    await delay(stepTime);
    if (runId !== currentRun) return; 
    
    diskEl.style.transform = `translate(calc(${targetC.x}px - 50%), ${clearanceY}px)`;
    await delay(stepTime);
    if (runId !== currentRun) return;
    
    diskEl.style.transform = `translate(calc(${targetC.x}px - 50%), ${targetC.y}px)`;
    await delay(stepTime);
    if (runId !== currentRun) return;
    
    diskEl.style.zIndex = originalZ; 
}

async function executeStep(isForward) {
    if (isAnimating || isManualMode) return;
    isAnimating = true;
    const currentRun = runId;

    if (!isSolvedAndValid && !generateMoves()) {
        isAnimating = false;
        return; 
    }

    let moveIndex = isForward ? currentMoveIndex : currentMoveIndex - 1;
    if (moveIndex < 0 || moveIndex >= generatedMoves.length) {
        isAnimating = false;
        return;
    }

    const move = generatedMoves[moveIndex];
    let fromPeg = isForward ? move.from : move.to;
    let toPeg = isForward ? move.to : move.from;
    let diskId = move.disk;

    updateLHS(move, isForward);
    
    let requiredDisks = magicArray[diskId];
    if (isForward) {
        let topDisks = [];
        if (requiredDisks > 0) {
            topDisks = pegStates[fromPeg].slice(pegStates[fromPeg].length - requiredDisks);
            topDisks.forEach(id => document.getElementById(`disk-${id}`).classList.add('glow'));
        }
        
        await showDimensionBracket(diskId, fromPeg, requiredDisks, currentRun);
        if (runId !== currentRun) return; 
        
        if (requiredDisks > 0) {
            topDisks.forEach(id => document.getElementById(`disk-${id}`).classList.remove('glow'));
        }
    }

    let startIndex = pegStates[fromPeg].indexOf(diskId);

    pegStates[fromPeg] = pegStates[fromPeg].filter(d => d !== diskId);
    pegStates[toPeg].push(diskId);
    pegStates[toPeg].sort((a, b) => b - a); 

    let targetIndex = pegStates[toPeg].indexOf(diskId);

    updateVisualPositions(false, diskId);

    await animateDisk(diskId, fromPeg, startIndex, toPeg, targetIndex, currentRun);
    if (runId !== currentRun) return;

    if (isForward) currentMoveIndex++;
    else currentMoveIndex--;

    isAnimating = false;
    updateUI();
}

async function playLoop() {
    if (!isPlaying) return;
    
    if (currentMoveIndex < generatedMoves.length) {
        if (!isAnimating) await executeStep(true);
        else await delay(50);
        
        if (isPlaying) playTimeout = setTimeout(playLoop, 50); 
    } else {
        isPlaying = false;
        playBtn.innerText = "Play";
        updateUI();
    }
}

function togglePlay() {
    if (isManualMode) return;
    isPlaying = !isPlaying;
    playBtn.innerText = isPlaying ? "Pause" : "Play";
    
    if (isPlaying) {
        if (!isSolvedAndValid && !generateMoves()) {
            isPlaying = false;
            playBtn.innerText = "Play";
            return;
        }
        if (currentMoveIndex >= generatedMoves.length) {
            resetBoard();
            setTimeout(togglePlay, 100); 
            return;
        }
        playLoop();
    } else {
        clearTimeout(playTimeout);
    }
    updateUI();
}

function updateVisualPositions(instant = false, excludeDiskId = null) {
    for (let peg = 1; peg <= 3; peg++) {
        for (let level = 0; level < pegStates[peg].length; level++) {
            const diskId = pegStates[peg][level];
            if (diskId === excludeDiskId) continue;

            const diskEl = document.getElementById(`disk-${diskId}`);
            if (!diskEl) continue;
            
            const coords = getDiskCoords(peg, level);
            diskEl.style.height = `${coords.h}px`;
            
            if (instant) diskEl.style.transition = `transform 0s`;
            else diskEl.style.transition = `transform ${animationSpeed / 3}ms linear`;
            
            diskEl.style.transform = `translate(calc(${coords.x}px - 50%), ${coords.y}px)`;
        }
    }
}

function updateLHS(move, isForward = true) {
    if (!move) {
        if (!isManualMode) moveInput.value = 0;
        lblDisk.innerText = `-`;
        lblPath.innerText = `- ➔ -`;
        return;
    }
    
    if (!isManualMode) {
        moveInput.value = isForward ? currentMoveIndex + 1 : currentMoveIndex;
    }
    lblDisk.innerText = `${move.disk}`;
    lblPath.innerText = isForward ? `Peg ${move.from} ➔ Peg ${move.to}` : `Peg ${move.to} ➔ Peg ${move.from}`;
}

function updateUI() {
    if (isManualMode) {
        rowMove.style.display = 'none'; 
        stepBackBtn.disabled = true;
        stepFwdBtn.disabled = true;
        playBtn.disabled = true;
        moveInput.disabled = true;
        document.querySelectorAll('.peg-zone').forEach(z => z.classList.add('manual-active'));
        refreshMovableDisks();
    } else {
        rowMove.style.display = 'flex'; 
        stepBackBtn.disabled = isPlaying || currentMoveIndex === 0 || isAnimating;
        stepFwdBtn.disabled = isPlaying || (isSolvedAndValid && currentMoveIndex >= generatedMoves.length) || isAnimating;
        playBtn.disabled = false;
        moveInput.disabled = isPlaying;
        document.querySelectorAll('.peg-zone').forEach(z => z.classList.remove('manual-active'));
        refreshMovableDisks(); 
        
        moveInput.value = currentMoveIndex;
        if (isSolvedAndValid) {
            statusDisplay.innerHTML = currentMoveIndex === generatedMoves.length ? "<strong>Solved!</strong>" : "Solving...";
        }
    }
}

init();