/**
 * 笔迹对象类
 * 每一个笔画都是一个 Stroke 对象
 */
class Stroke {
    static _idCounter = 0;

    constructor(points = [], options = {}) {
        this.id = `stroke_${Date.now()}_${++Stroke._idCounter}`;
        this.points = points; // 原始点集合
        this.color = options.color || '#000000';
        this.width = options.width || 3;
        this.opacity = options.opacity || 1;

        // 变换属性
        this.x = 0;
        this.y = 0;
        this.rotation = 0; // 角度
        this.scale = 1;

        // 选中状态
        this.isSelected = false;

        // 包围盒缓存
        this._bounds = null;

        if (points.length > 0) {
            this.updateBounds();
        }
    }

    /**
     * 添加点
     */
    addPoint(point) {
        this.points.push(point);
        this._bounds = null; // 使缓存失效
    }

    /**
     * 获取变换后的点集合（用于渲染）
     */
    getRenderPoints() {
        if (this.x === 0 && this.y === 0 && this.rotation === 0 && this.scale === 1) {
            return this.points;
        }

        const center = this.getCenter();
        const rad = this.rotation * Math.PI / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        return this.points.map(p => {
            // 1. 原始位置相对于中心点
            let dx = p.x - center.x;
            let dy = p.y - center.y;

            // 2. 缩放
            dx *= this.scale;
            dy *= this.scale;

            // 3. 旋转
            const rx = dx * cos - dy * sin;
            const ry = dx * sin + dy * cos;

            // 4. 平移回原位 + 额外位移
            return {
                x: center.x + rx + this.x,
                y: center.y + ry + this.y,
                pressure: p.pressure
            };
        });
    }

    /**
     * 获取中心点（基于原始点）
     */
    getCenter() {
        if (!this._bounds) this.updateBounds();
        return {
            x: this._bounds.cx,
            y: this._bounds.cy
        };
    }

    /**
     * 更新包围盒
     */
    updateBounds() {
        this._bounds = MathUtils.getBoundingBox(this.points);
    }

    /**
     * 获取当前包围盒（应用变换后）
     */
    getBounds() {
        const renderPoints = this.getRenderPoints();
        return MathUtils.getBoundingBox(renderPoints);
    }

    /**
     * 克隆对象
     */
    clone() {
        const stroke = new Stroke(this.points.map(p => p.clone()), {
            color: this.color,
            width: this.width,
            opacity: this.opacity
        });
        stroke.x = this.x;
        stroke.y = this.y;
        stroke.rotation = this.rotation;
        stroke.scale = this.scale;
        return stroke;
    }

    /**
     * 检测点是否在笔迹上或附近
     */
    hitTest(point) {
        // 先检测包围盒，快速排除
        const bounds = this.getBounds();
        if (!bounds) return false;

        // 扩大包围盒检测范围
        const hitPadding = 10;
        if (point.x < bounds.x - hitPadding ||
            point.x > bounds.x + bounds.width + hitPadding ||
            point.y < bounds.y - hitPadding ||
            point.y > bounds.y + bounds.height + hitPadding) {
            return false;
        }

        // 精确检测：点到线段的距离
        const points = this.getRenderPoints();
        if (!points || points.length === 0) return false;

        // 单点情况：检测点到点的距离
        if (points.length === 1) {
            const dx = point.x - points[0].x;
            const dy = point.y - points[0].y;
            return Math.sqrt(dx * dx + dy * dy) <= Math.max(10, this.width);
        }

        const threshold = Math.max(5, this.width / 2); // 点击阈值

        for (let i = 0; i < points.length - 1; i++) {
            const dist = MathUtils.distanceToSegment(point, points[i], points[i + 1]);
            if (dist <= threshold) return true;
        }

        return false;
    }
}

window.Stroke = Stroke;
