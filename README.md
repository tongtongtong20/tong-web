# 中国地貌探索游戏

完整游戏和本地编辑器源码在 game/。公开站点只发布玩家页面，不发布编辑器入口。

首次发布：创建 Public 仓库，将这些文件放在仓库根目录（包含 .github），在 Settings → Pages 将 Source 设为 GitHub Actions，然后运行 Publish game to GitHub Pages。最终网址以部署任务输出为准。

更新：将最新本地项目同步到 game/，提交并推送到 main。GitHub Actions 会自动更新原网址。

本地预览：python -m http.server 8000 --directory game

本地浏览器中保存的自定义图鉴与音频不包含在文件包中。
