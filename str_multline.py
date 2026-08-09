import string, json
from comfy_api.latest import io

class StringMultiline(io.ComfyNode):
    @classmethod
    def define_schema(cls):
        return io.Schema(
            node_id="FN_StringMultiline",
            search_aliases=["text", "string", "text multiline", "string multiline", "named text"],
            display_name="Named Text (Multiline)",
            category="Friendly Nodes/Text",
            inputs=[
                io.String.Input("key", multiline=False, display_name="Name"),
                io.String.Input("value", multiline=True, display_name="Value")
            ],
            outputs=[io.String.Output("text")],
        )

    @classmethod
    def execute(cls, key: str, value: str) -> io.NodeOutput:
        rs = value
        if key.strip():
            # 用 JSON 打包 key 和 value
            data = {"__fn_key__": key, "value": value}
            rs = json.dumps(data, ensure_ascii=False)
        return io.NodeOutput(rs)