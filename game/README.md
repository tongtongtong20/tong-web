# 地貌漫游

打开 index.html 即可运行，无需安装依赖。已有页面请刷新。

## 地貌首页

打开 index.html 进入地貌首页。滚轮在人物、俯视和近地视角之间切换，横向拖动可以转动地貌。俯视时可先点选地貌，近地时点击模型进入对应的关卡。关卡右上角的地图按钮保存当前位置并返回地貌首页。首页和关卡在同一个游戏画面内切换。素材仍在加载时，云雾在画面完全盖住后等候，素材就绪再散开。

## 图鉴编辑器（2026-10-09）

双击 editor.html → 点击“图鉴编辑器”。整本书统一画布，支持跨页拖动、缩放、旋转、双击修改文字，自动保存，并支持 JSON 导入导出。独立音频编辑器入口为 audio-dev.html，使用说明见 AUDIO-EDITOR.md。完整使用说明见 [EDITOR.md](EDITOR.md)。普通玩家继续打开 index.html，不显示编辑入口。

## 操作

- A / D 或左右方向键：沿现有路线移动；R：重新开始当前关卡，不清除图鉴数据。
- 左上角返回：通过云雾进入顺序中的上一章节。
- 设置 → 地图：选择八个章节，喀斯特默认进入表层。
- 设置 → 退出：暂停探索并显示退出界面；“继续探索”回到原位置，不关闭浏览器标签页。
- 点击白色探索点：打开空白双页图鉴；‹ / › 切换当前场景三个探索点的内容槽，× 或 Escape 关闭。打开菜单或图鉴时暂停移动。

顺序仍为：丹霞 → 冰川 → 沙漠 → 喀斯特（表层 → 下洞 → 溶洞）→ 雅丹 → 海峡 → 黄土 → 火山。

## 本轮增量范围

未执行路线图识别、自动寻路、整条路线重算。chapter-config.js 原文件保留；annotation-updates.js 单独记录人工读取的新标注：

| 场景 | 局部修改 |
| --- | --- |
| 沙漠 | 出现点移到 x=270；x≈1635 草丛遮挡；三个探索点 |
| 雅丹 | x=115 左侧高台出现，接入原路线；x>1874 局部进入右侧洞口，洞内遮住人物后转场；三个探索点 |
| 冰川 | x=275 出现；仅按新增黄线覆盖指定路段高度，原路径数组不变；取消出口冰岩遮挡；三个探索点 |
| 黄土 | x=85 出现，修正入口植被遮挡；三个探索点 |
| 丹霞 | x=291 出现；出口前景草丛遮挡；三个探索点 |
| 海峡 | 仅修正出口草丛遮挡；三个探索点 |
| 火山 | 只增加三个探索点 |
| 喀斯特表层 / 溶洞 | 各增加三个探索点，原地图配置完全不变 |

冰川黄色标注跨越主要道路，因此将这条明确标出的修正作为独立 pathPatches 区间，未覆盖旧 path 数组；区间左端接回原节点。雅丹中段原节点与插值结果保持一致。所有白点按参考图 2048×768 坐标记录，地下点另使用原洞穴世界偏移。

旧标注保存在 references/routes；本轮标注另存于 references/annotations-2026-10-03，不会作为背景载入。修改前配置快照为 references/pre-annotation-scenes.json；完整工作备份位于项目 work/before-discovery-update。

## 转场与原系统保护

普通关卡、返回、地图选择共用 1.4 秒云雾：四周聚拢 → 完全不透明 → 中点切换 → 向四周散开。仍是独立关卡，不融合背景。一般关卡人物完全出画后触发；雅丹按新标注在洞口内部遮住人物后触发。

喀斯特内部的 4.2 秒 CaveTransition、路线、洞口、镜头、接缝，人物尺寸、八帧动画、16 FPS、镜像、移动参数均保留。config.js、ground-path.js、cave-transition.js、scene-transition.js、camera-controller.js、player-controller.js、player-animator.js、physics.js 及全部原始素材通过原校验清单。火山与喀斯特两层的场景配置也与修改前深度比较一致。

## 探索点与内容接口

DISCOVERY_POINTS 按场景保存 27 个点，每个点有独立 id、contentId、x、y。白色核心、柔和光晕及轻微浮动的周期为 1.8 秒；悬停或靠近增强。所有可见点均可点击，不要求角色走到点所在山体或水池。

图鉴开合约 0.6 秒，宽 80%、高 76%，背景轻微压暗。当前内容为空，不包含正式科普文字、图片或音频。未来可注入：

```js
surfaceDemo.guide.register('danxia.1', {
  title: '',
  image: '',
  text: '',
  audio: ''
});
```

标题/正文按纯文本处理，image 为图片地址。audio 只保留接口，本轮不自动播放。上一页/下一页对应当前场景的三个内容槽。

## 检查

```sh
node tests/exploration.cjs
node tests/chapters.cjs
node tests/integrity.cjs
node tests/annotations.cjs
```

以上全部通过。Chrome 实际检查：完整八章九场景行走、七次普通云雾转场、原下洞过程、27 点配置、点击和图鉴动画/翻页/暂停、八章菜单、返回、退出/继续、三种视口和像素比例，无 JavaScript 异常。完整流程测试临时提高浏览器内速度以缩短遍历；交付配置仍为原 105 像素/秒。局部遮挡与云雾、图鉴截图保存在项目 work/discovery-*.png。

### New map effect convention
For newly added map effects, breaking the map obstacle unlocks and starts the effect automatically. Use E to toggle the unlocked effect; persist obstacle destruction with ObstacleMemory and reset only through R.

