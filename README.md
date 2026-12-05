# 地底断电 / Pump Blackout

**English:** A short original top-down shooter demo (2 playable sections) in plain HTML / CSS / Canvas 2D / JavaScript. No build step, no dependencies, no backend. [Play the live demo →](https://schlample.github.io/pump-blackout/)

原创俯视角射击试玩（DEMO）。原生 HTML、CSS、Canvas 2D 和 JavaScript；不需要安装依赖，也没有后端。

**在线试玩：** https://schlample.github.io/pump-blackout/

![主泵房环境图（游戏素材）](dist/pump-room.webp)

> 上图是仓库里的原创环境素材 `dist/pump-room.webp`，不是实机截图。

## 两节内容

| 模式 | 目标 |
| --- | --- |
| **卸货区**（第一节） | 取枪、绕过铁网、给维修门通电并撤离；不必清场。 |
| **主泵房**（怪潮） | 启动水泵，扛过约 90 秒无预警怪潮，再从北侧撤离口离开。 |

这是可玩的 demo，不是成品商业游戏。

## 操作

| 键 | 作用 |
| --- | --- |
| WASD | 移动 |
| 鼠标 | 瞄准 / 左键射击 |
| E | 互动 |
| R | 换弹 |
| 1 / 2 | 切枪（主泵房） |
| Esc | 暂停 |

触屏设备可用画面上的方向键与按钮（横屏更佳）。

## 本地运行

任选其一：

```bash
# 推荐：本地静态服务
python -m http.server 8000 --directory dist
# 浏览器打开 http://localhost:8000
```

或直接用桌面浏览器打开 `dist/index.html`。

## 测试

```bash
node test/smoke.cjs
```

冒烟测试会在无头 Node 里跑一遍菜单、移动、碰撞、开泵/取枪、射击、换弹、撤离、死亡重开，以及卸货区完整流程。

## 文件结构

```
dist/index.html   选关、HUD、试玩入口
dist/game.js      关卡、战斗、光照、音效、绘制
dist/art-map.js   素材切片坐标
dist/*.webp       原创贴图（地面、泵组、生物等）
test/smoke.cjs    玩法冒烟测试
```

## License

MIT © schlample
