let originalImage = null;
let cropCanvas, ctx;
let scale = 1;
let offsetX = 0;
let offsetY = 0;
let isDragging = false;
let lastX = 0;
let lastY = 0;
let lastDistance = 0;
let rows = 1;

const PIECE_WIDTH = 300;
const PIECE_HEIGHT = 400;
const CANVAS_WIDTH = PIECE_WIDTH * 3;
let CANVAS_HEIGHT = PIECE_HEIGHT;

// 출력 이미지: 인스타 4:5 게시물
const FINAL_WIDTH = 1080;
const FINAL_HEIGHT = 1350;
const BLUR_RADIUS = 40;
const BLUR_BLEED = BLUR_RADIUS * 3;

document.getElementById('imageInput').addEventListener('change', handleImageUpload);
document.getElementById('processBtn').addEventListener('click', processImage);
document.getElementById('resetBtn').addEventListener('click', reset);
document.getElementById('downloadAllBtn').addEventListener('click', downloadAll);

document.querySelector('.add-row-btn').addEventListener('click', () => {
    if (rows < 3) changeRows(rows + 1);
});

document.querySelector('.remove-row-btn').addEventListener('click', () => {
    if (rows > 1) changeRows(rows - 1);
});

function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
        const img = new Image();
        img.onload = function() {
            originalImage = img;
            initEditor();
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
}

function changeRows(newRows) {
    rows = Math.max(1, Math.min(3, newRows));
    
    const addBtn = document.querySelector('.add-row-btn');
    const removeBtn = document.querySelector('.remove-row-btn');
    
    addBtn.style.display = rows < 3 ? 'flex' : 'none';
    removeBtn.style.display = rows > 1 ? 'flex' : 'none';
    
    CANVAS_HEIGHT = PIECE_HEIGHT * rows;
    if (originalImage) {
        cropCanvas.height = CANVAS_HEIGHT;
        updateGridOverlay();
        updatePreview();
    }
}

function updateGridOverlay() {
    const overlay = document.querySelector('.grid-overlay');
    overlay.innerHTML = '';
    
    // 세로선 2개 (항상 표시)
    for (let i = 0; i < 2; i++) {
        const line = document.createElement('div');
        line.className = 'grid-line-vertical';
        line.style.left = `${((i + 1) * 100 / 3)}%`;
        overlay.appendChild(line);
    }
    
    // 가로선 (줄 수 - 1개)
    for (let i = 0; i < rows - 1; i++) {
        const line = document.createElement('div');
        line.className = 'grid-line-horizontal';
        line.style.top = `${((i + 1) * 100 / rows)}%`;
        overlay.appendChild(line);
    }
}

function initEditor() {
    document.getElementById('uploadSection').style.display = 'none';
    document.getElementById('editorSection').style.display = 'block';
    document.getElementById('resultSection').style.display = 'none';

    cropCanvas = document.getElementById('cropCanvas');
    ctx = cropCanvas.getContext('2d');
    
    cropCanvas.width = CANVAS_WIDTH;
    cropCanvas.height = CANVAS_HEIGHT;
    
    updateGridOverlay();
    changeRows(rows);

    const imgAspect = originalImage.width / originalImage.height;
    const canvasAspect = CANVAS_WIDTH / CANVAS_HEIGHT;
    
    scale = imgAspect > canvasAspect ? 1 : canvasAspect / imgAspect;
    offsetX = 0;
    offsetY = 0;

    cropCanvas.addEventListener('mousedown', startDrag);
    cropCanvas.addEventListener('mousemove', drag);
    cropCanvas.addEventListener('mouseup', endDrag);
    cropCanvas.addEventListener('mouseleave', endDrag);
    cropCanvas.addEventListener('touchstart', startDragTouch, {passive: false});
    cropCanvas.addEventListener('touchmove', dragTouch, {passive: false});
    cropCanvas.addEventListener('touchend', endDrag);
    cropCanvas.addEventListener('wheel', handleWheel, {passive: false});
    cropCanvas.style.cursor = 'grab';
    cropCanvas.style.touchAction = 'none';

    updatePreview();
}

function startDrag(e) {
    isDragging = true;
    lastX = e.offsetX;
    lastY = e.offsetY;
    cropCanvas.style.cursor = 'grabbing';
}

function startDragTouch(e) {
    e.preventDefault();
    isDragging = true;
    const rect = cropCanvas.getBoundingClientRect();
    const touch = e.touches[0];
    lastX = (touch.clientX - rect.left) * (CANVAS_WIDTH / rect.width);
    lastY = (touch.clientY - rect.top) * (CANVAS_HEIGHT / rect.height);
}

function drag(e) {
    if (!isDragging) return;
    
    const deltaX = e.offsetX - lastX;
    const deltaY = e.offsetY - lastY;
    
    applyDrag(deltaX, deltaY);
    
    lastX = e.offsetX;
    lastY = e.offsetY;
}

function dragTouch(e) {
    if (!isDragging) return;
    e.preventDefault();
    
    if (e.touches.length === 2) {
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        const distance = Math.hypot(
            touch2.clientX - touch1.clientX,
            touch2.clientY - touch1.clientY
        );
        
        if (lastDistance > 0) {
            const delta = distance - lastDistance;
            const imgAspect = originalImage.width / originalImage.height;
            const canvasAspect = CANVAS_WIDTH / CANVAS_HEIGHT;
            const minScale = imgAspect > canvasAspect ? 1 : canvasAspect / imgAspect;
            
            scale = Math.max(minScale, Math.min(3, scale + delta * 0.01));
            updatePreview();
        }
        
        lastDistance = distance;
        return;
    }
    
    const rect = cropCanvas.getBoundingClientRect();
    const touch = e.touches[0];
    const currentX = (touch.clientX - rect.left) * (CANVAS_WIDTH / rect.width);
    const currentY = (touch.clientY - rect.top) * (CANVAS_HEIGHT / rect.height);
    
    const deltaX = currentX - lastX;
    const deltaY = currentY - lastY;
    
    applyDrag(deltaX, deltaY);
    
    lastX = currentX;
    lastY = currentY;
}

function applyDrag(deltaX, deltaY) {
    const imgAspect = originalImage.width / originalImage.height;
    const canvasAspect = CANVAS_WIDTH / CANVAS_HEIGHT;
    
    let drawWidth, drawHeight;
    if (imgAspect > canvasAspect) {
        drawWidth = CANVAS_WIDTH * scale;
        drawHeight = drawWidth / imgAspect;
    } else {
        drawHeight = CANVAS_HEIGHT * scale;
        drawWidth = drawHeight * imgAspect;
    }
    
    const margin = 0.95;
    const maxOffsetX = Math.max(0, (drawWidth - CANVAS_WIDTH) / 2) * margin;
    const maxOffsetY = Math.max(0, (drawHeight - CANVAS_HEIGHT) / 2) * margin;
    
    offsetX += deltaX;
    offsetY += deltaY;
    
    offsetX = Math.max(-maxOffsetX, Math.min(maxOffsetX, offsetX));
    offsetY = Math.max(-maxOffsetY, Math.min(maxOffsetY, offsetY));
    
    updatePreview();
}

function endDrag() {
    isDragging = false;
    lastDistance = 0;
    cropCanvas.style.cursor = 'grab';
}

function handleWheel(e) {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.05 : 0.05;
    const imgAspect = originalImage.width / originalImage.height;
    const canvasAspect = CANVAS_WIDTH / CANVAS_HEIGHT;
    const minScale = imgAspect > canvasAspect ? 1 : canvasAspect / imgAspect;
    
    scale = Math.max(minScale, Math.min(3, scale + delta));
    updatePreview();
}

// 미리보기 캔버스(CANVAS_WIDTH x CANVAS_HEIGHT) 좌표계에서 원본 이미지가 그려지는 위치와 크기.
// updatePreview()와 processImage()가 같은 값을 써야 미리보기와 결과의 잘리는 영역이 일치한다.
function getDrawRect() {
    const imgAspect = originalImage.width / originalImage.height;
    const canvasAspect = CANVAS_WIDTH / CANVAS_HEIGHT;

    let drawWidth, drawHeight;
    if (imgAspect > canvasAspect) {
        drawWidth = CANVAS_WIDTH * scale;
        drawHeight = drawWidth / imgAspect;
    } else {
        drawHeight = CANVAS_HEIGHT * scale;
        drawWidth = drawHeight * imgAspect;
    }

    const x = (CANVAS_WIDTH - drawWidth) / 2 + offsetX;
    const y = (CANVAS_HEIGHT - drawHeight) / 2 + offsetY;

    return { x, y, drawWidth, drawHeight };
}

function updatePreview() {
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const { x, y, drawWidth, drawHeight } = getDrawRect();

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(originalImage, x, y, drawWidth, drawHeight);
}

// 조각 (col, row)을 원본 이미지에서 직접 잘라 대상 영역 (dx, dy, dw, dh)에 그린다.
// 원본 좌표: sx = (PIECE_WIDTH*col - x) * k, sw = PIECE_WIDTH * k (k = 원본폭 / drawWidth)
// 조각이 이미지 밖으로 나가는 부분은 미리보기와 동일하게 배경색으로 채운다.
// (원본 범위를 벗어난 source rect의 drawImage 처리는 브라우저마다 달라서 교차 영역만 직접 계산)
function drawPiece(targetCtx, rect, col, row, dx, dy, dw, dh) {
    targetCtx.fillStyle = '#f0f0f0';
    targetCtx.fillRect(dx, dy, dw, dh);

    const pieceLeft = PIECE_WIDTH * col;
    const pieceTop = PIECE_HEIGHT * row;

    // 미리보기 캔버스 좌표계에서 조각과 이미지의 교차 영역
    const left = Math.max(pieceLeft, rect.x);
    const top = Math.max(pieceTop, rect.y);
    const right = Math.min(pieceLeft + PIECE_WIDTH, rect.x + rect.drawWidth);
    const bottom = Math.min(pieceTop + PIECE_HEIGHT, rect.y + rect.drawHeight);
    if (right <= left || bottom <= top) return;

    const kx = originalImage.width / rect.drawWidth;
    const ky = originalImage.height / rect.drawHeight;
    const toDestX = dw / PIECE_WIDTH;
    const toDestY = dh / PIECE_HEIGHT;

    targetCtx.drawImage(
        originalImage,
        (left - rect.x) * kx, (top - rect.y) * ky,
        (right - left) * kx, (bottom - top) * ky,
        dx + (left - pieceLeft) * toDestX, dy + (top - pieceTop) * toDestY,
        (right - left) * toDestX, (bottom - top) * toDestY
    );
}

function processImage() {
    const totalPieces = 3 * rows;
    const resultSection = document.getElementById('resultSection');
    const resultGrid = resultSection.querySelector('.result-grid');
    
    resultGrid.innerHTML = '';
    resultGrid.style.gridTemplateColumns = 'repeat(3, 1fr)';

    // 미리보기와 동일한 배치 정보를 한 번만 계산해서 모든 조각에 사용
    const rect = getDrawRect();

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < 3; col++) {
            const index = row * 3 + col;

            const finalCanvas = document.createElement('canvas');
            finalCanvas.width = FINAL_WIDTH;
            finalCanvas.height = FINAL_HEIGHT;
            finalCanvas.id = `result${index + 1}`;
            const finalCtx = finalCanvas.getContext('2d', { alpha: false, willReadFrequently: false });
            finalCtx.imageSmoothingEnabled = true;
            finalCtx.imageSmoothingQuality = 'high';

            // 블러 배경: 원본 해상도 조각을 캔버스 전체에 늘려 그림.
            // 캔버스보다 BLUR_BLEED만큼 크게 그려야 가장자리가 캔버스 밖 투명 영역과 섞여
            // 어둡게 번지지 않는다(alpha:false 캔버스에서는 검은색으로 보임).
            finalCtx.filter = `blur(${BLUR_RADIUS}px)`;
            drawPiece(finalCtx, rect, col, row,
                -BLUR_BLEED, -BLUR_BLEED,
                FINAL_WIDTH + BLUR_BLEED * 2, FINAL_HEIGHT + BLUR_BLEED * 2);
            finalCtx.filter = 'none';

            // 3:4 조각을 높이 1350에 맞춰 가운데 배치 → 1012.5 x 1350, 좌우 약 34px만 블러 배경
            // (인스타 프로필 그리드는 4:5 게시물의 가운데 3:4 영역을 표시하므로 그리드에서 정확히 이어짐)
            const pieceHeight = FINAL_HEIGHT;
            const pieceWidth = FINAL_HEIGHT * PIECE_WIDTH / PIECE_HEIGHT;
            const pieceX = (FINAL_WIDTH - pieceWidth) / 2;
            drawPiece(finalCtx, rect, col, row, pieceX, 0, pieceWidth, pieceHeight);

            const resultItem = document.createElement('div');
            resultItem.className = 'result-item';
            resultItem.innerHTML = `
                <canvas id="result${index + 1}"></canvas>
                <button onclick="downloadImage(${index})">💾 다운로드 ${index + 1}</button>
                <small class="mobile-only" style="color: rgba(255,255,255,0.5); font-size: 0.85em;">📱 이미지 길게 누르기 → 저장</small>
            `;
            resultItem.querySelector('canvas').replaceWith(finalCanvas);
            resultGrid.appendChild(resultItem);
        }
    }
    
    const uploadNote = resultSection.querySelector('p');
    if (rows === 1) {
        uploadNote.innerHTML = '⚠️ 인스타에 <strong>역순(3→2→1)</strong>으로 업로드하세요!';
    } else {
        uploadNote.innerHTML = `⚠️ 인스타에 <strong>역순(${totalPieces}→...→2→1)</strong>으로 업로드하세요!<br><small>오른쪽 아래부터 왼쪽 위로</small>`;
    }

    document.getElementById('editorSection').style.display = 'none';
    resultSection.style.display = 'block';
}

function downloadImage(index) {
    const canvas = document.getElementById(`result${index + 1}`);
    const link = document.createElement('a');
    link.download = `insta-grid-${index + 1}.jpg`;
    link.href = canvas.toDataURL('image/jpeg', 1.0);
    link.click();
}

function downloadAll() {
    if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
        alert('모바일에서는 개별 다운로드를 이용해주세요.\n각 이미지를 길게 눌러 저장할 수 있습니다.');
        return;
    }
    const totalPieces = 3 * rows;
    for (let i = 0; i < totalPieces; i++) {
        setTimeout(() => downloadImage(i), i * 500);
    }
}

function reset() {
    document.getElementById('uploadSection').style.display = 'block';
    document.getElementById('editorSection').style.display = 'none';
    document.getElementById('resultSection').style.display = 'none';
    document.getElementById('imageInput').value = '';
    originalImage = null;
    rows = 1;
    CANVAS_HEIGHT = PIECE_HEIGHT;
    changeRows(1);
}
