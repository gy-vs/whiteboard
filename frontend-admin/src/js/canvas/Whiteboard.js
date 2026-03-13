/**
 * 白板主控制器
 */
class Whiteboard {
    constructor() {
        this.canvas = document.getElementById('mainCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.tempCanvas = document.getElementById('tempCanvas');
        this.tempCtx = this.tempCanvas.getContext('2d');

        this.strokes = [];
        this.tools = {};
        this.currentTool = null;
        this.settings = {
            color: '#1a1a2e',
            width: 3,
            opacity: 100,
            eraserSize: 20
        };

        this.renderer = new CanvasRenderer(this.canvas, this.ctx);
        this.historyManager = new HistoryManager(this);

        this.init();
    }

    init() {
        this.resize();

        // resize 事件防抖处理
        let resizeTimer = null;
        window.addEventListener('resize', () => {
            if (resizeTimer) clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => this.resize(), 100);
        });

        // 初始化工具
        this.tools = {
            pen: new PenTool(this),
            eraser: new EraserTool(this),
            select: new SelectTool(this)
        };

        this.setTool('pen');

        // 绑定事件
        this.bindEvents();
    }

    resize() {
        const wrapper = document.getElementById('canvasWrapper');
        if (!wrapper) return;

        // 使用 offsetWidth/offsetHeight 获取 CSS 定义的尺寸（2000x1200）
        // 而不是 getBoundingClientRect 返回的视口中的渲染尺寸
        const width = wrapper.offsetWidth;
        const height = wrapper.offsetHeight;

        if (width === 0 || height === 0) {
            // 如果尺寸为0，延迟重试
            setTimeout(() => this.resize(), 100);
            return;
        }

        // 保持画布内部像素大小
        const dpr = window.devicePixelRatio || 1;

        // 设置实际像素尺寸
        this.canvas.width = width * dpr;
        this.canvas.height = height * dpr;
        this.canvas.style.width = width + 'px';
        this.canvas.style.height = height + 'px';

        // 重置 context 的 transform，然后重新 scale
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.scale(dpr, dpr);

        this.tempCanvas.width = width * dpr;
        this.tempCanvas.height = height * dpr;
        this.tempCanvas.style.width = width + 'px';
        this.tempCanvas.style.height = height + 'px';

        // 重置 temp context 的 transform，然后重新 scale
        this.tempCtx.setTransform(1, 0, 0, 1, 0, 0);
        this.tempCtx.scale(dpr, dpr);

        // 保存 devicePixelRatio 用于坐标计算
        this.dpr = dpr;

        // 保存逻辑尺寸用于坐标计算
        this.logicalWidth = width;
        this.logicalHeight = height;

        this.renderer.render(this.strokes);
    }

    bindEvents() {
        const eventLayer = this.tempCanvas; // 所有的交互事件都在最上层画布捕获
        const handles = document.getElementById('selectionHandles');

        // 鼠标/触摸事件 - 绑定到画布
        eventLayer.addEventListener('mousedown', this.handleMouseDown.bind(this));
        eventLayer.addEventListener('mousemove', this.handleMouseMove.bind(this));
        window.addEventListener('mouseup', this.handleMouseUp.bind(this));

        // 手柄事件 - 直接绑定到手柄容器
        if (handles) {
            handles.addEventListener('mousedown', (e) => {
                if (e.target.classList.contains('handle')) {
                    this.handleMouseDown(e);
                }
            });
            handles.addEventListener('mousemove', (e) => {
                if (this.currentTool && this.currentTool.transformMode) {
                    this.handleMouseMove(e);
                }
            });
        }

        // 触摸支持
        eventLayer.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (e.touches && e.touches[0]) {
                this.handleMouseDown(e.touches[0]);
            }
        }, { passive: false });
        eventLayer.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (e.touches && e.touches[0]) {
                this.handleMouseMove(e.touches[0]);
            }
        }, { passive: false });
        window.addEventListener('touchend', (e) => {
            if (e.changedTouches && e.changedTouches[0]) {
                this.handleMouseUp(e.changedTouches[0]);
            } else {
                this.handleMouseUp({});
            }
        });
    }

    getCanvasPoint(e) {
        // 防御性检查
        if (!e || typeof e.clientX !== 'number' || typeof e.clientY !== 'number') {
            return new Point(0, 0, 0.5);
        }

        // 直接使用 tempCanvas 的 getBoundingClientRect，它会返回正确的屏幕位置
        const rect = this.tempCanvas.getBoundingClientRect();

        // 计算鼠标相对于 canvas 元素的位置
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        // canvas 的 CSS 尺寸（显示尺寸）
        const cssWidth = rect.width;
        const cssHeight = rect.height;

        // canvas 的逻辑尺寸（用于绑定坐标，context 已经 scale 过了，所以用 CSS 尺寸）
        // 由于 context 已经按 dpr 缩放，我们使用的是逻辑坐标系
        // 但需要将鼠标位置从 CSS 尺寸映射到逻辑尺寸
        const wrapper = document.getElementById('canvasWrapper');
        const logicalWidth = wrapper ? wrapper.offsetWidth : cssWidth;
        const logicalHeight = wrapper ? wrapper.offsetHeight : cssHeight;

        // 将鼠标位置从 CSS 坐标映射到逻辑坐标
        const x = (mouseX / cssWidth) * logicalWidth;
        const y = (mouseY / cssHeight) * logicalHeight;

        return new Point(x, y, e.force || 0.5);
    }

    handleMouseDown(e) {
        if (this.currentTool) {
            this.currentTool.onMouseDown(e);
        }
    }

    handleMouseMove(e) {
        if (this.currentTool) {
            this.currentTool.onMouseMove(e);
        }
    }

    handleMouseUp(e) {
        if (this.currentTool) {
            this.currentTool.onMouseUp(e);
        }
    }

    setTool(toolName) {
        // 安全检查：只允许通过按钮点击调用
        if (!this._isButtonClick) {
            // 允许初始化时的调用（在 init 方法中）
            const stack = new Error().stack || '';
            if (!stack.includes('init') && !stack.includes('constructor')) {
                // 拒绝通过键盘快捷键或其他方式调用
                console.warn('工具切换被阻止：只能通过按钮点击，不允许使用键盘快捷键。调用栈:', stack);
                return;
            }
        }

        if (this.currentTool === this.tools[toolName]) return;

        // 切换前清理
        if (this.currentTool && this.currentTool.deselect) {
            this.currentTool.deselect();
        }

        this.currentTool = this.tools[toolName];

        // 更新 UI 状态
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tool === toolName);
        });

        // 显示/隐藏特定面板
        document.getElementById('panelEraser').style.display = toolName === 'eraser' ? 'block' : 'none';

        // 光标样式
        const cursor = toolName === 'select' ? 'default' : 'crosshair';
        this.canvas.style.cursor = cursor;
        this.tempCanvas.style.cursor = cursor;

        Toast.info(`已切换到${this.getToolName(toolName)}`);
    }

    getToolName(name) {
        const map = {
            'pen': '画笔',
            'eraser': '橡皮擦',
            'select': '选择工具'
        };
        return map[name] || name;
    }

    addStroke(stroke) {
        this.strokes.push(stroke);
        this.renderer.render(this.strokes);
    }

    clear() {
        this.historyManager.saveState();
        this.strokes = [];

        // 清空选择状态
        if (this.currentTool && this.currentTool.deselect) {
            this.currentTool.deselect();
        }

        this.renderer.render(this.strokes);
        Toast.success('画布已清空');
    }

    /**
     * 导出数据（用于撤销/重做）
     */
    exportData() {
        // 深拷贝所有笔迹
        return JSON.stringify(this.strokes);
    }

    /**
     * 导出为图片
     */
    exportImage() {
        try {
            // 创建一个临时 canvas 用于导出
            const exportCanvas = document.createElement('canvas');
            const exportCtx = exportCanvas.getContext('2d');

            // 使用画布的实际尺寸（2000x1200）
            const canvasWidth = 2000;
            const canvasHeight = 1200;
            const dpr = 2; // 使用 2 倍分辨率导出，获得更清晰的图片

            exportCanvas.width = canvasWidth * dpr;
            exportCanvas.height = canvasHeight * dpr;
            exportCtx.scale(dpr, dpr);

            // 设置白色背景
            exportCtx.fillStyle = '#ffffff';
            exportCtx.fillRect(0, 0, canvasWidth, canvasHeight);

            // 渲染所有笔迹到导出 canvas
            // 直接使用 exportCtx 渲染，避免 clear 方法的问题
            exportCtx.fillStyle = '#ffffff';
            exportCtx.fillRect(0, 0, canvasWidth, canvasHeight);

            // 渲染每个笔迹
            this.strokes.forEach(stroke => {
                if (stroke && stroke.getRenderPoints) {
                    const points = stroke.getRenderPoints();
                    if (!points || points.length < 2) return;

                    exportCtx.beginPath();
                    exportCtx.lineCap = 'round';
                    exportCtx.lineJoin = 'round';
                    exportCtx.lineWidth = stroke.width;
                    exportCtx.strokeStyle = stroke.color;
                    exportCtx.globalAlpha = stroke.opacity;

                    if (points.length === 2) {
                        exportCtx.moveTo(points[0].x, points[0].y);
                        exportCtx.lineTo(points[1].x, points[1].y);
                    } else {
                        exportCtx.moveTo(points[0].x, points[0].y);
                        for (let i = 1; i < points.length - 1; i++) {
                            const p1 = points[i];
                            const p2 = points[i + 1];
                            const midX = (p1.x + p2.x) / 2;
                            const midY = (p1.y + p2.y) / 2;
                            exportCtx.quadraticCurveTo(p1.x, p1.y, midX, midY);
                        }
                        const last = points[points.length - 1];
                        exportCtx.lineTo(last.x, last.y);
                    }

                    exportCtx.stroke();
                    exportCtx.globalAlpha = 1;
                }
            });

            // 转换为图片并下载
            exportCanvas.toBlob((blob) => {
                if (!blob) {
                    Toast.error('导出失败，请重试');
                    return;
                }

                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `whiteboard-${Date.now()}.png`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);

                Toast.success('图片已导出');
            }, 'image/png', 0.95);
        } catch (error) {
            console.error('Export error:', error);
            Toast.error('导出失败：' + error.message);
        }
    }

    /**
     * 导入数据
     */
    importData(json) {
        const data = JSON.parse(json);
        // 重建 Stroke 对象
        this.strokes = data.map(s => {
            const stroke = new Stroke(
                s.points.map(p => new Point(p.x, p.y, p.pressure)),
                {
                    color: s.color,
                    width: s.width,
                    opacity: s.opacity
                }
            );
            stroke.id = s.id;
            stroke.x = s.x;
            stroke.y = s.y;
            stroke.rotation = s.rotation;
            stroke.scale = s.scale;
            return stroke;
        });

        this.renderer.render(this.strokes);
    }
}

window.Whiteboard = Whiteboard;
