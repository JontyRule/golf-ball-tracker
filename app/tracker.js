// Golf Ball Tracker - PWA Edition
let cv = null;
let video = null;
let canvas = null;
let overlay = null;
let ctx = null;
let overlayCtx = null;
let stream = null;

// Game state
const game = {
    cameraActive: false,
    roiPoints: [],
    roiComplete: false,
    roiMask: null,
    targetPosition: null,
    ballPositions: [],
    currentSpeed: 0,
    lastPosition: null,
    lastTime: null,
    paused: false,
    calibrationMode: false,
    templateRadius: 20,
    templatePosition: null,
    currentMethod: 0,
    detectionMethods: [
        { name: "Medium White", lower: [0, 0, 150], upper: [180, 50, 255] },
        { name: "Bright White", lower: [0, 0, 180], upper: [180, 80, 255] },
        { name: "Any Bright", lower: [0, 0, 200], upper: [180, 30, 255] }
    ],
    stats: {
        totalPutts: 0,
        hits: 0,
        short: 0,
        long: 0,
        left: 0,
        right: 0,
        bestDistance: Infinity,
        totalDistance: 0
    },
    currentPuttStarted: false,
    startingPosition: null,
    hitRadius: 30,
    maxJumpDistance: 150,
    smoothingWindow: 3,
    recentPositions: [],
    stationaryFrames: 0,
    stationaryThreshold: 30,
    movementThreshold: 3,
    mode: 'idle' // idle, drawROI, setTarget, calibrate, tracking
};

// Initialize app
function init() {
    video = document.getElementById('video');
    canvas = document.getElementById('canvas');
    overlay = document.getElementById('overlay');
    ctx = canvas.getContext('2d');
    overlayCtx = overlay.getContext('2d');

    setupEventListeners();
    checkCompatibility();
    updateStatus('Ready - Click "Start Camera"');
}

// Check browser compatibility
function checkCompatibility() {
    const issues = [];
    
    // Check MediaDevices API
    if (!navigator.mediaDevices) {
        issues.push('⚠️ Camera API not available');
    }
    
    // Check getUserMedia
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        issues.push('⚠️ getUserMedia not supported');
    }
    
    // Check Canvas
    if (!document.createElement('canvas').getContext) {
        issues.push('⚠️ Canvas not supported');
    }
    
    // Check secure context (HTTPS or localhost)
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
        issues.push('⚠️ Not HTTPS - camera may not work!');
    }
    
    if (issues.length > 0) {
        console.warn('Compatibility issues detected:', issues);
        updateStatus('⚠️ ' + issues.join(', '));
        
        // Show warning but don't block
        setTimeout(() => {
            alert('Browser Compatibility Warning\n\n' +
                  issues.join('\n') + '\n\n' +
                  'For best results:\n' +
                  '• Use HTTPS (not HTTP)\n' +
                  '• Use Safari (iOS) or Chrome (Android)\n' +
                  '• Grant camera permissions\n\n' +
                  'You can still try to use the app.');
        }, 1000);
    } else {
        console.log('✅ Browser compatibility check passed');
    }
}

// Setup event listeners
function setupEventListeners() {
    document.getElementById('btn-camera').addEventListener('click', startCamera);
    document.getElementById('btn-roi').addEventListener('click', startDrawROI);
    document.getElementById('btn-calibrate').addEventListener('click', toggleCalibration);
    document.getElementById('btn-target').addEventListener('click', startSetTarget);
    document.getElementById('btn-pause').addEventListener('click', togglePause);
    document.getElementById('btn-restart').addEventListener('click', restartPutt);
    document.getElementById('btn-save').addEventListener('click', saveStats);
    document.getElementById('btn-stats').addEventListener('click', toggleStats);
    document.getElementById('close-stats').addEventListener('click', toggleStats);
    document.getElementById('close-calibration').addEventListener('click', toggleCalibration);
    document.getElementById('btn-reset-stats').addEventListener('click', resetStats);
    document.getElementById('btn-done-calibration').addEventListener('click', doneCalibration);
    
    document.getElementById('radius-slider').addEventListener('input', (e) => {
        game.templateRadius = parseInt(e.target.value);
        document.getElementById('radius-value').textContent = game.templateRadius;
    });
    
    document.getElementById('detection-method').addEventListener('change', (e) => {
        game.currentMethod = parseInt(e.target.value);
        updateStatus(`Detection: ${game.detectionMethods[game.currentMethod].name}`);
    });

    // Touch/Mouse events on canvas
    overlay.addEventListener('touchstart', handleTouch);
    overlay.addEventListener('click', handleClick);
}

// Start camera
async function startCamera() {
    try {
        updateStatus('Starting camera...');
        
        // Check if mediaDevices is supported
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error('Camera API not supported. Please use HTTPS or try a different browser.');
        }
        
        // Try to get camera with preferred settings
        let constraints = {
            video: { 
                facingMode: 'environment',
                width: { ideal: 1920 },
                height: { ideal: 1080 }
            }
        };
        
        try {
            stream = await navigator.mediaDevices.getUserMedia(constraints);
        } catch (err) {
            // Fallback to basic constraints if advanced settings fail
            console.log('Advanced constraints failed, trying basic...');
            constraints = { video: true };
            stream = await navigator.mediaDevices.getUserMedia(constraints);
        }
        
        video.srcObject = stream;
        video.onloadedmetadata = () => {
            video.play();
            setupCanvas();
            game.cameraActive = true;
            updateStatus('Camera active - Draw ROI to start');
            document.getElementById('btn-camera').disabled = true;
            document.getElementById('btn-roi').disabled = false;
            document.getElementById('btn-calibrate').disabled = false;
            startProcessing();
        };
    } catch (err) {
        let errorMsg = 'Camera error: ' + err.message;
        let helpMsg = '';
        
        if (err.name === 'NotAllowedError') {
            helpMsg = ' - Camera permission denied. Please allow camera access in browser settings.';
        } else if (err.name === 'NotFoundError') {
            helpMsg = ' - No camera found. Make sure your device has a camera.';
        } else if (err.name === 'NotSupportedError' || err.message.includes('not supported')) {
            helpMsg = ' - Camera API not supported. Use HTTPS or localhost, and try Chrome/Safari.';
        } else if (err.name === 'NotReadableError') {
            helpMsg = ' - Camera is already in use by another app. Close other apps and try again.';
        }
        
        updateStatus(errorMsg + helpMsg);
        console.error('Camera error details:', err);
        
        // Show error help button
        const errorHelp = document.getElementById('error-help');
        if (errorHelp) {
            errorHelp.classList.remove('hidden');
        }
        
        // Show detailed help
        const shouldShowAlert = confirm('Camera Error\n\n' + errorMsg + '\n\n' + 
              'Solutions:\n' +
              '1. Use HTTPS (http:// won\'t work except localhost)\n' +
              '2. Grant camera permission in browser settings\n' +
              '3. Use Safari on iPhone or Chrome on Android\n' +
              '4. Close other apps using the camera\n' +
              '5. Reload the page and try again\n\n' +
              'Click OK to see detailed help page.');
        
        if (shouldShowAlert) {
            window.location.href = 'help.html?error=' + encodeURIComponent(errorMsg);
        }
    }
}

// Setup canvas
function setupCanvas() {
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    
    canvas.width = videoWidth;
    canvas.height = videoHeight;
    overlay.width = videoWidth;
    overlay.height = videoHeight;
    
    console.log(`Canvas setup: ${videoWidth}x${videoHeight}`);
}

// Start processing loop
function startProcessing() {
    processFrame();
}

// Process each frame
function processFrame() {
    if (!game.cameraActive) return;

    // Draw video frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Detect ball if tracking
    if (game.roiComplete && !game.paused && !game.calibrationMode && cv) {
        detectBall();
    }

    // Draw overlays
    drawOverlay();

    // Continue loop
    requestAnimationFrame(processFrame);
}

// Detect ball using OpenCV
function detectBall() {
    try {
        const src = cv.imread(canvas);
        const hsv = new cv.Mat();
        cv.cvtColor(src, hsv, cv.COLOR_RGBA2RGB);
        cv.cvtColor(hsv, hsv, cv.COLOR_RGB2HSV);

        // Get detection method
        const method = game.detectionMethods[game.currentMethod];
        const lower = new cv.Mat(hsv.rows, hsv.cols, hsv.type(), method.lower);
        const upper = new cv.Mat(hsv.rows, hsv.cols, hsv.type(), method.upper);
        const mask = new cv.Mat();
        
        cv.inRange(hsv, lower, upper, mask);

        // Apply ROI mask if complete
        if (game.roiMask) {
            cv.bitwise_and(mask, game.roiMask, mask);
        }

        // Morphological operations
        const kernel = cv.Mat.ones(3, 3, cv.CV_8U);
        cv.dilate(mask, mask, kernel);
        cv.erode(mask, mask, kernel);

        // Find contours
        const contours = new cv.MatVector();
        const hierarchy = new cv.Mat();
        cv.findContours(mask, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

        let bestCircle = null;
        let bestScore = 0;

        for (let i = 0; i < contours.size(); i++) {
            const cnt = contours.get(i);
            const area = cv.contourArea(cnt);
            
            if (area < 20) continue;

            const perimeter = cv.arcLength(cnt, true);
            if (perimeter === 0) continue;

            const circularity = (4 * Math.PI * area) / (perimeter * perimeter);

            if (circularity > 0.4) {
                const rect = cv.boundingRect(cnt);
                const radius = Math.max(rect.width, rect.height) / 2;
                const x = rect.x + rect.width / 2;
                const y = rect.y + rect.height / 2;

                // Check size range
                const minSize = game.templateRadius * 0.5;
                const maxSize = game.templateRadius * 2.5;
                
                if (radius >= 5 && radius <= 80 && radius >= minSize && radius <= maxSize) {
                    if (isInROI(x, y)) {
                        const score = circularity * area;
                        if (score > bestScore) {
                            bestScore = score;
                            bestCircle = { x: Math.round(x), y: Math.round(y), radius: Math.round(radius) };
                        }
                    }
                }
            }
        }

        // Process detected ball
        if (bestCircle) {
            const pos = { x: bestCircle.x, y: bestCircle.y };
            
            if (isRealisticMovement(pos)) {
                const smoothedPos = smoothPosition(pos);
                updateBallPosition(smoothedPos);
            }
        } else {
            if (game.currentPuttStarted) {
                game.stationaryFrames++;
                if (game.stationaryFrames >= game.stationaryThreshold) {
                    endPutt();
                }
            }
        }

        // Cleanup
        src.delete();
        hsv.delete();
        lower.delete();
        upper.delete();
        mask.delete();
        kernel.delete();
        contours.delete();
        hierarchy.delete();

    } catch (err) {
        console.error('Detection error:', err);
    }
}

// Check if movement is realistic
function isRealisticMovement(newPos) {
    if (!game.lastPosition) return true;
    
    const dx = newPos.x - game.lastPosition.x;
    const dy = newPos.y - game.lastPosition.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    return distance <= game.maxJumpDistance;
}

// Smooth position
function smoothPosition(newPos) {
    game.recentPositions.push(newPos);
    if (game.recentPositions.length > game.smoothingWindow) {
        game.recentPositions.shift();
    }
    
    if (game.recentPositions.length < 2) return newPos;
    
    const avgX = game.recentPositions.reduce((sum, p) => sum + p.x, 0) / game.recentPositions.length;
    const avgY = game.recentPositions.reduce((sum, p) => sum + p.y, 0) / game.recentPositions.length;
    
    return { x: Math.round(avgX), y: Math.round(avgY) };
}

// Update ball position
function updateBallPosition(pos) {
    const currentTime = Date.now();
    
    // Check for movement
    if (game.lastPosition && game.lastTime) {
        const dx = pos.x - game.lastPosition.x;
        const dy = pos.y - game.lastPosition.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const dt = (currentTime - game.lastTime) / 1000;
        
        if (dt > 0) {
            game.currentSpeed = Math.round(distance / dt);
            document.getElementById('data-speed').textContent = game.currentSpeed;
        }
        
        // Auto-start detection
        if (distance > game.movementThreshold) {
            if (!game.currentPuttStarted) {
                startPutt(pos);
            }
            game.stationaryFrames = 0;
        } else {
            game.stationaryFrames++;
            if (game.currentPuttStarted && game.stationaryFrames >= game.stationaryThreshold) {
                endPutt();
            }
        }
    }
    
    game.ballPositions.push(pos);
    if (game.ballPositions.length > 500) {
        game.ballPositions.shift();
    }
    
    game.lastPosition = pos;
    game.lastTime = currentTime;
    
    // Update distance to target
    if (game.targetPosition) {
        const dx = pos.x - game.targetPosition.x;
        const dy = pos.y - game.targetPosition.y;
        const dist = Math.round(Math.sqrt(dx * dx + dy * dy));
        document.getElementById('data-distance').textContent = dist;
    }
}

// Start putt
function startPutt(pos) {
    game.currentPuttStarted = true;
    game.startingPosition = pos;
    updateStatus('🏌️ Putt started!');
    console.log('Putt started:', pos);
}

// End putt
function endPutt() {
    if (!game.currentPuttStarted || !game.targetPosition || game.ballPositions.length === 0) {
        game.currentPuttStarted = false;
        return;
    }
    
    const finalPos = game.ballPositions[game.ballPositions.length - 1];
    game.stats.totalPutts++;
    
    const dx = finalPos.x - game.targetPosition.x;
    const dy = finalPos.y - game.targetPosition.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    game.stats.totalDistance += distance;
    
    if (distance <= game.hitRadius) {
        game.stats.hits++;
        updateStatus('🎯 HIT! Distance: ' + Math.round(distance) + 'px');
    } else {
        // Determine miss direction
        const startDist = Math.sqrt(
            Math.pow(game.targetPosition.x - game.startingPosition.x, 2) +
            Math.pow(game.targetPosition.y - game.startingPosition.y, 2)
        );
        const ballDist = Math.sqrt(
            Math.pow(finalPos.x - game.startingPosition.x, 2) +
            Math.pow(finalPos.y - game.startingPosition.y, 2)
        );
        
        if (ballDist < startDist * 0.9) {
            game.stats.short++;
            updateStatus('❌ MISS SHORT - ' + Math.round(distance) + 'px');
        } else if (ballDist > startDist * 1.1) {
            game.stats.long++;
            updateStatus('❌ MISS LONG - ' + Math.round(distance) + 'px');
        } else {
            if (dx < 0) {
                game.stats.left++;
                updateStatus('❌ MISS LEFT - ' + Math.round(distance) + 'px');
            } else {
                game.stats.right++;
                updateStatus('❌ MISS RIGHT - ' + Math.round(distance) + 'px');
            }
        }
    }
    
    if (distance < game.stats.bestDistance) {
        game.stats.bestDistance = distance;
    }
    
    game.currentPuttStarted = false;
    updateStatsDisplay();
}

// Draw overlay
function drawOverlay() {
    overlayCtx.clearRect(0, 0, overlay.width, overlay.height);
    
    // Draw ROI
    if (game.roiPoints.length > 0) {
        overlayCtx.beginPath();
        overlayCtx.strokeStyle = game.roiComplete ? '#00ff00' : '#00ffff';
        overlayCtx.lineWidth = 2;
        
        overlayCtx.moveTo(game.roiPoints[0].x, game.roiPoints[0].y);
        for (let i = 1; i < game.roiPoints.length; i++) {
            overlayCtx.lineTo(game.roiPoints[i].x, game.roiPoints[i].y);
        }
        
        if (game.roiComplete) {
            overlayCtx.closePath();
            overlayCtx.fillStyle = 'rgba(0, 255, 0, 0.1)';
            overlayCtx.fill();
        }
        
        overlayCtx.stroke();
        
        // Draw points
        if (!game.roiComplete) {
            game.roiPoints.forEach((pt, i) => {
                overlayCtx.fillStyle = '#00ffff';
                overlayCtx.beginPath();
                overlayCtx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
                overlayCtx.fill();
                overlayCtx.fillText((i + 1).toString(), pt.x + 10, pt.y - 10);
            });
        }
    }
    
    // Draw target
    if (game.targetPosition) {
        overlayCtx.strokeStyle = '#ff0000';
        overlayCtx.lineWidth = 2;
        overlayCtx.beginPath();
        overlayCtx.arc(game.targetPosition.x, game.targetPosition.y, game.hitRadius, 0, Math.PI * 2);
        overlayCtx.stroke();
        
        overlayCtx.beginPath();
        overlayCtx.arc(game.targetPosition.x, game.targetPosition.y, 20, 0, Math.PI * 2);
        overlayCtx.stroke();
        
        overlayCtx.fillStyle = '#ff0000';
        overlayCtx.beginPath();
        overlayCtx.arc(game.targetPosition.x, game.targetPosition.y, 5, 0, Math.PI * 2);
        overlayCtx.fill();
    }
    
    // Draw trajectory
    if (game.ballPositions.length > 1) {
        overlayCtx.strokeStyle = '#00ff00';
        overlayCtx.lineWidth = 3;
        overlayCtx.beginPath();
        overlayCtx.moveTo(game.ballPositions[0].x, game.ballPositions[0].y);
        for (let i = 1; i < game.ballPositions.length; i++) {
            overlayCtx.lineTo(game.ballPositions[i].x, game.ballPositions[i].y);
        }
        overlayCtx.stroke();
        
        // Draw start marker
        if (game.startingPosition && game.currentPuttStarted) {
            overlayCtx.strokeStyle = '#ffff00';
            overlayCtx.lineWidth = 2;
            overlayCtx.beginPath();
            overlayCtx.arc(game.startingPosition.x, game.startingPosition.y, 8, 0, Math.PI * 2);
            overlayCtx.stroke();
        }
    }
    
    // Draw current ball position
    if (game.lastPosition && !game.paused) {
        overlayCtx.fillStyle = '#ff0000';
        overlayCtx.beginPath();
        overlayCtx.arc(game.lastPosition.x, game.lastPosition.y, 5, 0, Math.PI * 2);
        overlayCtx.fill();
    }
    
    // Draw calibration circle
    if (game.calibrationMode && game.templatePosition) {
        overlayCtx.strokeStyle = '#00ffff';
        overlayCtx.lineWidth = 2;
        overlayCtx.beginPath();
        overlayCtx.arc(game.templatePosition.x, game.templatePosition.y, game.templateRadius, 0, Math.PI * 2);
        overlayCtx.stroke();
        
        // Crosshair
        overlayCtx.beginPath();
        overlayCtx.moveTo(game.templatePosition.x - 10, game.templatePosition.y);
        overlayCtx.lineTo(game.templatePosition.x + 10, game.templatePosition.y);
        overlayCtx.moveTo(game.templatePosition.x, game.templatePosition.y - 10);
        overlayCtx.lineTo(game.templatePosition.x, game.templatePosition.y + 10);
        overlayCtx.stroke();
        
        overlayCtx.fillStyle = '#00ffff';
        overlayCtx.beginPath();
        overlayCtx.arc(game.templatePosition.x, game.templatePosition.y, 3, 0, Math.PI * 2);
        overlayCtx.fill();
    }
}

// Handle touch/click
function handleTouch(e) {
    e.preventDefault();
    const rect = overlay.getBoundingClientRect();
    const scaleX = overlay.width / rect.width;
    const scaleY = overlay.height / rect.height;
    
    const touch = e.touches ? e.touches[0] : e;
    const x = Math.round((touch.clientX - rect.left) * scaleX);
    const y = Math.round((touch.clientY - rect.top) * scaleY);
    
    handleCanvasClick(x, y);
}

function handleClick(e) {
    const rect = overlay.getBoundingClientRect();
    const scaleX = overlay.width / rect.width;
    const scaleY = overlay.height / rect.height;
    
    const x = Math.round((e.clientX - rect.left) * scaleX);
    const y = Math.round((e.clientY - rect.top) * scaleY);
    
    handleCanvasClick(x, y);
}

function handleCanvasClick(x, y) {
    if (game.mode === 'drawROI') {
        game.roiPoints.push({ x, y });
        console.log('ROI point added:', x, y);
        
        if (game.roiPoints.length >= 3) {
            showInstruction('Tap "Done" when ROI is complete');
        }
    } else if (game.mode === 'setTarget') {
        if (isInROI(x, y)) {
            game.targetPosition = { x, y };
            game.mode = 'tracking';
            updateStatus('Target set - Ready to track');
            document.getElementById('btn-pause').disabled = false;
            document.getElementById('btn-restart').disabled = false;
            document.getElementById('btn-save').disabled = false;
            hideInstruction();
        } else {
            showInstruction('Target must be inside ROI!');
        }
    } else if (game.calibrationMode) {
        game.templatePosition = { x, y };
        console.log('Template position set:', x, y);
    }
}

// ROI functions
function startDrawROI() {
    game.mode = 'drawROI';
    game.roiPoints = [];
    game.roiComplete = false;
    updateStatus('Drawing ROI...');
    showInstruction('Tap to add points, then tap "Done"');
    
    const btn = document.getElementById('btn-roi');
    btn.innerHTML = '<span class="icon">✓</span><span class="label">Done ROI</span>';
    btn.onclick = completeROI;
}

function completeROI() {
    if (game.roiPoints.length < 3) {
        alert('Need at least 3 points!');
        return;
    }
    
    game.roiComplete = true;
    game.mode = 'idle';
    
    // Create ROI mask using OpenCV
    if (cv) {
        game.roiMask = new cv.Mat.zeros(canvas.height, canvas.width, cv.CV_8UC1);
        const points = game.roiPoints.map(p => new cv.Point(p.x, p.y));
        const ptsMat = cv.matFromArray(game.roiPoints.length, 1, cv.CV_32SC2, 
            game.roiPoints.flatMap(p => [p.x, p.y]));
        const color = new cv.Scalar(255);
        cv.fillPoly(game.roiMask, [ptsMat], color);
        ptsMat.delete();
    }
    
    updateStatus('ROI complete - Set target');
    hideInstruction();
    document.getElementById('btn-target').disabled = false;
    
    const btn = document.getElementById('btn-roi');
    btn.innerHTML = '<span class="icon">✏️</span><span class="label">Redraw ROI</span>';
    btn.onclick = startDrawROI;
}

function isInROI(x, y) {
    if (!game.roiComplete) return true;
    
    // Point-in-polygon test
    let inside = false;
    for (let i = 0, j = game.roiPoints.length - 1; i < game.roiPoints.length; j = i++) {
        const xi = game.roiPoints[i].x, yi = game.roiPoints[i].y;
        const xj = game.roiPoints[j].x, yj = game.roiPoints[j].y;
        
        const intersect = ((yi > y) !== (yj > y)) && 
            (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
        if (intersect) inside = !inside;
    }
    return inside;
}

function startSetTarget() {
    game.mode = 'setTarget';
    updateStatus('Tap to set target');
    showInstruction('Tap inside ROI to place target');
}

// Calibration
function toggleCalibration() {
    const panel = document.getElementById('calibration-panel');
    panel.classList.toggle('visible');
    panel.classList.toggle('hidden');
    
    if (!panel.classList.contains('hidden')) {
        game.calibrationMode = true;
        overlay.style.pointerEvents = 'auto';
        updateStatus('Calibration mode - Tap ball center');
    } else {
        game.calibrationMode = false;
        updateStatus('Calibration complete');
    }
}

function doneCalibration() {
    toggleCalibration();
}

// Control functions
function togglePause() {
    game.paused = !game.paused;
    const btn = document.getElementById('btn-pause');
    btn.innerHTML = game.paused ? '<span class="icon">▶</span>' : '<span class="icon">⏸</span>';
    updateStatus(game.paused ? '⏸ Paused' : '▶ Resumed');
}

function restartPutt() {
    game.ballPositions = [];
    game.lastPosition = null;
    game.lastTime = null;
    game.currentSpeed = 0;
    game.currentPuttStarted = false;
    game.startingPosition = null;
    game.recentPositions = [];
    game.stationaryFrames = 0;
    updateStatus('🔄 Putt restarted');
}

function saveStats() {
    const data = {
        ...game.stats,
        timestamp: new Date().toISOString(),
        accuracy: game.stats.totalPutts > 0 ? 
            ((game.stats.hits / game.stats.totalPutts) * 100).toFixed(1) : 0
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `putting_stats_${new Date().getTime()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    updateStatus('💾 Stats saved!');
}

function toggleStats() {
    const panel = document.getElementById('stats-panel');
    panel.classList.toggle('visible');
    panel.classList.toggle('hidden');
    
    if (!panel.classList.contains('hidden')) {
        updateStatsDisplay();
    }
}

function updateStatsDisplay() {
    document.getElementById('stat-total').textContent = game.stats.totalPutts;
    document.getElementById('stat-hits').textContent = game.stats.hits;
    document.getElementById('stat-short').textContent = game.stats.short;
    document.getElementById('stat-long').textContent = game.stats.long;
    document.getElementById('stat-left').textContent = game.stats.left;
    document.getElementById('stat-right').textContent = game.stats.right;
    
    const accuracy = game.stats.totalPutts > 0 ? 
        ((game.stats.hits / game.stats.totalPutts) * 100).toFixed(1) : 0;
    document.getElementById('stat-accuracy').textContent = accuracy + '%';
    
    const best = game.stats.bestDistance === Infinity ? '--' : 
        Math.round(game.stats.bestDistance) + 'px';
    document.getElementById('stat-best').textContent = best;
}

function resetStats() {
    if (confirm('Reset all statistics?')) {
        game.stats = {
            totalPutts: 0,
            hits: 0,
            short: 0,
            long: 0,
            left: 0,
            right: 0,
            bestDistance: Infinity,
            totalDistance: 0
        };
        updateStatsDisplay();
        updateStatus('📊 Stats reset!');
    }
}

// UI helpers
function updateStatus(text) {
    document.getElementById('status').textContent = text;
}

function showInstruction(text) {
    const instr = document.getElementById('instructions');
    document.getElementById('instruction-text').textContent = text;
    instr.classList.remove('hidden');
    instr.classList.add('visible');
}

function hideInstruction() {
    const instr = document.getElementById('instructions');
    instr.classList.remove('visible');
    setTimeout(() => instr.classList.add('hidden'), 300);
}

// OpenCV ready callback
function onOpenCvReady() {
    cv = window.cv;
    console.log('OpenCV.js ready');
    updateStatus('OpenCV loaded - Ready!');
}

// Start app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
