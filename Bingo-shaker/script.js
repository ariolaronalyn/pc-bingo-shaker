// Basic anti-debugging protection
(function() {
  // Disable right-click
  document.addEventListener('contextmenu', e => e.preventDefault());
  
  // Disable common keyboard shortcuts for developer tools
  document.addEventListener('keydown', e => {
    if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && e.key === 'I') || 
        (e.ctrlKey && e.shiftKey && e.key === 'J') || (e.ctrlKey && e.key === 'U')) {
      e.preventDefault();
    }
  });
  
  // Detect debugger
  const detectDebugger = () => {
    const start = Date.now();
    debugger;
    if (Date.now() - start > 100) {
      document.body.innerHTML = '<h1>Debugging detected</h1>';
    }
  };
  setInterval(detectDebugger, 1000);
})();

// Zoom functionality
let currentZoom = 100;

function zoomIn() {
  if (currentZoom < 200) {
    currentZoom += 10;
    applyZoom();
  }
}

function zoomOut() {
  if (currentZoom > 30) {
    currentZoom -= 10;
    applyZoom();
  }
}

function resetZoom() {
  currentZoom = 100;
  applyZoom();
}

function applyZoom() {
  document.body.style.zoom = currentZoom + '%';
  document.getElementById('zoomLevel').textContent = currentZoom + '%';
}

// Initialize or reset the ball pool
let remaining = [];
let called = [];
let drawnBall = null;

function initializeGame() {
  const savedRemaining = localStorage.getItem('bingoRemaining');
  const savedCalled = localStorage.getItem('bingoCalled');
  
  if (savedRemaining && savedCalled) {
    remaining = JSON.parse(savedRemaining);
    called = JSON.parse(savedCalled);
  } else {
    resetGame();
  }
  
  updateUI();
}

function resetGame() {
  remaining = Array.from({length: 72}, (_, i) => i + 1);
  called = [];
  shuffleArray(remaining);
  drawnBall = null;
  
  localStorage.setItem('bingoRemaining', JSON.stringify(remaining));
  localStorage.setItem('bingoCalled', JSON.stringify(called));
  
  updateUI();
}

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

function drawBall() {
  if (remaining.length === 0) return;
  
  drawnBall = remaining.pop();
  called.unshift(drawnBall);
  
  localStorage.setItem('bingoRemaining', JSON.stringify(remaining));
  localStorage.setItem('bingoCalled', JSON.stringify(called));
  
  // Speak the drawn number
  speakNumber(drawnBall);
  
  updateUI();
}

function speakNumber(number) {
  // Play drum roll first
  playDrumRoll(() => {
    // Then speak the number
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(number.toString());
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 1;
      speechSynthesis.speak(utterance);
    }
  });
}

function playDrumRoll(callback) {
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  
  // Create a drum roll effect using multiple rapid hits
  const hits = 8;
  const hitInterval = 80; // milliseconds between hits
  let hitCount = 0;
  
  function playHit() {
    if (hitCount >= hits) {
      audioContext.close();
      if (callback) callback();
      return;
    }
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Drum-like sound
    oscillator.frequency.setValueAtTime(150 - (hitCount * 10), audioContext.currentTime);
    oscillator.type = 'triangle';
    
    // Envelope for drum hit
    gainNode.gain.setValueAtTime(0.5, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
    
    hitCount++;
    setTimeout(playHit, hitInterval);
  }
  
  playHit();
}

// Map number to column letter
function getColumn(n) {
  const ranges = {
    'P': [1, 4],
    'E': [5, 8],
    'R': [9, 12],
    'S': [13, 16],
    'O': [17, 20],
    'N': [21, 24],
    'A': [25, 28],
    'L': [29, 32],
    'C': [33, 36],
    'O2': [37, 40],
    'L2': [41, 44],
    'L3': [45, 48],
    'E2': [49, 52],
    'C2': [53, 56],
    'T': [57, 60],
    'I': [61, 64],
    'O3': [65, 68],
    'N2': [69, 72]
  };
  
  for (const key in ranges) {
    const [lo, hi] = ranges[key];
    if (n >= lo && n <= hi) {
      return key.charAt(0);
    }
  }
  return '?';
}

function updateUI() {
  const totalLeft = remaining.length;
  
  // Update stats
  document.getElementById('remainingChip').textContent = `🎱 Remaining: ${totalLeft} / 72`;
  document.getElementById('calledChip').textContent = `✅ Called: ${called.length}`;
  document.getElementById('allDrawnChip').style.display = totalLeft === 0 ? 'block' : 'none';
  document.getElementById('drawBtn').disabled = totalLeft === 0;
  
  // Update current ball
  updateBallStage();
  
  // Update board
  updateBoard();
  
  // Update recent calls
  updateRecentCalls();
}

function updateBallStage() {
  const ballStage = document.getElementById('ballStage');
  
  if (drawnBall !== null) {
    ballStage.innerHTML = `
      <div class="ball-ring" key="${drawnBall}">
        <div class="ball-num">${drawnBall}</div>
      </div>
    `;
  } else if (called.length > 0) {
    ballStage.innerHTML = `
      <div class="ball-ring">
        <div class="ball-num">${called[0]}</div>
      </div>
    `;
  } else {
    ballStage.innerHTML = `
      <div class="ball-empty">
        <div class="heart">♥</div>
        <div>Press Draw!</div>
      </div>
    `;
  }
}

function updateBoard() {
  // Update header
  const header = document.getElementById('boardHeader');
  header.innerHTML = '';
  const letters = 'PERSONALCOLLECTION'.split('');
  letters.forEach(letter => {
    const div = document.createElement('div');
    div.textContent = letter;
    header.appendChild(div);
  });
  
  // Update grid
  const grid = document.getElementById('boardGrid');
  grid.innerHTML = '';
  
  const colRanges = [
    [1,4],[5,8],[9,12],[13,16],[17,20],
    [21,24],[25,28],[29,32],[33,36],[37,40],[41,44],
    [45,48],[49,52],[53,56],[57,60],[61,64],[65,68],[69,72]
  ];
  
  let maxRows = 0;
  colRanges.forEach(([lo, hi]) => {
    maxRows = Math.max(maxRows, hi - lo + 1);
  });
  
  for (let row = 0; row < maxRows; row++) {
    for (const [lo, hi] of colRanges) {
      const n = lo + row;
      const cell = document.createElement('div');
      
      if (n > hi) {
        cell.className = 'board-cell';
      } else {
        const isHit = called.includes(n);
        cell.className = isHit ? 'board-cell hit' : 'board-cell';
        cell.textContent = n;
      }
      
      grid.appendChild(cell);
    }
  }
}

function updateRecentCalls() {
  const recentLabel = document.getElementById('recentLabel');
  const recentRow = document.getElementById('recentRow');
  
  if (called.length === 0) {
    recentLabel.style.display = 'none';
    recentRow.innerHTML = '';
    return;
  }
  
  recentLabel.style.display = 'block';
  recentRow.innerHTML = '';
  
  const recentBalls = called.slice(0, 20);
  recentBalls.forEach(b => {
    const miniBall = document.createElement('div');
    miniBall.className = 'mini-ball';
    miniBall.innerHTML = `<span>${b}</span>`;
    recentRow.appendChild(miniBall);
  });
}

// Generate floating hearts
function generateHearts() {
  const heartsBg = document.getElementById('heartsBg');
  const positions = [5,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95];
  const durations = [6,8,10,12,7,9,11,13,5,14,8,6,9,11,7,10,8,12,9];
  
  positions.forEach((p, i) => {
    const d = durations[i % durations.length];
    const delay = (i * 1.3) % 10;
    
    const span = document.createElement('span');
    span.textContent = '♥';
    span.style.left = p + '%';
    span.style.animationDuration = d + 's';
    span.style.animationDelay = '-' + delay + 's';
    heartsBg.appendChild(span);
  });
}

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
  generateHearts();
  initializeGame();
});
