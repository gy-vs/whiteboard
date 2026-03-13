/**
 * 橡皮擦工具
 * 实现笔迹分割逻辑
 */
class EraserTool extends BaseTool {
    constructor(whiteboard) {
        super(whiteboard);
        this.eraserSize = 20;
    }

    onMouseDown(e) {
        this.isDrawing = true;
        this.whiteboard.historyManager.saveState();
        this.erase(e);
    }

    onMouseMove(e) {
        // 显示橡皮擦光标
        this.drawCursor(e);

        if (!this.isDrawing) return;
        this.erase(e);
    }

    onMouseUp(e) {
        this.isDrawing = false;
        // 使用逻辑尺寸清除临时画布
        const width = this.tempCanvas.width / (window.devicePixelRatio || 1);
        const height = this.tempCanvas.height / (window.devicePixelRatio || 1);
        this.tempCtx.clearRect(0, 0, width, height);
    }

    drawCursor(e) {
        const point = this.getPoint(e);
        // 使用逻辑尺寸清除临时画布
        const width = this.tempCanvas.width / (window.devicePixelRatio || 1);
        const height = this.tempCanvas.height / (window.devicePixelRatio || 1);
        this.tempCtx.clearRect(0, 0, width, height);

        this.tempCtx.beginPath();
        this.tempCtx.arc(point.x, point.y, this.whiteboard.settings.eraserSize / 2, 0, Math.PI * 2);
        this.tempCtx.strokeStyle = '#000';
        this.tempCtx.lineWidth = 1;
        this.tempCtx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        this.tempCtx.fill();
        this.tempCtx.stroke();
    }

    erase(e) {
        const point = this.getPoint(e);
        const radius = this.whiteboard.settings.eraserSize / 2;
        let modified = false;
        const newStrokes = [];

        // 遍历所有笔迹
        for (const stroke of this.whiteboard.strokes) {
            if (this.shouldSplitStroke(stroke, point, radius)) {
                // 分割笔迹
                const fragments = this.splitStroke(stroke, point, radius);
                newStrokes.push(...fragments);
                modified = true;
            } else {
                newStrokes.push(stroke);
            }
        }

        if (modified) {
            this.whiteboard.strokes = newStrokes;
            this.whiteboard.renderer.render(this.whiteboard.strokes);
        }
    }

    /**
     * 判断笔迹是否需要分割
     */
    shouldSplitStroke(stroke, eraserCenter, radius) {
        // 简单检测：如果有点在橡皮擦范围内，则需要处理
        const points = stroke.getRenderPoints();
        const r2 = radius * radius;

        for (let i = 0; i < points.length; i++) {
            const p = points[i];
            const dx = p.x - eraserCenter.x;
            const dy = p.y - eraserCenter.y;
            if (dx * dx + dy * dy <= r2) {
                return true;
            }
        }
        return false;
    }

    /**
     * 分割笔迹
     * 将一条笔迹分割成多条（擦除中间部分）
     */
    splitStroke(stroke, eraserCenter, radius) {
        const points = stroke.getRenderPoints();
        const r2 = radius * radius;
        const fragments = [];
        let currentPoints = [];

        // 继承原有属性，但重置变换，因为我们将使用变换后的点作为新笔迹的原始点
        const createFragment = (pts) => {
            if (pts.length < 2) return; // 忽略单个点
            const newStroke = new Stroke(pts, {
                color: stroke.color,
                width: stroke.width,
                opacity: stroke.opacity
            });
            fragments.push(newStroke);
        };

        for (const p of points) {
            const dx = p.x - eraserCenter.x;
            const dy = p.y - eraserCenter.y;
            const isInside = dx * dx + dy * dy <= r2;

            if (isInside) {
                // 如果点在橡皮擦内，结束当前片段
                if (currentPoints.length > 0) {
                    createFragment(currentPoints);
                    currentPoints = [];
                }
            } else {
                // 如果点在橡皮擦外，加入当前片段
                // 注意：这里我们使用变换后的点创建新对象，所以新对象初始变换为默认值
                currentPoints.push(new Point(p.x, p.y, p.pressure));
            }
        }

        // 处理最后一个片段
        if (currentPoints.length > 0) {
            createFragment(currentPoints);
        }

        return fragments;
    }

    /**
     * 工具切换时清理
     */
    deselect() {
        // 清除临时画布上的橡皮擦光标
        const width = this.tempCanvas.width / (window.devicePixelRatio || 1);
        const height = this.tempCanvas.height / (window.devicePixelRatio || 1);
        this.tempCtx.clearRect(0, 0, width, height);
    }
}

window.EraserTool = EraserTool;
