/**
 * 画笔工具
 */
class PenTool extends BaseTool {
    constructor(whiteboard) {
        super(whiteboard);
        this.currentStroke = null;
    }

    onMouseDown(e) {
        this.isDrawing = true;
        const point = this.clampPoint(this.getPoint(e));

        // 创建新笔迹
        this.currentStroke = new Stroke([point], {
            color: this.whiteboard.settings.color,
            width: this.whiteboard.settings.width,
            opacity: this.whiteboard.settings.opacity / 100
        });

        // 记录历史
        this.whiteboard.historyManager.saveState();

        // 开始绘制
        this.drawTemp();
    }

    onMouseMove(e) {
        if (!this.isDrawing || !this.currentStroke) return;

        const point = this.clampPoint(this.getPoint(e));
        this.currentStroke.addPoint(point);
        this.drawTemp();
    }

    onMouseUp(e) {
        if (!this.isDrawing) return;
        this.isDrawing = false;

        if (this.currentStroke) {
            // 将临时笔迹添加到主画布
            this.whiteboard.addStroke(this.currentStroke);
            this.currentStroke = null;

            // 清空临时画布（使用逻辑尺寸）
            const width = this.tempCanvas.width / (window.devicePixelRatio || 1);
            const height = this.tempCanvas.height / (window.devicePixelRatio || 1);
            this.tempCtx.clearRect(0, 0, width, height);

            // addStroke 方法内部已经会调用 render，这里不需要重复调用
        }
    }

    drawTemp() {
        // 使用逻辑尺寸清除临时画布
        const width = this.tempCanvas.width / (window.devicePixelRatio || 1);
        const height = this.tempCanvas.height / (window.devicePixelRatio || 1);
        this.tempCtx.clearRect(0, 0, width, height);
        this.whiteboard.renderer.renderStroke(this.tempCtx, this.currentStroke);
    }

    /**
     * 工具切换时清理
     */
    deselect() {
        // 如果正在绘制，取消当前笔迹
        if (this.isDrawing && this.currentStroke) {
            this.currentStroke = null;
            this.isDrawing = false;
        }
        // 清除临时画布
        const width = this.tempCanvas.width / (window.devicePixelRatio || 1);
        const height = this.tempCanvas.height / (window.devicePixelRatio || 1);
        this.tempCtx.clearRect(0, 0, width, height);
    }
}

window.PenTool = PenTool;
