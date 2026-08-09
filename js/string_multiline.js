import { app } from "../../scripts/app.js";

app.registerExtension({
    name: "FriendlyNodes.StringMultiline",
    async nodeCreated(node) {
        // 判断是否为目标节点
        if (node.comfyClass === "FN_StringMultiline" || node.type === "FN_StringMultiline") {
            // 查找名称为 "key" 的 Widget（对应 Python 中定义的名称为 "key" 的输入）
            const keyWidget = node.widgets?.find((w) => w.name === "key");

            if (keyWidget) {
                // 备份原来的 callback 逻辑（如果有的话）
                const originalCallback = keyWidget.callback;

                // 定义值改变时的回调函数
                keyWidget.callback = function (value, ...args) {
                    if (originalCallback) {
                        originalCallback.apply(this, [value, ...args]);
                    }

                    // 如果输入了名称，则重命名节点标题；如果为空，则恢复默认名称
                    if (value && value.trim() !== "") {
                        node.title = '📝 ' + value.trim();
                    } else {
                        node.title = "Text (Multiline)"; // 这里的默认名称对应 define_schema 中的 display_name
                    }

                    // 触发画布重新渲染
                    app.graph.setDirtyCanvas(true, true);
                };

                // 初始化时如果已有 key 值，直接设置 title
                if (keyWidget.value && keyWidget.value.trim() !== "") {
                    node.title = '📝 ' + keyWidget.value.trim();
                }
            }
        }
    }
});