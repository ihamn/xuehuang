# 雪皇的后厨 · Shop 09 网页复审

2026-12-13 · 本轮评审对象为 Three.js 实时门店。下方 12 张图取自同一版网页，每张 1440 × 900，可点开查看。目标载体为千星奇域，本版尚未在千星运行。

## 现场画面

| 晴昼 | 日暮 | 雪夜 |
| --- | --- | --- |
| [![门口 · 晴昼](shop09/view0.jpg)](shop09/view0.jpg) | [![门口 · 日暮](shop09/view1.jpg)](shop09/view1.jpg) | [![门口 · 雪夜](shop09/view2.jpg)](shop09/view2.jpg) |
| [![拱窗 · 晴昼](shop09/view3.jpg)](shop09/view3.jpg) | [![拱窗 · 日暮](shop09/view4.jpg)](shop09/view4.jpg) | [![拱窗 · 雪夜](shop09/view5.jpg)](shop09/view5.jpg) |
| [![吧台 · 晴昼](shop09/view6.jpg)](shop09/view6.jpg) | [![吧台 · 日暮](shop09/view7.jpg)](shop09/view7.jpg) | [![吧台 · 雪夜](shop09/view8.jpg)](shop09/view8.jpg) |
| [![后厨 · 晴昼](shop09/view9.jpg)](shop09/view9.jpg) | [![后厨 · 日暮](shop09/view10.jpg)](shop09/view10.jpg) | [![后厨 · 雪夜](shop09/view11.jpg)](shop09/view11.jpg) |

从上到下依次为门口、拱窗、吧台、后厨。请标明机位、时段、画面位置和优先修改项。建议先看前台是否通透，再看近处设备比例、窗外层次和夜间的材质辨识度。

## 本地体验

下载或克隆完整仓库，使用 Node.js 22 LTS 或 24，在仓库根目录运行以下命令。

```sh
cd playtest
npm ci
npm start
```

在运行服务的电脑打开 [门店 Demo](http://127.0.0.1:4178/assets/window09.html)。需支持 WebGL 2。WASD 行走，拖动环顾，滚轮变焦，R 回到门口。页面上下两组按钮分别切换时段和机位。此入口仅做空间与照明体验，未接饮品操作。

[网页源码](../playtest/assets/window09.js) · [网页模型](../playtest/assets/shop09.glb) · [Blender 工程](../blender/scenes/shop09.blend) · [物件清单与原生替换计划](../blender/SHOP09.md)

## 美术对照

[概念目标](winter-shop-concept-02.png) · [补充概念图](winter-shop-concept-01.png)

以下是 Blender 离线渲染。网页重新配置了灯光、天空和材质，体积雾未导入。请以顶部网页截图评价实时效果。

![正面](../blender/renders/winter09/Shop.png)
![斜视](../blender/renders/winter09/Corner.png)
![左右工位之一](../blender/renders/winter09/Left.png)
![左右工位之二](../blender/renders/winter09/Right.png)
![操作台](../blender/renders/winter09/Work.png)
