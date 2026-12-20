# dsh-folder-link-reveal

为 DeepSeek Harness Desktop 消息中的文件夹链接补上一个可用的 Windows 右键菜单项：**打开所在文件夹并选中**。

> 非官方社区插件，与 DeepSeek 无关联。当前验证环境：DSH Desktop `0.3.0-rc.4`（Windows x64）。

English: adds a working “Open parent folder and select” context-menu action for Markdown folder links in DeepSeek Harness Desktop on Windows.

## 安装前后对比

| 安装前 | 安装后 |
| --- | --- |
| ![安装前：右键文件夹链接时，原有的“在文件夹显示”为灰色、无法点击](docs/before.png) | ![安装后：菜单顶部出现可用的“打开所在文件夹并选中”](docs/after.png) |

两张图都是 DSH Desktop `0.3.0-rc.4` 在 Windows 下的实际右键菜单截图：左图是安装前的“备份文件夹”链接，右图是启用本插件后的文件夹链接。

## 解决什么问题

- DSH 内置的文件右键菜单只接受普通文件。对文件夹链接，它仍然显示“在文件夹显示”等条目，但条目禁用、无法触发。
- 本插件保留内置菜单不动，仅对 Host 判定为确实存在的目录链接增加一条可用的“打开所在文件夹并选中”。内置的灰色条目仍会保留。
- 顺带兼容旧式带前导斜杠的 Windows 盘符路径（例如 `/F:/AI/某个文件夹`），会把开头的 `/` 去掉后再交给 Host 验证。
- 普通文件链接、不存在的路径、符号链接目录及其他非目录目标不会得到这个条目，所以现有文件菜单行为不变。

## 安装

需要 DSH Desktop 的 Windows 桌面版（当前按 `0.3.0-rc.4` 的客户端接口编写和验证）。

1. 把这个仓库放到本机的一个目录里。
2. 在 DSH 的插件管理中，把该目录（包含 `package.json` 的文件夹）作为本地 bundle 安装并启用。
3. 如果当前会话页面已经打开，刷新页面或重新打开 DSH 后即可看到新的菜单项。

插件不需要构建，也没有运行时 npm 依赖。安装后它是一个普通的本机 profile bundle，不会修改 DSH 的安装文件。

## 工作方式

- 插件只注册到 Host 的 `file` 右键目标，入口范围继承宿主：包括已完成的助手消息中的 Markdown 文件链接、内联文件提及，以及宿主以文件目标打开的路径菜单。普通文本或代码块中的纯路径、上传图片预览和工具图片画廊不在范围内。
- 用 DSH 已有的 `workspaceFiles.stat` 确认 Host 将目标报告为目录（返回 `not-regular-file`、`kind: directory`），再用已有的 `desktopFiles.open(..., action: 'reveal')` 让 Host 验证路径并让 Windows 资源管理器**打开父目录并选中该文件夹**，不是进入该文件夹浏览。预检只读取路径元数据，不读取或修改目录内容。
- 点击后如果 Host 拒绝或调用失败，会显示“无法打开所在文件夹，请重试”。预检失败、权限不足或路径不属于 Host 可验证范围时，该条目不会显示。
- 不改 DSH 安装文件，不改内置菜单的注册项，也不需要新增权限。

## 范围与限制

- 当前针对 DSH Desktop `0.3.0-rc.4` 的 Windows 本地桌面环境。
- 只处理**文件夹**链接，不含符号链接或 Windows junction 目录。上传图片预览和工具图片画廊的“显示位置”属于另一个 Host API 限制，不在本插件的改动范围内。
- DSH 更新后如果客户端接口发生变化，可能需要重新验证并适配。

## 文件

- [client.js](./client.js) — 右键菜单贡献、目录识别与路径规范化
- [locale/zh.json](./locale/zh.json)、[locale/en.json](./locale/en.json) — 插件管理页显示的名称和说明
- [icon.svg](./icon.svg) — 插件图标
- [cordis.patch.yml](./cordis.patch.yml) — 本地 bundle 插入声明
- [docs/before.png](./docs/before.png)、[docs/after.png](./docs/after.png) — 安装前、安装后的右键菜单截图

## 许可

[MIT](./LICENSE)

相关反馈：[deepseek-ai/deepseek-harness#16172](https://github.com/deepseek-ai/deepseek-harness/discussions/16172)
