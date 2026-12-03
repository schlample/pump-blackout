# 地底断电 / Pump Blackout

原创俯视角射击试玩（DEMO 05）。包含第一节「卸货区」和独立的「主泵房」怪潮模式。原生 HTML、CSS、Canvas 2D 和 JavaScript，不需要安装依赖，也没有后端。

## 运行

双击 `dist/index.html` 用桌面浏览器打开；也可以在仓库根目录运行 `python -m http.server 8000 --directory dist`，再访问 `http://localhost:8000`。

- **卸货区**：取枪、绕过铁网、给维修门通电并撤离，不必清场。
- **主泵房**：启动水泵，扛过 90 秒的无预警怪潮，前往撤离口。
- **操作**：WASD 移动，鼠标瞄准和射击，E 互动，R 换弹，1/2 切枪（主泵房），Esc 暂停。

## 文件

- `dist/index.html`：选关界面、HUD 和试玩入口。
- `dist/game.js`：关卡、战斗、光照、音效和绘制。
- `dist/art-map.js` 和 `dist/*.webp`：运行时使用的原创素材。
- `test/smoke.cjs`：玩法冒烟测试，执行 `node test/smoke.cjs`。

浏览器试玩与此仓库分开维护；仓库不包含任何部署凭据或托管配置。
