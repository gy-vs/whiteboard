/**
 * 应用主入口
 * 注意：本应用不支持键盘快捷键，所有操作只能通过界面按钮进行
 */
document.addEventListener('DOMContentLoaded', () => {
    // 初始化白板
    const whiteboard = new Whiteboard();
    window.app = whiteboard;

    // 全局阻止所有键盘快捷键（在最早阶段阻止）
    const blockAllShortcuts = (e) => {
        const key = e.key.toLowerCase();
        // 阻止所有可能的工具切换快捷键
        if (key === 'v' || key === 'p' || key === 'e') {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            console.log('已阻止键盘快捷键:', key);
            return false;
        }
    };

    // 在捕获阶段的最早时机阻止
    window.addEventListener('keydown', blockAllShortcuts, true);
    document.addEventListener('keydown', blockAllShortcuts, true);
    document.addEventListener('keypress', blockAllShortcuts, true);
    document.addEventListener('keyup', blockAllShortcuts, true);

    // 绑定 UI 事件
    bindUIEvents(whiteboard);
});

function bindUIEvents(whiteboard) {
    // 工具切换（仅通过按钮点击）
    document.querySelectorAll('.tool-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            // 标记这是通过按钮点击调用的
            whiteboard._isButtonClick = true;
            whiteboard.setTool(btn.dataset.tool);
            // 立即重置标志
            whiteboard._isButtonClick = false;
        });
    });

    // 颜色选择
    const colorInput = document.getElementById('strokeColor');
    colorInput.addEventListener('input', (e) => {
        whiteboard.settings.color = e.target.value;
        updatePresetUI(e.target.value);
    });

    document.querySelectorAll('.color-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            const color = btn.dataset.color;
            whiteboard.settings.color = color;
            colorInput.value = color;
            updatePresetUI(color);
        });
    });

    function updatePresetUI(color) {
        document.querySelectorAll('.color-preset').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.color === color);
        });
    }

    // 线宽设置
    const widthInput = document.getElementById('strokeWidth');
    const widthValue = document.getElementById('strokeWidthValue');

    widthInput.addEventListener('input', (e) => {
        const val = e.target.value;
        whiteboard.settings.width = parseInt(val);
        widthValue.textContent = `${val}px`;
        updateWidthPresetUI(val);
    });

    document.querySelectorAll('.stroke-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            const width = btn.dataset.width;
            whiteboard.settings.width = parseInt(width);
            widthInput.value = width;
            widthValue.textContent = `${width}px`;
            updateWidthPresetUI(width);
        });
    });

    function updateWidthPresetUI(width) {
        document.querySelectorAll('.stroke-preset').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.width == width);
        });
    }

    // 透明度
    const opacityInput = document.getElementById('strokeOpacity');
    const opacityValue = document.getElementById('strokeOpacityValue');

    opacityInput.addEventListener('input', (e) => {
        const val = e.target.value;
        whiteboard.settings.opacity = parseInt(val);
        opacityValue.textContent = `${val}%`;
    });

    // 橡皮擦大小
    const eraserSizeInput = document.getElementById('eraserSize');
    const eraserSizeValue = document.getElementById('eraserSizeValue');

    eraserSizeInput.addEventListener('input', (e) => {
        const val = e.target.value;
        whiteboard.settings.eraserSize = parseInt(val);
        eraserSizeValue.textContent = `${val}px`;
    });

    // 顶部操作栏
    document.getElementById('btnUndo').addEventListener('click', () => {
        whiteboard.historyManager.undo();
    });

    document.getElementById('btnRedo').addEventListener('click', () => {
        whiteboard.historyManager.redo();
    });

    document.getElementById('btnClear').addEventListener('click', () => {
        showConfirmModal('确定要清空画布吗？此操作可以撤销。', () => {
            whiteboard.clear();
        });
    });

    // 导出功能
    document.getElementById('btnExport').addEventListener('click', () => {
        whiteboard.exportImage();
    });

    // 选择工具操作
    document.getElementById('btnDeleteSelected').addEventListener('click', () => {
        if (whiteboard.currentTool instanceof SelectTool && whiteboard.currentTool.selectedStroke) {
            whiteboard.historyManager.saveState();
            const index = whiteboard.strokes.indexOf(whiteboard.currentTool.selectedStroke);
            if (index > -1) {
                whiteboard.strokes.splice(index, 1);
                whiteboard.currentTool.deselect();
                whiteboard.renderer.render(whiteboard.strokes);
                Toast.success('已删除选中笔迹');
            }
        }
    });

    // 旋转滑块 - mousedown 时保存状态，input 时实时更新
    const rotationInput = document.getElementById('rotationAngle');
    rotationInput.addEventListener('mousedown', () => {
        if (whiteboard.currentTool instanceof SelectTool && whiteboard.currentTool.selectedStroke) {
            whiteboard.historyManager.saveState();
        }
    });
    rotationInput.addEventListener('input', (e) => {
        if (whiteboard.currentTool instanceof SelectTool && whiteboard.currentTool.selectedStroke) {
            whiteboard.currentTool.selectedStroke.rotation = parseInt(e.target.value);
            document.getElementById('rotationValue').textContent = `${e.target.value}°`;
            whiteboard.currentTool.updateSelectionUI();
            whiteboard.renderer.render(whiteboard.strokes);
        }
    });

    // 缩放滑块 - mousedown 时保存状态，input 时实时更新
    const scaleInput = document.getElementById('scaleRatio');
    scaleInput.addEventListener('mousedown', () => {
        if (whiteboard.currentTool instanceof SelectTool && whiteboard.currentTool.selectedStroke) {
            whiteboard.historyManager.saveState();
        }
    });
    scaleInput.addEventListener('input', (e) => {
        if (whiteboard.currentTool instanceof SelectTool && whiteboard.currentTool.selectedStroke) {
            const val = parseInt(e.target.value);
            whiteboard.currentTool.selectedStroke.scale = val / 100;
            document.getElementById('scaleValue').textContent = `${val}%`;
            whiteboard.currentTool.updateSelectionUI();
            whiteboard.renderer.render(whiteboard.strokes);
        }
    });

    // 缩放控制（画布视图缩放）
    let zoomLevel = 1;
    const zoomValue = document.getElementById('zoomValue');
    const canvasWrapper = document.getElementById('canvasWrapper');

    // 初始化缩放显示
    updateZoom();

    document.getElementById('btnZoomIn').addEventListener('click', () => {
        zoomLevel = Math.min(zoomLevel + 0.1, 3);
        updateZoom();
    });

    document.getElementById('btnZoomOut').addEventListener('click', () => {
        zoomLevel = Math.max(zoomLevel - 0.1, 0.25);
        updateZoom();
    });

    // 重置画布视图缩放
    document.getElementById('btnZoomReset').addEventListener('click', () => {
        zoomLevel = 1;
        updateZoom();
        Toast.info('已重置缩放');
    });

    function updateZoom() {
        if (canvasWrapper && zoomValue) {
            canvasWrapper.style.transform = `translate(-50%, -50%) scale(${zoomLevel})`;
            canvasWrapper.style.transformOrigin = 'center center';
            zoomValue.textContent = `${Math.round(zoomLevel * 100)}%`;
        }
    }

    // 确保初始化时设置 transform-origin
    if (canvasWrapper) {
        canvasWrapper.style.transformOrigin = 'center center';
    }
}

function showConfirmModal(message, onConfirm) {
    const modal = document.getElementById('confirmModal');
    const modalMessage = document.getElementById('modalMessage');
    const confirmBtn = document.getElementById('modalConfirm');
    const cancelBtn = document.getElementById('modalCancel');
    const closeBtn = document.getElementById('modalClose');

    modalMessage.textContent = message;
    modal.classList.add('active');

    function closeModal() {
        modal.classList.remove('active');
        cleanup();
    }

    function handleConfirm() {
        if (onConfirm) onConfirm();
        closeModal();
    }

    function cleanup() {
        confirmBtn.removeEventListener('click', handleConfirm);
        cancelBtn.removeEventListener('click', closeModal);
        closeBtn.removeEventListener('click', closeModal);
    }

    confirmBtn.addEventListener('click', handleConfirm);
    cancelBtn.addEventListener('click', closeModal);
    closeBtn.addEventListener('click', closeModal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    }, { once: true });
}
