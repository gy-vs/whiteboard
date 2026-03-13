/**
 * 点坐标类
 */
class Point {
    constructor(x, y, pressure = 0.5) {
        this.x = x;
        this.y = y;
        this.pressure = pressure; // 压感
        this.timestamp = Date.now();
    }

    clone() {
        return new Point(this.x, this.y, this.pressure);
    }

    // 旋转点
    rotate(angle, center) {
        const rad = angle * Math.PI / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        const dx = this.x - center.x;
        const dy = this.y - center.y;

        return new Point(
            center.x + dx * cos - dy * sin,
            center.y + dx * sin + dy * cos,
            this.pressure
        );
    }
}

window.Point = Point;
