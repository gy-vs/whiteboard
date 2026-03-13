/**
 * 选择工具
 * 实现移动、旋转、缩放
 */
class SelectTool extends BaseTool {
    constructor(whiteboard) {
        super(whiteboard);
        this.selectedStroke = null;
        this.transformMode = null; // 'move', 'rotate', 'scale'
        this.startPoint = null;
        this.initialProps = null;
        this.handles = document.getElementById('selectionHandles');
    }

    onMouseDown(e) {
        // 检查是否点击了手柄（触摸事件可能没有 target）
        const handle = e.target ? e.target.closest('.handle') : null;

        // 如果点击了手柄，阻止事件冒泡到画布
        if (handle && e.stopPropagation) {
            e.stopPropagation();
        }

        const point = this.getPoint(e);

        if (handle && this.selectedStroke) {
            // 点击了控制手柄
            this.transformMode = handle.dataset.handle === 'rotate' ? 'rotate' : 'scale';
            this.activeHandle = handle.dataset.handle;
            this.startPoint = point;

            // 获取原始点的中心（用于旋转和缩放）
            const originalCenter = this.selectedStroke.getCenter();
            // 获取当前渲染后的中心点（用于计算鼠标位置）
            const bounds = this.selectedStroke.getBounds();
            if (!bounds || !originalCenter) return;

            this.initialProps = {
                x: this.selectedStroke.x,
                y: this.selectedStroke.y,
                rotation: this.selectedStroke.rotation,
                scale: this.selectedStroke.scale,
                originalCenter: originalCenter, // 原始中心点（用于旋转和缩放计算）
                renderCenter: { x: bounds.cx, y: bounds.cy } // 渲染后的中心点（用于鼠标位置计算）
            };
            this.whiteboard.historyManager.saveState();
        } else {
            // 点击画布
            const hitStroke = this.findHitStroke(point);

            if (hitStroke) {
                // 选中了笔迹
                this.select(hitStroke);
                this.transformMode = 'move';
                this.startPoint = point;
                this.initialProps = {
                    x: hitStroke.x,
                    y: hitStroke.y
                };
                this.whiteboard.historyManager.saveState();
            } else {
                // 点击空白处，取消选择
                this.deselect();
            }
        }
    }

    onMouseMove(e) {
        const point = this.getPoint(e);

        // 设置光标样式
        if (!this.transformMode) {
            const hitStroke = this.findHitStroke(point);
            this.whiteboard.canvas.style.cursor = hitStroke ? 'move' : 'default';
        }

        if (!this.transformMode || !this.selectedStroke) return;

        const dx = point.x - this.startPoint.x;
        const dy = point.y - this.startPoint.y;

        if (this.transformMode === 'move') {
            this.selectedStroke.x = this.initialProps.x + dx;
            this.selectedStroke.y = this.initialProps.y + dy;
        } else if (this.transformMode === 'rotate') {
            // 旋转：围绕初始渲染中心点旋转，只改变 rotation，不改变 scale 和位置
            const renderCenter = this.initialProps.renderCenter;

            // 计算起始角度和当前角度（相对于初始渲染中心）
            const startAngle = Math.atan2(this.startPoint.y - renderCenter.y, this.startPoint.x - renderCenter.x);
            const currentAngle = Math.atan2(point.y - renderCenter.y, point.x - renderCenter.x);
            const deltaAngle = (currentAngle - startAngle) * 180 / Math.PI;

            // 只更新旋转角度，保持 scale、x、y 不变
            this.selectedStroke.rotation = this.initialProps.rotation + deltaAngle;
            this.selectedStroke.scale = this.initialProps.scale;
            this.selectedStroke.x = this.initialProps.x;
            this.selectedStroke.y = this.initialProps.y;
        } else if (this.transformMode === 'scale') {
            // 缩放：使用渲染后的中心点计算距离，只改变 scale，不改变 rotation
            const renderCenter = this.initialProps.renderCenter;
            const startDist = MathUtils.distance(this.startPoint, renderCenter);
            const currentDist = MathUtils.distance(point, renderCenter);

            // 防止除零和极端值
            if (startDist > 0.1) {
                const scaleFactor = currentDist / startDist;
                this.selectedStroke.scale = Math.max(0.1, Math.min(5, this.initialProps.scale * scaleFactor));
            }

            // 确保 rotation 不被改变
            this.selectedStroke.rotation = this.initialProps.rotation;
        }

        this.updateSelectionUI();
        this.whiteboard.renderer.render(this.whiteboard.strokes);
    }

    onMouseUp(e) {
        this.transformMode = null;
        this.startPoint = null;
        this.initialProps = null;
    }

    findHitStroke(point) {
        // 倒序查找，优先选中顶层对象
        for (let i = this.whiteboard.strokes.length - 1; i >= 0; i--) {
            if (this.whiteboard.strokes[i].hitTest(point)) {
                return this.whiteboard.strokes[i];
            }
        }
        return null;
    }

    select(stroke) {
        if (this.selectedStroke) {
            this.selectedStroke.isSelected = false;
        }

        this.selectedStroke = stroke;
        stroke.isSelected = true;

        // 更新 UI
        this.updateSelectionUI();
        this.handles.classList.add('active');
        document.getElementById('panelSelection').style.display = 'block';

        // 触发重新渲染以显示选中框
        this.whiteboard.renderer.render(this.whiteboard.strokes);
    }

    deselect() {
        if (this.selectedStroke) {
            this.selectedStroke.isSelected = false;
            this.selectedStroke = null;
        }

        this.handles.classList.remove('active');
        document.getElementById('panelSelection').style.display = 'none';
        this.whiteboard.renderer.render(this.whiteboard.strokes);
    }

    updateSelectionUI() {
        if (!this.selectedStroke) return;

        const bounds = this.selectedStroke.getBounds();
        if (!bounds) return;

        // 更新手柄位置
        const { x, y, width, height } = bounds;
        const padding = 5;

        this.handles.style.left = `${x - padding}px`;
        this.handles.style.top = `${y - padding}px`;
        this.handles.style.width = `${width + padding * 2}px`;
        this.handles.style.height = `${height + padding * 2}px`;

        // 应用旋转到手柄容器
        // 注意：这里我们简化处理，手柄框永远是轴对齐的包围盒
        // 如果要支持旋转的包围盒，需要更复杂的矩阵变换逻辑

        // 更新属性面板
        document.getElementById('rotationValue').textContent = `${Math.round(this.selectedStroke.rotation)}°`;
        document.getElementById('scaleValue').textContent = `${Math.round(this.selectedStroke.scale * 100)}%`;
        document.getElementById('rotationAngle').value = this.selectedStroke.rotation;
        document.getElementById('scaleRatio').value = this.selectedStroke.scale * 100;
    }
}

window.SelectTool = SelectTool;
