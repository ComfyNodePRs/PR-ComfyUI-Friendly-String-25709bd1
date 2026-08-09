import { app } from "../../scripts/app.js";

app.registerExtension({
    name: "FriendlyNodes.StringFormat",

    async nodeCreated(node) {
        if (node.comfyClass !== "FN_StringFormat") return;

        // 找到原 load_text widget
        const oldWidgetIndex = node.widgets?.findIndex(
            w => w.name === "load_text"
        );

        if (oldWidgetIndex === -1 || oldWidgetIndex === undefined) {
            return;
        }

        // ---------------------------------------------------------------------
        // DOM
        // ---------------------------------------------------------------------

        const container = document.createElement("div");
        container.className = "flex flex-1 flex-col";

        container.innerHTML = `
            <div class="flex items-center gap-2 col-span-2 text-node-component-slot-text">
                <div
                    class="flex-shrink-0 truncate text-sm font-medium text-gray-700"
                    style="min-width: 70px;"
                >
                    模板文件
                </div>

                <div class="flex-1 relative">
                    <div
                        class="cursor-default rounded-lg transition-all
                               focus-within:ring-2 focus-within:ring-blue-400
                               focus-within:ring-opacity-50"
                    >
                        <div class="w-full">
                            <div
                                class="flex cursor-default rounded-lg transition-all
                                       focus-within:ring
                                       focus-within:ring-component-node-widget-background-highlighted"
                            >
                                <div
                                    class="w-full border-none rounded-lg flex
                                           text-base leading-none"
                                    files=""
                                >
                                    <select
                                        class="border-0 bg-component-node-widget-background
                                               outline-none cursor-pointer
                                               hover:bg-component-node-widget-background-hovered
                                               text-text-primary flex h-8 flex-1
                                               items-center justify-between
                                               rounded-l-lg"
                                        style="width: 0;"
                                    >
                                        <option value="">无</option>
                                    </select>

                                    <label
                                        class="border-0 bg-component-node-widget-background
                                               outline-none cursor-pointer
                                               hover:bg-component-node-widget-background-hovered
                                               text-text-primary relative flex size-8
                                               items-center justify-center
                                               rounded-r-lg border-l border-node-component-border"
                                    >
                                        <i
                                            class="icon-[lucide--folder-search] size-4"
                                            aria-hidden="true"
                                        ></i>

                                        <input
                                            type="file"
                                            class="absolute inset-0 -z-1 opacity-0"
                                            aria-label="上传"
                                            accept="text/*"
                                        />
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <p
                class="select-file-data text-node-component-slot-text"
                style="user-select: text; cursor: auto; display: none;"
            ></p>
        `;

        const fileInput = container.querySelector('input[type="file"]');
        const fileData = container.querySelector(".select-file-data");
        const selectDom = container.querySelector("select");

        // ---------------------------------------------------------------------
        // 数据
        //
        // data_map:
        //     运行时加载过的所有文件
        //     filename -> text
        //
        // data_str:
        //     当前真正使用的值，交给 ComfyUI 保存/执行
        // ---------------------------------------------------------------------

        let data_str = `{"name":"","text":""}`;
        const data_map = {};

        // ---------------------------------------------------------------------
        // UI helpers
        // ---------------------------------------------------------------------

        /**
         * 添加文件选项。
         *
         * 文件名就是唯一 key。
         * 同名文件不会创建重复 option。
         */
        function addOption(name) {
            if (!name) return;

            if (
                Array.from(selectDom.options).some(
                    option => option.value === name
                )
            ) {
                return;
            }

            const option = document.createElement("option");

            option.value = name;
            option.textContent = name;

            selectDom.appendChild(option);
        }

        /**
         * 更新当前选中的文件 UI 和 data_str。
         *
         * 注意：
         * data_map 是缓存池；
         * data_str 只保存当前选中的数据。
         */
        function selectFile(name) {
            const text = data_map[name];

            if (text === undefined) {
                selectDom.value = "";

                fileData.textContent = "";
                fileData.style.display = "none";

                data_str = `{"name":"","text":""}`;
            } else {
                selectDom.value = name;

                fileData.textContent = text;
                fileData.style.display = text ? "block" : "none";

                data_str = JSON.stringify({
                    name: name,
                    text: text,
                });
            }

            // 文本预览可能改变节点高度
            node.setSize(node.computeSize());
            node.setDirtyCanvas(true, true);
        }

        // ---------------------------------------------------------------------
        // 文件选择
        // ---------------------------------------------------------------------

        fileInput.addEventListener("change", async () => {
            const file = fileInput.files?.[0];

            if (!file) {
                return;
            }

            try {
                const content = (await file.text()).trim();

                // 同名文件直接覆盖
                data_map[file.name] = content;

                // 已存在则不会重复添加
                addOption(file.name);

                // 新加载的文件自动成为当前使用文件
                selectFile(file.name);

            } catch (error) {
                console.error(
                    "FN_StringFormat: 读取模板文件失败",
                    error
                );
            } finally {
                // 允许再次选择同一个文件时仍然触发 change
                fileInput.value = "";
            }
        });

        // ---------------------------------------------------------------------
        // 下拉框
        // ---------------------------------------------------------------------

        selectDom.addEventListener("change", () => {
            selectFile(selectDom.value);
        });

        // ---------------------------------------------------------------------
        // DOM Widget
        // ---------------------------------------------------------------------

        node.addDOMWidget(
            "load_text",
            "custom_combo",
            container,
            {
                /**
                 * ComfyUI 执行 / 保存 workflow 时调用。
                 */
                getValue() {
                    return data_str;
                },

                /**
                 * workflow 加载 / widget 状态恢复时调用。
                 */
                setValue(v) {
                    try {
                        const d =
                            typeof v === "string"
                                ? JSON.parse(v)
                                : v;

                        if (
                            !d ||
                            typeof d !== "object"
                        ) {
                            return;
                        }

                        const name = d.name ?? "";
                        const text = d.text ?? "";

                        // 先恢复最终状态
                        data_str = JSON.stringify({
                            name,
                            text,
                        });

                        if (!name) {
                            selectDom.value = "";

                            fileData.textContent = "";
                            fileData.style.display = "none";

                            node.setSize(node.computeSize());
                            node.setDirtyCanvas(true, true);

                            return;
                        }

                        // workflow 中保存的内容重新放入运行时缓存
                        data_map[name] = text;

                        // 恢复 select option
                        addOption(name);

                        // 恢复 UI
                        selectFile(name);

                    } catch (error) {
                        console.error(
                            "FN_StringFormat: 恢复模板数据失败",
                            v,
                            error
                        );
                    }
                },
            }
        );

        // ---------------------------------------------------------------------
        // 替换原 widget
        //
        // addDOMWidget 会把 widget 放到 node.widgets 最后。
        // 把它移动到原 load_text 所在位置。
        // ---------------------------------------------------------------------

        const domWidgetInstance = node.widgets.pop();

        node.widgets.splice(
            oldWidgetIndex,
            1,
            domWidgetInstance
        );

        // ---------------------------------------------------------------------
        // 重新计算节点尺寸
        // ---------------------------------------------------------------------

        node.setSize(node.computeSize());
        node.setDirtyCanvas(true, true);
    },
});
