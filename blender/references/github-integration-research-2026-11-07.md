# 千星场景接入工具调研

日期：2026-11-07。针对 counter_v002；这里只核对公开源码/文档并运行图片算法，不代表真机集成通过。

## 用户提供的图片算法

仓库：https://github.com/wwh177/miliastra-image-algorithm

本地测量固定在提交 `fdc76f28393babb7b960e09014ee43db36575c03`。仅下载并检查 `compress.py`、`estimate.py`、`blockcodec.py`，复用现有 Python/Pillow/NumPy，未安装游戏插件或修改关卡。

原理：图片缩放后将相近颜色区域合并为轴对齐纯色矩形，编码为 Lua 数据，客户端用 UI 控件逐块绘制。是图片重建途径，不是 Blender 自定义网格/材质导入器。可为固定镜头的预渲染玩法提供候选入口。

本地输入为 `renders/counter_v002_overall.png`，1440×1080。动态 STD 开启、8 位颜色、同比例缩到以下尺寸；STD 越大允许合并的色差越大。

| 输出尺寸 | STD | 矩形/图片控件数 | MAE |
|---|---:|---:|---:|
| 320×240 | 3 | 6673 | 1.93 |
| 320×240 | 8 | 3212 | 4.47 |
| 640×480 | 3 | 14338 | 2.21 |
| 640×480 | 8 | 5855 | 4.78 |

四档几何覆盖、扫描顺序和块尺寸检查通过。MAE 是相对缩小后的图片的每通道平均色差，不包含降分辨率损失；不是画面主观验收。这里只实测了算法产生的块数，没有实测游戏加载时间、FPS、移动端表现。estimate.py 输出的耗时是作者模型预测，不能记为本机游戏实测。

复现命令（在工具目录）：

```powershell
python estimate.py --input D:\moniji\blender\renders\counter_v002_overall.png --size 320x240 --scan-std 3,8 --geometry-check
python estimate.py --input D:\moniji\blender\renders\counter_v002_overall.png --size 640x480 --scan-std 3,8 --geometry-check
```

源码及原始结果在被 git 忽略的 `assets-local/image-algorithm-research/` 下。作者指南包含修订前后的不同性能口径，不能把“可创建大量控件”等同稳定游戏帧率。作者必读文档强调复用控件池，以及隐藏状态建立/更新控件。当前图片读取使用 `convert("RGB")`，透明前景部件不能直接假设已支持，需要单独验证/适配。

根目录未发现标准 LICENSE，GitHub API license 字段为空；若将源码打包分发，应另核对授权。这里只保留链接、测量结果，第三方代码不加入项目提交。

## 其他相关仓库

| 仓库 | 已核对到的用途 | 本项目适配判断 |
|---|---|---|
| https://github.com/1475505/Miliastra-toolbox-primitive-shape | 用矩形/椭圆/三角形拟合图片，导出 GIA/Lua；README 说明装饰物轮廓功能当前有故障且部分代码需另取 | 可与矩形算法比较图标和设备画面；不是任意3D模型导入 |
| https://github.com/Crazyfourrrrrrrrrrr/XingGou | 原生资产编辑、绑定游戏模板编号后导出静态 GIA，另可导出 GLB；源码 GPL-3.0 | 适合搭真实可走动店铺骨架；自制冰淇淋机不能凭本地GLB自动变成游戏模板 |
| https://github.com/8itlab/genshin-miliastra-mcp | 原生物件检索、场景/节点图/UI工具、游戏试玩；作者提供实测与盲测记录；MIT | 值得后续审查并接入真实编辑器验证；本次未安装、未复核作者的真机演示 |
| https://github.com/1475505/miliastra-beyond-simulator | Lua/UI编辑、试玩与支持子集的GIA交换；GPL-3.0，明确不预览3D模型 | 延续现有订单、输入和UI开发，不作为3D导入证明 |
| https://github.com/uChyis/miliastra-2d-rig-editor | 2D关节/刚体部件编辑，姿势与Lua导出；MIT；README明确尚未真机验证 | 可作为后续手部、锤子和拉杆动画参考，优先级低于背景性能验证 |

## 建议的最小验证

先单独测固定背景在真机的加载、帧率与切换，再叠一只可操作杯子和订单UI。通过后才做多工位。背景保持静态，杯子/液面/拉杆/雾效单独控制，复用控件；不对每次按键重建整屏图片。

若追求自由走动，另走原生资产搭建路线，用 v002 约束比例和配色，逐项验证能否还原。上述仓库尚未提供已核对的“自制 blend 整店连同PBR材质直接变成千星原生模型”的通路。
