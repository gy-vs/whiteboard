# 1 How to Run

### 本地运行
直接用浏览器打开 `src/index.html` 即可预览。

### Docker 运行
确保已安装 Docker 和 Docker Compose。

```bash
# 构建并启动
docker compose up -d --build

# 访问
# 打开浏览器访问 http://localhost:8080
```
# 2 Services

| 服务名称 | 端口 | 描述 |
|:---:|:---:|:---|
| whiteboard | 8080 | 前端静态资源服务 (Nginx) |

# 3 测试账号

本项目为纯前端应用，无后端登录系统，无需测试账号。直接访问即可使用所有功能。

# 4 题目内容
使用原生javascript+html+css写一个白板，实现画笔、橡皮擦、选择编辑功能。要求：每个笔迹都是一个单独的对象，被橡皮擦擦除后剩余的部分作为一个新的对象能被单独选中，选中后可以移动、缩放、旋转

### 功能特性

1.  **自由绘制**：支持压感模拟（速度相关），提供多种颜色和线宽选择。
2.  **对象管理**：每个笔迹都是独立对象，支持后续编辑。
3.  **智能橡皮擦**：
    *   基于几何算法的笔迹分割。
    *   擦除笔迹中间部分后，剩余部分会自动分割为新的独立对象。
4.  **选择与变换**：
    *   点击选中任意笔迹。
    *   支持**移动**、**旋转**、**缩放**操作。
    *   提供可视化控制手柄。
5.  **撤销/重做**：支持无限级历史记录回溯（受内存限制）。
6.  **交互体验**：
    *   全屏响应式布局。
    *   深色/浅色主题适配的 UI 设计。
    *   Toast 消息提示。

### 技术栈

*   **Core**: Native JavaScript (ES6+)
*   **Rendering**: HTML5 Canvas 2D API
*   **Styling**: CSS3 (Variables, Flexbox, Grid)
*   **Build/Deploy**: Docker, Nginx

### 项目结构

```
.
├── docker-compose.yml          # Docker Compose 配置
├── frontend-admin/             # 前端项目目录
│   ├── Dockerfile              # Docker 构建文件
│   ├── nginx.conf              # Nginx 配置
│   └── src/                    # 源码目录
│       ├── index.html          # 入口 HTML
│       ├── css/                # 样式文件 (模块化)
│       │   ├── variables.css   # CSS 变量定义
│       │   ├── base.css        # 基础样式
│       │   ├── canvas.css      # 画布样式
│       │   ├── toolbar.css     # 工具栏样式
│       │   ├── modal.css       # 弹窗样式
│       │   └── toast.css       # 提示消息样式
│       └── js/                 # 脚本文件
│           ├── app.js          # 应用入口
│           ├── canvas/         # 渲染引擎
│           │   ├── CanvasRenderer.js  # 画布渲染器
│           │   └── Whiteboard.js      # 白板主控制器
│           ├── core/           # 核心数据模型
│           │   ├── Point.js    # 点对象
│           │   ├── Stroke.js   # 笔迹对象
│           │   └── HistoryManager.js  # 历史记录管理
│           ├── tools/          # 工具类
│           │   ├── BaseTool.js    # 工具基类
│           │   ├── PenTool.js     # 画笔工具
│           │   ├── EraserTool.js  # 橡皮擦工具
│           │   └── SelectTool.js  # 选择工具
│           └── utils/          # 工具函数
│               ├── dom.js      # DOM 操作
│               ├── math.js     # 数学计算
│               └── toast.js    # Toast 提示
└── README.md                   # 项目文档
```

### 核心算法说明

*   **笔迹存储**：笔迹存储为一系列点坐标 `{x, y, pressure}`，渲染时使用二次贝塞尔曲线进行平滑。
*   **橡皮擦分割**：当橡皮擦经过笔迹时，计算笔迹点与橡皮擦圆心的距离。如果在范围内，则将笔迹打断，未被擦除的点序列重新组合成新的 `Stroke` 对象。
*   **碰撞检测**：
    *   粗略检测：AABB 包围盒检测。
    *   精确检测：点到线段距离算法。
*   **变换矩阵**：虽然未使用 DOM 矩阵，但通过手动计算旋转和平移公式 `x' = x*cos(θ) - y*sin(θ)` 实现了对象的局部坐标变换。
