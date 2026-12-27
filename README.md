# 雪线交锋 · Frostline

一款用 Three.js 制作的第一人称高原遭遇战游戏。沿加勒万河谷的河岸推进，或在藏南山口的湖岸与坡地间自由探索。游戏为单人对战，队友和对手由电脑控制。地图经过缩放，装备参数、阵地与对局均为虚构。

**[下载单文件游戏（免解压）](dist/雪线交锋.html)** · [备用下载（ZIP）](https://github.com/hxing7482-blip/frostline/archive/refs/heads/main.zip)

1. 点上方单文件链接，在 GitHub 文件页右上角点 **↓ Download raw file**（下载原始文件）。直接点 **Raw** 或 **View raw** 可能会看到源代码。
2. 双击下载好的 `雪线交锋.html`，用支持 WebGL 2 的浏览器打开即可。无需安装 Node.js 或启动服务器。

**遇到 503 或找不到下载按钮？** 请用上面的备用下载。解压后打开 `frostline-main/dist/雪线交锋.html`，单独复制这个文件也能玩。手机建议横屏，首次游玩可先将双方人数设为 20。

![游戏封面，雪山与河谷中的战士](assets/china.jpg)

## 第一局

1. 在「行动部署」选择地图。双方人数可分别设置为 20 至 400 人。
2. 点「选择冷兵器」，选好武器后点「进入战场」。也可以选「自由探索」熟悉地图和载具。
3. 对战前 3 分钟只用冷兵器。之后，玩家或电脑打响第一枪，双方进入火力交战。每局最长 6 分钟，先达到目标分数或时间结束时领先的一方获胜。

| 操作 | 键鼠 |
| --- | --- |
| 移动、冲刺、转向 | WASD、Shift、鼠标 |
| 连击或开火、重击或瞄准 | 左键、右键 |
| 跳跃、飞踹 | 空格、空中按左键 |
| 换武器、装填 | 鼠标滚轮、R |
| 上下载具、直升机升降 | E、空格 / C |
| 地图、暂停 | M、P |

装备和积分保存在当前浏览器。游戏的冲锋和宣誓台词只调用匹配的本地中文男声，找不到合适的音色时显示字幕。点击档案中的外部报道链接才会打开相关网站。

## 从源码构建

使用 Node.js 24 和 npm，在仓库根目录运行以下命令。

```sh
npm ci
npm test
npm run build
```

输出为 [dist/雪线交锋.html](dist/雪线交锋.html)。默认构建使用仓库内的地形数据，自动生成两张地图，不下载照片或地形瓦片。测试覆盖对局、人数设置、队友行为、武器切换、载具与碰撞，不包含 GPU 渲染测试。

- [src/main.mjs](src/main.mjs) 负责菜单、输入和对局流程，[src/match.mjs](src/match.mjs) 负责对局规则。
- [src/field.mjs](src/field.mjs) 定义地形，[maps.mjs](maps.mjs) 据此绘制地图。[relief.mjs](relief.mjs) 是高程导入脚本，普通构建无需执行。
- [src/archive.mjs](src/archive.mjs) 展示人物事迹与岩壁题字。公开版使用姓名牌和游戏绘制的题字。拥有相应图片使用权的开发者可按 [build.mjs](build.mjs) 列出的文件名自行放入本地照片，执行 `npm run build:local`。这个命令只写入根目录的个人版 HTML，不更新公开版。

## 许可和来源

原创游戏代码及随仓库提供的原创美术和音效按 [GNU GPL 第 3 版](LICENSE)（`GPL-3.0-only`）发布。分发修改版时请保留许可声明并按许可证提供对应源码。第三方组件与数据遵循各自的许可和署名要求。

- [Three.js](https://github.com/mrdoob/three.js/blob/r180/LICENSE) 使用 MIT 许可，构建产物包含其许可声明。[esbuild](https://github.com/evanw/esbuild/blob/v0.27.7/LICENSE.md) 仅用于构建。
- 高程表由 [Mapzen Terrain Tiles / Skadi](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) 重采样而成。SRTM data courtesy of the U.S. Geological Survey.
- 游戏封面、天空和材质由 ImageGen 辅助制作。欢呼和受击音效由 Sound 生成。系统语音库未打包。
- 人物事迹参考[新华网所载央视新闻报道](https://www.xinhuanet.com/mil/2021-02/19/c_1211031254.htm)。[央视军事照片（新浪转载）](https://news.sina.com.cn/c/2021-02-20/doc-ikftpnny8505368.shtml)仅提供来源链接，原照片及两张实景原图未随仓库发布。
