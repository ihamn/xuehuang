# 地图与实景参考修正 v003

2026-11-08。用户认可v002较自然的材质方向，希望结合现实地图与图片进一步提高效果。本轮保留v001/v002，修改保存为`scenes/shanghai_walk_v003.blend`。

## 有资料依据的变化

### 地图拟合

旧拟合使用了包括不对称裙房的整栋包围盒中心，对金茂与环球金融中心尤其不合适。v003从塔身中段截面测量中心，东方明珠使用高处塔轴，再与原有公开经纬度作二维相似拟合。

四地标拟合残差约为4.6、8.9、13.5、18.3米；旧值约16.1、10.2、53.7、48.6米。这是同一组四个控制点的内部拟合误差，不代表全城有同等精度，也不是独立测绘验收。经纬度来源仍记录在`scenes/shanghai_alignment_v003.json`。没有混入GCJ02或BD09坐标。

### 地标高度

| 建筑 | 导入模型高度约值 | 本轮目标高度 | 资料 |
| --- | --- | --- | --- |
| 东方明珠 | 441.1模型单位 | 468米 | [上海文旅介绍](https://www.meet-in-shanghai.net/cn/pudong-new-area/shanghai-oriental-pearl-radio-and-television-tower-248684/) |
| 上海中心 | 656.4模型单位 | 632米 | [项目官网](https://en.shanghaitower.com/ProjectIntroduction.html) |
| 金茂大厦 | 434.4模型单位 | 420.5米 | [中国金茂](https://www.chinajinmao.cn/jinmao/dyyw/swzp/2024/12/I1314613670000459776.html) |
| 环球金融中心 | 491.2模型单位 | 492米 | [项目官网](https://swfc-shanghai.com/about_intro.php?l=en) |

原始模型单位未有作者的工程标定；这里是在近似米制布局上单独归零地面并校正Z向高度，并非宣称原作者把单位设错。周边普通楼体未获得逐栋测量数据，因此没有为迎合照片随意调整其高度。

### 轮廓与幕墙

参考[Gensler上海办公室的河岸全景](https://www.gensler.com/offices/shanghai)观察地标之间的轮廓、材料差异与遮挡。照片只用于研究，不作为游戏贴图、背景图或再分发资产。

依据[Gensler幕墙设计论文](https://www.gensler.com/uploads/document/242/file/Shanghai_Tower_Facade_Design_Process_11_10_2011.pdf)中幕墙体系、旋转形式与楼层构造的说明，在原有表面上增加上海中心的水平层间线与顺表面竖向分格。金茂与环球金融中心也分别补充表面分格。三者的分格数量、杆件粗细以及后两栋的4.5米楼层步距均是本次视觉试参数，不能当作施工尺寸或逐块幕墙精确复刻。

东方明珠原始模型主球体偏高，依据[中国网现场报道的球体高度范围](https://www.china.com.cn/newphoto/2013-10/29/content_30430734.htm)，将下球体、上球体、太空舱所在的高度区间分别参照68–118米、250–295米、335–349米作分段修正。节点间过渡及球体宽度混合仍为近似；添加了玻璃格构，避免整块粉色实体的观感。

## 艺术性调整

保留v002黄昏基调，提高柔和天空补光，使幕墙结构能被辨认。曝光与补光没有做摄影测光标定。栏杆增加竖向填充杆，尺寸仅为试参数；江面细波尺度调整为更平缓的河面观感。这些都没有被标为实测结果。

## 文件与验收范围

- `renders/shanghai_walk_v003_river.png`：与v002原观景点对应的修正版。
- `renders/shanghai_walk_v003_south_view.png`：另一处沿江观察点研究，位于店铺局部坐标(265,-200,1.7)，尚未验证玩家能否走到该点，不是精确复拍机位。
- `scenes/shanghai_v003_reference_changes.json`：修正前后高度、分格数量及依据。
- `scenes/shanghai_walk_v003_validation.json`：独立重开文件与四地标模型高度检查。
- `scenes/shanghai_walk_v003_inventory.json`：资产清单。

依然存在：周围沙盘建筑的细节不足、局部楼群与实景不同；照片拍摄点、镜头、日期与当前视角并未精确标定。不能靠此版本宣称南京东路和浦东逐栋还原完成。

v003没有重新打包分区加载库，旧`shanghai_walk_zones.json`依然对应v001。没有接入千星，没有改变配方。

## 来源与复现

底稿City-Shanghai-Sandboxie，Michael Zhang (@beyond.zht)，CC BY 4.0。原始网址与许可继承`SHANGHAI_V001.md`。本轮额外修改为地图拟合、地标Z高度与球体层位、幕墙分格、栏杆和照明。近景店铺为项目原创资产。参考照片及设计论文没有作为资产嵌入。

复现顺序：Blender运行`measure_shanghai_axes.py`；系统Python运行`calibrate_shanghai_v003.py`；Blender依次运行`refine_shanghai_v003.py`、`correct_pearl_v003.py`、`light_shanghai_v003.py`、`view_shanghai_v003.py`、`verify_shanghai_v003.py`。输入为已保留的v002场景。
