/**
 * 历史记录管理器 (撤销/重做)
 */
class HistoryManager {
    constructor(canvas) {
        this.canvas = canvas;
        this.undoStack = [];
        this.redoStack = [];
        this.maxHistory = 50;
        this.lastSavedState = null; // 防止重复保存相同状态
    }

    /**
     * 保存当前状态
     */
    saveState() {
        const state = this.canvas.exportData();

        // 防止保存相同的状态
        if (state === this.lastSavedState) {
            return;
        }

        this.lastSavedState = state;
        this.undoStack.push(state);

        if (this.undoStack.length > this.maxHistory) {
            this.undoStack.shift();
        }

        // 新的操作会清空重做栈
        this.redoStack = [];
        this.updateButtons();
    }

    /**
     * 撤销
     */
    undo() {
        if (this.undoStack.length === 0) return;

        // 保存当前状态到重做栈
        const currentState = this.canvas.exportData();
        this.redoStack.push(currentState);

        // 恢复上一个状态
        const prevState = this.undoStack.pop();
        this.canvas.importData(prevState);
        this.lastSavedState = prevState;

        this.updateButtons();
        Toast.info('已撤销');
    }

    /**
     * 重做
     */
    redo() {
        if (this.redoStack.length === 0) return;

        // 保存当前状态到撤销栈
        const currentState = this.canvas.exportData();
        this.undoStack.push(currentState);

        // 恢复下一个状态
        const nextState = this.redoStack.pop();
        this.canvas.importData(nextState);
        this.lastSavedState = nextState;

        this.updateButtons();
        Toast.info('已重做');
    }

    /**
     * 清空历史记录
     */
    clear() {
        this.undoStack = [];
        this.redoStack = [];
        this.lastSavedState = null;
        this.updateButtons();
    }

    /**
     * 更新按钮状态
     */
    updateButtons() {
        const btnUndo = document.getElementById('btnUndo');
        const btnRedo = document.getElementById('btnRedo');

        if (btnUndo) btnUndo.disabled = this.undoStack.length === 0;
        if (btnRedo) btnRedo.disabled = this.redoStack.length === 0;
    }
}

window.HistoryManager = HistoryManager;
