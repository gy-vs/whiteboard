/**
 * 几何数学工具类
 */
const MathUtils = {
    /**
     * 计算两点距离
     */
    distance(p1, p2) {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        return Math.sqrt(dx * dx + dy * dy);
    },

    /**
     * 计算两点距离的平方（避免开方运算，用于比较）
     */
    distanceSquared(p1, p2) {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        return dx * dx + dy * dy;
    },

    /**
     * 计算两点角度（弧度）
     */
    angle(p1, p2) {
        return Math.atan2(p2.y - p1.y, p2.x - p1.x);
    },

    /**
     * 点是否在矩形内（考虑旋转）
     * @param {Point} point - 待检测点
     * @param {Object} rect - 矩形对象 {x, y, width, height, rotation}
     */
    isPointInRect(point, rect) {
        // 将点转换到矩形的局部坐标系
        const cx = rect.x + rect.width / 2;
        const cy = rect.y + rect.height / 2;

        // 相对中心点坐标
        const dx = point.x - cx;
        const dy = point.y - cy;

        // 逆旋转
        const angle = -rect.rotation;
        const rx = dx * Math.cos(angle) - dy * Math.sin(angle);
        const ry = dx * Math.sin(angle) + dy * Math.cos(angle);

        return Math.abs(rx) <= rect.width / 2 && Math.abs(ry) <= rect.height / 2;
    },

    /**
     * 计算包围盒
     * @param {Array<Point>} points - 点集合
     */
    getBoundingBox(points) {
        if (!points || points.length === 0) return null;

        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;

        points.forEach(p => {
            minX = Math.min(minX, p.x);
            minY = Math.min(minY, p.y);
            maxX = Math.max(maxX, p.x);
            maxY = Math.max(maxY, p.y);
        });

        return {
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY,
            cx: minX + (maxX - minX) / 2,
            cy: minY + (maxY - minY) / 2
        };
    },

    /**
     * 简单的线段相交检测
     */
    lineIntersectsLine(p1, p2, p3, p4) {
        const det = (p2.x - p1.x) * (p4.y - p3.y) - (p4.x - p3.x) * (p2.y - p1.y);
        if (det === 0) return false;

        const lambda = ((p4.y - p3.y) * (p4.x - p1.x) + (p3.x - p4.x) * (p4.y - p1.y)) / det;
        const gamma = ((p1.y - p2.y) * (p4.x - p1.x) + (p2.x - p1.x) * (p4.y - p1.y)) / det;

        return (0 < lambda && lambda < 1) && (0 < gamma && gamma < 1);
    },

    /**
     * 点到线段的最短距离
     */
    distanceToSegment(p, v, w) {
        const l2 = MathUtils.distance(v, w) ** 2;
        if (l2 === 0) return MathUtils.distance(p, v);

        let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
        t = Math.max(0, Math.min(1, t));

        const projection = {
            x: v.x + t * (w.x - v.x),
            y: v.y + t * (w.y - v.y)
        };

        return MathUtils.distance(p, projection);
    }
};

window.MathUtils = MathUtils;
