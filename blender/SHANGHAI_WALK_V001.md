# 上海下班散步场景候选 v001

2026-11-08。可编辑场景：`scenes/shanghai_walk_v001.blend`。

## 本轮做了什么

1. 使用东方明珠、上海中心、金茂、环球金融中心的公开经纬度，将沙盘做二维相似变换，约定东为X、北为Y，以和平饭店公开坐标为参考原点。四点残差分别约16、10、54、49米；这是粗校准，不是测绘精度。Z高度未调整。
2. 参考上海市规划资源局南京东路东拓规划图，保留西侧街区、外滩、黄浦江、东侧陆家嘴的关系。虚构门店候选位于参考原点西210米、南100米，局部街道向东偏北14度。以上店址与路线是设计试参数，不是实际商铺地址。
3. 原柜台v002完整接入一个6米左右的小店壳体，增加临街开口、遮篷、暖光、入口。柜台原场景未覆盖，配方未修改。窗户暂为无玻璃开口，门保持开放。
4. 补建约300米的候选散步通路、简化沿街立面、路灯、长椅和滨江平台。近景是原创概念街段，不是南京东路逐栋复刻。清除了插入街段中相冲突的原沙盘面，原沙盘另存保留。路线末端x=270原先有建筑阻挡，已清理并补铺地。首次裁剪使`CITY_Shanghai-07_-12_8`出现残留悬空屋顶，最终候选中移除了该受损分区物件；原始文件保留。
5. 城市材质使用疏密变化的窗灯，东方明珠单独设置蓝银与玫红灯色，水面加入世界坐标程序细波。当前属于材质和空间候选，沿街立面重复度、真实外滩建筑细节、人群、声音及夜景层次仍需打磨。

## 预览与检查

- `renders/shanghai_walk_v001_shop.png`：店外回望柜台。
- `renders/shanghai_walk_v001_street.png`：沿街看向江边。
- `renders/shanghai_walk_v001_river.png`：滨江视角。
- `renders/shanghai_bund_top_check.png`：校准后的街区俯视检查。
- `scenes/shanghai_walk_validation.json`：独立重开文件，沿x=0至305、y=-12每5米向下射线检查地面；这不能代替完整人物碰撞、坡度与栏杆测试。

## 分区加载

`scripts/package_shanghai_walk.py`把近景沿街物件按40米段打包，城市沿用原250模型单位分区，并保存店铺、江面、地标等集合。`scenes/shanghai_walk_zones.json`为该场景的独立清单；不要与旧原始坐标的`shanghai_zones.json`混用。

`ShanghaiZoneLoader(root, 'shanghai_walk_zones.json')`：

- `request('work', (0,0), 50)`：保留店铺与基础景观，加载店外50米范围相交区域。
- `request('exit', (0,0), 50)`：开始请求全部区域；每次`tick(2)`读取最多2个资产包。
- `ready`为真后再允许进入尚未加载的区域。
- `request('outdoors', (0,0), 50)`：全部场景；返回work后清除不再需要的物件及独占网格。

这是Blender可执行的资产原型。没有接入玩家输入、门的触发器或千星API，也没有宣称千星支持任意FBX导入。共享材质可能继续缓存，不把隐藏或移除对象等同于已测得内存收益。验证记录见`scenes/shanghai_walk_loading_validation.json`。

## 参考与资产许可

城市模型：City- Shanghai-Sandboxie，Michael Zhang (@beyond.zht)，CC BY 4.0。原始网址和完整许可说明见`SHANGHAI_V001.md`。本轮修改还包括地理粗校准、平移旋转、局部清理、材质替换与原创场景插入。许可与署名应随发布保留；作者不代表认可这些修改。

官方街区关系参考（只作参考，不作为游戏贴图）：
https://ghzyj.sh.gov.cn/hp/20200927/d24fca6050f043b8b69e87d7f5b32953.html

经纬度来源记录在`scenes/shanghai_alignment.json`，来自对应地标Wikipedia页面。仅用坐标事实作粗定位；不将GCJ02、BD09坐标直接混入当前参考系。尝试公开OSM道路接口未成功，未使用未经获取的道路数据。

## 重建顺序

`calibrate_shanghai.py`使用系统Python+NumPy；其余使用Blender后台Python。

`align_shanghai.py` → `build_shanghai_walk.py` → `render_shanghai_walk.py` → `refine_shanghai_lighting.py` → `verify_shanghai_walk.py` → `package_shanghai_walk.py`。

源资产与分区库位于Git忽略的`assets-local/shanghai/`，可编辑场景保存在`scenes/`。所有尺寸、路线与店址还需美术和玩法验收。
