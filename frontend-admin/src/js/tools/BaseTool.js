/**
 * 工具基类
 */
class BaseTool {
    constructor(whiteboard) {
        this.whiteboard = whiteboard;
        this.canvas = whiteboard.canvas;
        this.ctx = whiteboard.ctx;
        this.tempCanvas = whiteboard.tempCanvas;
        this.tempCtx = whiteboard.tempCtx;
        this.isDrawing = false;
    }

    onMouseDown(e) {}
    onMouseMove(e) {}
    onMouseUp(e) {}

    // 获取相对于画布的坐标
    getPoint(e) {
        return this.whiteboard.getCanvasPoint(e);
    }

    // 检查点是否在画布范围内
    isPointInBounds(point) {
        const width = this.whiteboard.logicalWidth || 2000;
        const height = this.whiteboard.logicalHeight || 1200;
        return point.x >= 0 && point.x <= width && point.y >= 0 && point.y <= height;
    }

    // 将点限制在画布范围内
    clampPoint(point) {
        const width = this.whiteboard.logicalWidth || 2000;
        const height = this.whiteboard.logicalHeight || 1200;
        return new Point(
            Math.max(0, Math.min(width, point.x)),
            Math.max(0, Math.min(height, point.y)),
            point.pressure
        );
    }
}

window.BaseTool = BaseTool;
