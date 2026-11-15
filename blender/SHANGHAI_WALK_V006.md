# v006 第一人称近景修正

2026-11-08，沿用 v005 纵深布局与城市。

- 恢复 v002 中已有、后续版本缺失的茶桶承重层板，尺寸仍按旧模型估计值 2.25 × 0.80 × 0.035 m。
- 茶桶整组下降 160 mm，四只桶脚与层板顶面贴合；未重做远景城市。
- `scenes/shanghai_walk_v006.blend` 是独立可编辑文件，旧场景保留。
- `renders/shanghai_walk_v006_firstperson.png` 为 Blender 近景检查图。浏览器实景另见 `playtest/preview/firstperson-v006.png`，两种渲染并不等同。
- Three.js 增加钢材细微凹凸、柔和接触阴影、后排工作照明；新增道具有圆角、杯沿和杯底结构。手持手套、容量瓶、果物等仍是实时程序资产，未写回此 blend。

脚本：refine_firstperson_v006.py → export_afterwork_playtest.py → verify_afterwork_exports.py。
独立重新打开 blend 后验证 4 只桶脚与层板间隙均约 0.00000012 m；三份 GLB 均重新导入成功，封杯机与茶桶活动节点保留。程序杯始终位于第一人称画面内，取消随工序自动搬杯与镜头切换。

配方来源和实现参数的边界见 `playtest/SOURCE_AUDIT.md`。本轮无原神/千星内验收。
