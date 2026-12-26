# 鳳啟東方 R11 入口接驳候选

生产发布待 Founder 批准。本分支承载 R11 入口代码及部署准备。代码路径为 `apps/digital-museum/r11/`，二进制素材从已校验的审阅包组装。

1. 获取 [PO-R11-Entrance-WebGL-Review.zip](https://chatgpt.com/library?file_id=libfile_3607b117f1a08191afce6dee699a0b67&account_id=personal)。
2. 在本目录使用 Python 3.11 或更新版本运行 `python3 prepare_release.py /path/to/PO-R11-Entrance-WebGL-Review.zip ./dist-r11`。
3. 先在隔离环境以 `dist-r11` 作为静态根目录，入口为 `index.html`。本地可用 `python3 -m http.server --bind 127.0.0.1 --directory dist-r11 8080`。
4. 验收时检查入口、展馆导航、LOGO、凤凰 GLB、森林 GLB、滑门及茶庭。核对低负载模式、减少动态效果及直接入馆。茶庭陈设为动线简模，奉茶为审样图。
5. 为生产发布保留当前静态目录及指向它的配置。批准后由部署方切换到新根目录，验收异常时恢复旧目录与配置。生产前确认公开展示的素材范围。

审阅 ZIP SHA-256

`cadb98f0d682f6b9feb3232369af90c1e089db29f6e1305cb6be5064f4906c13`
