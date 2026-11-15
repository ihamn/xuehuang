# v013 柔和明暗分区与昼暮夜

用户要求进一步查阅实际仿渲染实现，并保留 v012 蓝天、补充夜景。本轮参考以下作者发布的材料，而非只看游戏风格介绍：

| 来源 | 查看的内容 | 本项目处理 |
|---|---|---|
| [NiloCat Toon 示例](https://github.com/ColinLeung-NiloCat/UnityURPToonLitShaderExample/blob/master/SimpleURPToonLitOutlineExample_LightingEquation.hlsl) | 柔和明暗阈值、环境光下限、附加光过亮控制 | 在 Three.js 标准光照中适度重映射直接受光，暗部保留蓝色环境色 |
| [kaze-mio 仿原神 Shader](https://github.com/kaze-mio/UnityGenshinToonShader) | Shadow Ramp、分材质高光、Emission、边缘光等功能划分 | 金属少量分区，保留连续高光；楼窗、塔体发光与环境光分别控制 |
| [ORL Toon 作者文档](https://dev.shaders.orels.sh/docs/toon/v2) | Ramp、阴影清晰度、环境项和高光的独立参数 | 场景不统一替换成硬两色卡通材质，也未加全屏黑色描边 |
| [GDC 2021 原神分享](https://gdcvault.com/play/1027538/-Genshin-Impact-Crafting-an) | 动画风开放世界的构图与制作组织 | 作为整体方向；公开 PDF 当前返回 403，未宣称完整读到该幻灯片 |

这些公开复现多偏重角色，不能直接证明原神场景内部实现。这里是借鉴通用思想后自行编写的网页近似，没有搬入原神模型、贴图或第三方 Shader 源码；未复现角色 SDF、完整延迟管线、GI 或体积雾。

## 试玩效果

右上角“时段”按晴昼 → 日暮 → 夜晚循环，约两秒平滑变化。初始仍为晴昼，不改变营业计时、配方或下班流程。

- 晴昼保留此前蓝天和云的形状。
- 日暮改为暖色地平线、紫蓝上空，同时改变环境光、主光与远雾。
- 夜晚使用深蓝天空、淡云、星点和月亮；降低室外环境照明，保留店内暖灯的工作亮度。
- 普通楼使用较稀疏的暖冷窗灯，东方明珠球体保留粉紫发光。近景窗灯与六个随观察位置复用的路灯光源建立街道暖色亮区。
- 江水使用随时间缓动的程序光带，是风格化反光近似，并非逐栋建筑的镜面倒影或 SSR。

实现位于 `assets/art-direction.js` 与 `assets/lighting-cycle.js`；仍使用 v011 布局与 GLB，未同步回 Blender。21 项原有测试通过；浏览器检查三种时段、夜间街道与江边着色器、室内亮度。美术候选仍待用户反馈。
