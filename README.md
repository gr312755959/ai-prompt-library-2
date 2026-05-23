# AI 生图案例提示词库

这是一个可部署到 EdgeOne Pages 的纯静态可视化网页，用来整理和阅读 GitHub 上的 AI 生图案例。

页面会展示每个例子的：

- 名称
- 提示词
- 结果参考图
- 自动分类
- 来源文件和原文位置
- 复制按钮

内容不会写死在 HTML 里。用户每次打开网页时，浏览器都会自动读取最新 GitHub Raw Markdown。

## 当前数据源

数据源配置在 `script.js` 顶部的 `RAW_SOURCES` 中：

- `https://raw.githubusercontent.com/freestylefly/awesome-gpt-image-2/main/docs/gallery-part-1.md`
- `https://raw.githubusercontent.com/freestylefly/awesome-gpt-image-2/main/docs/gallery-part-2.md`
- `https://raw.githubusercontent.com/ZeroLu/awesome-gpt-image/main/README.zh-CN.md`

## 本地预览

最简单的方式是直接打开 `index.html`。

也可以使用任意静态服务器：

```bash
npx serve .
```

或：

```bash
python -m http.server 8080
```

## 部署到 EdgeOne Pages

1. 把本项目提交到一个 Git 仓库。
2. 在 EdgeOne Pages 新建项目并连接该仓库。
3. 构建命令留空。
4. 输出目录填写 `./`。
5. 部署完成后访问 EdgeOne Pages 域名。

本项目只有静态文件，不需要后端、数据库、登录、密钥或付费服务。

## 为什么能自动更新

网页运行时会通过前端 `fetch` 请求 GitHub Raw Markdown，然后在浏览器中解析案例。

因此，只要原 GitHub 文件路径不变，后续新增内容后重新打开网页即可看到最新案例，不需要手动复制内容，也不需要重新部署。

## GitHub Raw 访问失败怎么办

如果 `raw.githubusercontent.com` 暂时无法访问，页面会显示：

> GitHub 内容暂时无法访问，请稍后重试

如果之前成功同步过，网页会读取 `localStorage` 中的上一次缓存，避免页面空白。

长期失败时可以检查：

- 当前网络是否能访问 `raw.githubusercontent.com`
- EdgeOne Pages 部署域名所在网络是否能访问 GitHub Raw
- 原仓库文件路径是否发生变化
- 浏览器是否禁用了跨域请求或脚本

## 如何新增其他 Markdown 数据源

打开 `script.js`，在 `RAW_SOURCES` 中新增一项：

```js
{
  id: "your-source-id",
  label: "显示名称",
  repo: "owner/repo",
  rawUrl: "https://raw.githubusercontent.com/owner/repo/main/path/to/file.md",
  githubUrl: "https://github.com/owner/repo/blob/main/path/to/file.md"
}
```

新增后重新部署项目即可。之后页面仍然会在每次打开时自动读取最新 Raw Markdown。

## 功能

- 自动同步 GitHub Raw Markdown
- 案例卡片展示结果参考图
- 详情弹窗阅读完整提示词
- 一键复制提示词
- 自动分类
- “全部”分类汇总查看
- 来源筛选
- 关键词搜索
- 完全相同提示词去重
- 缓存上一次成功同步结果
- 移动端适配
