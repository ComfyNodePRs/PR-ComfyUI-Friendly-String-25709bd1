from comfy_api.latest import  ComfyExtension

from .str_format import StringFormat
from .str_multline import StringMultiline

WEB_DIRECTORY = "./js"
 

class FN_Extension(ComfyExtension):
    # 必须声明为异步
    async def get_node_list(self):
        return [
            StringFormat,
            StringMultiline,
        ]

# 可以声明为异步或不是，两者都可以工作
async def comfy_entrypoint():
    return FN_Extension()