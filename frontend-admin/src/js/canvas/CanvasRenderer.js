/**
 * 画布渲染器
 */
class CanvasRenderer {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;
    }

    clear() {
        // 使用逻辑尺寸清除画布
        // canvas.width/height 是物理像素，但 context 已经 scale 过了
        // 所以使用 canvas 的 CSS 尺寸（逻辑尺寸）
        const width = this.canvas.width / (window.devicePixelRatio || 1);
        const height = this.canvas.height / (window.devicePixelRatio || 1);
        this.ctx.clearRect(0, 0, width, height);
    }

    render(strokes) {
        this.clear();
        // 防御性检查：确保 strokes 是数组
        if (!strokes || !Array.isArray(strokes)) {
            return;
        }
        strokes.forEach(stroke => {
            if (stroke) {
                this.renderStroke(this.ctx, stroke);
                if (stroke.isSelected) {
                    this.renderSelectionOutline(this.ctx, stroke);
                }
            }
        });
    }

    renderStroke(ctx, stroke) {
        // 防御性检查
        if (!stroke || !stroke.getRenderPoints) {
            return;
        }
        const points = stroke.getRenderPoints();
        if (!points || points.length < 2) return;

        ctx.beginPath();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = stroke.width;
        ctx.strokeStyle = stroke.color;
        ctx.globalAlpha = stroke.opacity;

        // 使用二次贝塞尔曲线平滑处理
        if (points.length === 2) {
            ctx.moveTo(points[0].x, points[0].y);
            ctx.lineTo(points[1].x, points[1].y);
        } else {
            ctx.moveTo(points[0].x, points[0].y);

            for (let i = 1; i < points.length - 1; i++) {
                const p1 = points[i];
                const p2 = points[i + 1];
                const midX = (p1.x + p2.x) / 2;
                const midY = (p1.y + p2.y) / 2;
                ctx.quadraticCurveTo(p1.x, p1.y, midX, midY);
            }

            const last = points[points.length - 1];
            ctx.lineTo(last.x, last.y);
        }

        ctx.stroke();
        ctx.globalAlpha = 1;
    }

    renderSelectionOutline(ctx, stroke) {
        const bounds = stroke.getBounds();
        if (!bounds) return;

        ctx.save();
        ctx.strokeStyle = '#2563eb'; // var(--color-primary)
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);

        const padding = 5;
        ctx.strokeRect(
            bounds.x - padding,
            bounds.y - padding,
            bounds.width + padding * 2,
            bounds.height + padding * 2
        );

        ctx.restore();
    }
}

window.CanvasRenderer = CanvasRenderer;
