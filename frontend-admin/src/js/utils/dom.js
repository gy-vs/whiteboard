/**
 * DOM 操作工具类
 */
const DOM = {
    /**
     * 选择单个元素
     */
    $(selector) {
        return document.querySelector(selector);
    },

    /**
     * 选择多个元素
     */
    $$(selector) {
        return document.querySelectorAll(selector);
    },

    /**
     * 绑定事件
     */
    on(element, event, handler) {
        if (element) {
            element.addEventListener(event, handler);
        }
    },

    /**
     * 解绑事件
     */
    off(element, event, handler) {
        if (element) {
            element.removeEventListener(event, handler);
        }
    }
};

window.DOM = DOM;
