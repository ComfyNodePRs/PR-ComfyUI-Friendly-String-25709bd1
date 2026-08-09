import string, json, re
from comfy_api.latest import io

class StringFormat(io.ComfyNode):

    @classmethod
    def define_schema(cls) -> io.Schema:
        autogrow = io.Autogrow.TemplateNames(
            input=io.String.Input("value"),
            names=list(string.ascii_lowercase),
            min=0,
        )
        return io.Schema(
            node_id="FN_StringFormat",
            display_name="Format Text",
            category="Friendly Nodes/Text",
            search_aliases=["string", "format"],
            description="Same as Python's string format method.",
            inputs=[
                io.Autogrow.Input("values", template=autogrow),
                io.String.Input("load_text", default="", multiline=False, display_name=""),
                io.String.Input("f_string", default="", multiline=True, display_name="Format Template"),
                io.Boolean.Input("clean_delimiters", default=True, display_name="Clean Delimiters"),
                io.String.Input("custom_delimiters", default=",", multiline=False, display_name="Custom Delimiters"),
            ],
            outputs=[
                io.String.Output(),
            ],
            
        )

    @classmethod
    def execute(cls, values: io.Autogrow.Type, load_text: str, f_string: str, clean_delimiters: bool, custom_delimiters: str) -> io.NodeOutput:

        # print("load_text", type(load_text), load_text)


        pattern = f"{re.escape(custom_delimiters)}[,\\s]+{re.escape(custom_delimiters)}"

        #### 整合模版字符串
        try:
            f_str_load = json.loads(load_text).get("text", "").strip()
            if f_str_load != "":
                if f_string.strip() == "":
                    f_string = f_str_load
                else:
                    f_string = f_string.replace("{LT}", f"{custom_delimiters} {f_str_load}{custom_delimiters} ")
                f_string = re.sub(pattern, custom_delimiters, f_string)
        except Exception:
            pass
        

        #### 收集输入
        fmt_dict = {}
        for slot_name, val in values.items():
            fmt_dict[slot_name] = val

            if isinstance(val, str) and val.startswith("{"):
                try:
                    item = json.loads(val)
                    if isinstance(item, dict):                        
                        v = item.get("value", "").strip()
                        fmt_dict[slot_name] = v
                        if v == "":
                            continue                        

                        custom_key = str(item.get("__fn_key__", "")).strip()
                        if custom_key:
                            if custom_key in fmt_dict:
                                old = fmt_dict[custom_key]
                                # 已经存在时，用 custom_delimiters 拼接
                                if old != "":
                                    v = f"{old}{custom_delimiters} {v}"

                            fmt_dict[custom_key] = v

                except Exception:
                    pass
        

        #### 格式化文本
        # 1. 先把 \{ 和 \} 替换为临时占位符
        TEMP_LEFT = "\x00"  # 或者用其他不可能出现的字符
        TEMP_RIGHT = "\x01"

        f_string_temp = f_string.replace("\\{", TEMP_LEFT).replace("\\}", TEMP_RIGHT)
    
        # 2. 正常替换 {xxx}
        result = re.sub(
            r'\{([^{}]*)\}',
            lambda m: m.group(1) if m.group(1) == "" else str(fmt_dict.get(m.group(1), "")),
            f_string_temp
        ).strip()

        # 3. 把占位符替换回 { 和 }
        result = result.replace(TEMP_LEFT, "{").replace(TEMP_RIGHT, "}")

        #### 清理多余分隔符
        if clean_delimiters:
            result = re.sub(pattern, custom_delimiters, result)
        
        # print(result)

        return io.NodeOutput(result)