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
let resultFiles = [];      // 생성된 JPEG 파일 (저장/공유용)
let resultUrls = [];       // <img> 표시용 object URL (재생성/초기화 시 해제)

const PIECE_WIDTH = 300;
const PIECE_HEIGHT = 400;
const CANVAS_WIDTH = PIECE_WIDTH * 3;
let CANVAS_HEIGHT = PIECE_HEIGHT;

// 출력 이미지: 인스타 4:5 게시물
const FINAL_WIDTH = 1080;
const FINAL_HEIGHT = 1350;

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

// 미리보기 캔버스 좌표계의 영역 (rx, ry, rw, rh)을 원본 이미지에서 직접 잘라 대상 영역 (dx, dy, dw, dh)에 그린다.
// 원본 좌표 = (미리보기 좌표 - x) * k  (k = 원본폭 / drawWidth)
// 이미지와 겹치는 부분만 그린다. (원본 범위를 벗어난 source rect의 drawImage 처리는 브라우저마다 다름)
function drawRegion(targetCtx, rect, rx, ry, rw, rh, dx, dy, dw, dh) {
    const left = Math.max(rx, rect.x);
    const top = Math.max(ry, rect.y);
    const right = Math.min(rx + rw, rect.x + rect.drawWidth);
    const bottom = Math.min(ry + rh, rect.y + rect.drawHeight);
    if (right <= left || bottom <= top) return;

    const kx = originalImage.width / rect.drawWidth;
    const ky = originalImage.height / rect.drawHeight;
    const toDestX = dw / rw;
    const toDestY = dh / rh;

    targetCtx.drawImage(
        originalImage,
        (left - rect.x) * kx, (top - rect.y) * ky,
        (right - left) * kx, (bottom - top) * ky,
        dx + (left - rx) * toDestX, dy + (top - ry) * toDestY,
        (right - left) * toDestX, (bottom - top) * toDestY
    );
}

// 이미지 가장자리 안쪽 띠를 좌우 반전(거울)해서 대상 구간 [destLeft, destRight)에 그린다.
// 옆으로 이어질 원본이 없을 때 좌우 여백을 경계선 없이 채우기 위한 용도.
// isLeft: 왼쪽 가장자리 여부, gap: 채울 폭(미리보기 좌표)
function drawMirroredEdge(targetCtx, rect, ry, rh, isLeft, gap, destLeft, destRight, toDest) {
    const top = Math.max(ry, rect.y);
    const bottom = Math.min(ry + rh, rect.y + rect.drawHeight);
    if (bottom <= top || gap <= 0) return;

    const kx = originalImage.width / rect.drawWidth;
    const ky = originalImage.height / rect.drawHeight;
    const sw = Math.min(gap * kx, originalImage.width);
    const sx = isLeft ? 0 : originalImage.width - sw;

    targetCtx.save();
    targetCtx.translate(destLeft + destRight, 0);
    targetCtx.scale(-1, 1);
    // 반전 좌표계: 화면 x = (destLeft + destRight) - x  → 같은 구간에 좌우 반전되어 그려짐
    targetCtx.drawImage(
        originalImage,
        sx, (top - rect.y) * ky, sw, (bottom - top) * ky,
        destLeft, (top - ry) * toDest, destRight - destLeft, (bottom - top) * toDest
    );
    targetCtx.restore();
}

async function processImage() {
    const totalPieces = 3 * rows;
    const resultSection = document.getElementById('resultSection');
    const resultGrid = resultSection.querySelector('.result-grid');
    
    resultGrid.innerHTML = '';
    clearResults();
    const canvases = [];

    // 미리보기와 동일한 배치 정보를 한 번만 계산해서 모든 조각에 사용
    const rect = getDrawRect();

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < 3; col++) {
            const index = row * 3 + col;

            const finalCanvas = document.createElement('canvas');
            finalCanvas.width = FINAL_WIDTH;
            finalCanvas.height = FINAL_HEIGHT;
            const finalCtx = finalCanvas.getContext('2d', { alpha: false, willReadFrequently: false });
            finalCtx.imageSmoothingEnabled = true;
            finalCtx.imageSmoothingQuality = 'high';

            // 4:5 게시물 = 조각(3:4)의 좌우를 옆 영역으로 조금씩 넓힌 영역.
            // 넓힌 부분도 원본에서 이어지는 실제 이미지로 채워 경계선이 생기지 않게 한다.
            // (인스타 프로필 그리드는 가운데 3:4 = 조각 영역만 보여주므로 그리드에서 정확히 이어짐)
            const pieceLeft = PIECE_WIDTH * col;
            const pieceTop = PIECE_HEIGHT * row;
            const regionWidth = PIECE_HEIGHT * FINAL_WIDTH / FINAL_HEIGHT; // 320
            const regionLeft = pieceLeft - (regionWidth - PIECE_WIDTH) / 2;  // 좌우 10px씩
            const regionRight = regionLeft + regionWidth;
            const toDest = FINAL_HEIGHT / PIECE_HEIGHT;                     // 3.375

            // 이미지가 없는 영역은 미리보기와 동일한 배경색
            finalCtx.fillStyle = '#f0f0f0';
            finalCtx.fillRect(0, 0, FINAL_WIDTH, FINAL_HEIGHT);

            drawRegion(finalCtx, rect, regionLeft, pieceTop, regionWidth, PIECE_HEIGHT,
                0, 0, FINAL_WIDTH, FINAL_HEIGHT);

            // 넓힌 부분에 이어질 원본이 없으면(이미지가 조각 경계에서 끝나는 경우) 가장자리를 거울 반전해 채움
            const imageLeft = rect.x;
            const imageRight = rect.x + rect.drawWidth;
            if (imageLeft > regionLeft && imageLeft <= pieceLeft) {
                drawMirroredEdge(finalCtx, rect, pieceTop, PIECE_HEIGHT, true,
                    imageLeft - regionLeft, 0, (imageLeft - regionLeft) * toDest, toDest);
            }
            if (imageRight < regionRight && imageRight >= pieceLeft + PIECE_WIDTH) {
                drawMirroredEdge(finalCtx, rect, pieceTop, PIECE_HEIGHT, false,
                    regionRight - imageRight, (imageRight - regionLeft) * toDest, FINAL_WIDTH, toDest);
            }

            canvases.push(finalCanvas);
        }
    }

    // iOS/Android는 <canvas>를 길게 눌러 저장할 수 없으므로 JPEG <img>로 표시한다.
    const blobs = await Promise.all(canvases.map(c => new Promise(resolve => c.toBlob(resolve, 'image/jpeg', 1.0))));
    resultFiles = blobs.map((blob, i) => new File([blob], `insta-grid-${i + 1}.jpg`, { type: 'image/jpeg' }));
    resultUrls = blobs.map(blob => URL.createObjectURL(blob));

    resultFiles.forEach((file, index) => {
        const resultItem = document.createElement('div');
        resultItem.className = 'result-item';
        resultItem.innerHTML = `
            <img id="result${index + 1}" alt="그리드 이미지 ${index + 1}">
            <button onclick="downloadImage(${index})">💾 저장 ${index + 1}</button>
        `;
        resultItem.querySelector('img').src = resultUrls[index];
        resultGrid.appendChild(resultItem);
    });

    const uploadNote = document.getElementById('uploadNote');
    if (rows === 1) {
        uploadNote.innerHTML = '⚠️ 인스타에 <strong>역순(3→2→1)</strong>으로 업로드하세요!';
    } else {
        uploadNote.innerHTML = `⚠️ 인스타에 <strong>역순(${totalPieces}→...→2→1)</strong>으로 업로드하세요!<br><small>오른쪽 아래부터 왼쪽 위로</small>`;
    }

    document.getElementById('editorSection').style.display = 'none';
    resultSection.style.display = 'block';
    requestResultAd();
}

// 결과 화면 광고는 화면이 보인 뒤 한 번만 요청한다.
let resultAdRequested = false;
function requestResultAd() {
    if (resultAdRequested) return;
    resultAdRequested = true;
    try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {
        // 광고 스크립트 오류는 기능에 영향 없도록 무시
    }
}

function clearResults() {
    resultUrls.forEach(url => URL.revokeObjectURL(url));
    resultUrls = [];
    resultFiles = [];
}

// 공유 시트로 파일 전달 (모바일: "이미지 저장"으로 사진 앱에 바로 저장)
// 반환값: true = 공유 시트를 띄움(사용자 취소 포함), false = 지원 안 함
async function shareFiles(files) {
    if (!navigator.canShare || !navigator.canShare({ files })) return false;
    try {
        await navigator.share({ files });
    } catch (err) {
        if (err.name !== 'AbortError') return false;  // 사용자가 닫은 경우는 정상
    }
    return true;
}

function saveFile(file) {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.download = file.name;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// iOS는 다운로드 시 '파일' 앱에 저장되므로 공유 시트("이미지 저장")로 사진 앱에 저장한다.
// Android는 다운로드가 갤러리에 바로 보이므로 기존 다운로드 방식 사용.
const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPadOS

async function downloadImage(index) {
    const file = resultFiles[index];
    if (!file) return;
    if (isIOS() && await shareFiles([file])) return;
    saveFile(file);
}

async function downloadAll() {
    if (resultFiles.length === 0) return;
    if (isIOS()) {
        if (await shareFiles(resultFiles)) return;
        alert('이 브라우저는 한 번에 저장을 지원하지 않습니다.\n각 이미지를 길게 눌러 저장해주세요.');
        return;
    }
    resultFiles.forEach((file, i) => setTimeout(() => saveFile(file), i * 500));
}

function reset() {
    document.getElementById('uploadSection').style.display = 'block';
    document.getElementById('editorSection').style.display = 'none';
    document.getElementById('resultSection').style.display = 'none';
    document.getElementById('imageInput').value = '';
    originalImage = null;
    clearResults();
    rows = 1;
    CANVAS_HEIGHT = PIECE_HEIGHT;
    changeRows(1);
}

// 광고가 실제로 채워진 영역만 보이게 한다.
// AdSense는 처리 후 <ins>에 data-ad-status="filled" | "unfilled"를 붙인다.
// 광고 차단, 미승인, 광고 없음 등으로 채워지지 않으면 영역이 접힌 상태로 남는다.
function watchAdSlots() {
    document.querySelectorAll('.ad-container').forEach(container => {
        const slot = container.querySelector('ins.adsbygoogle');
        if (!slot) return;
        const update = () => {
            container.classList.toggle('ad-filled', slot.getAttribute('data-ad-status') === 'filled');
        };
        update();
        new MutationObserver(update).observe(slot, { attributes: true, attributeFilter: ['data-ad-status'] });
    });
}
watchAdSlots();
