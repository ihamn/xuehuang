# 上海模型接入与分区准备 v001

2026-11-08。此版本是已有模型的接入、视觉检查和加载机制原型，不是最终夜景或已接入千星的街区。

## 来源与署名

City- Shanghai-Sandboxie by Michael Zhang (@beyond.zht)
https://sketchfab.com/3d-models/city-shanghai-sandboxie-3eab4438b9b34ceeaa35367429732970

CC BY 4.0：https://creativecommons.org/licenses/by/4.0/
修改：导入 Blender，移除悬空 Text 网格，将城市建筑按连通分量中心分配到250模型单位的网格；保留材质索引、平滑标记和UV。未改变原始坐标与比例，未做地理校准。发布衍生资产时需保留上述署名、许可及修改说明。

用户下载的原始包位于 D:/netease/Downloads/city-shanghai-sandboxie.zip，CRC检查通过；SHA256见 scenes/shanghai_import_audit.json。压缩包仅含 source/ShanghaiModel.fbx，原始文件大小25,582,560字节。16网格、9材质，没有图片贴图。原始文件与分区库在被Git忽略的 assets-local/shanghai/ 中，未将临时签名下载地址写入项目。

## 成果

- scenes/shanghai_inspection_v001.blend：原始外观检查，添加日光与相机。
- scenes/shanghai_partition_v001.blend：去标签、分区后的可编辑城市。
- renders/shanghai_partition_overview.png：实际Blender渲染，已目视检查；不是夜景成品。
- scenes/shanghai_zones.json：186个区域的文件、包围盒、面数、类别。
- assets-local/shanghai/zones/：独立集合资产库，可以按需读取。
- scripts/shanghai_zone_loader.py：Blender原型；work保留基础地面/江面/地标及指定位置附近区域，exit/outdoors请求全部区域。tick分批读取，完成后清除不再需要的区域及独占网格。切换请求会取消过期队列。
- scenes/shanghai_zone_validation.json：重开场景、文件完整性、面数守恒与加载往返验证。

## 解释与限制

这份模型是城市沙盘，适合布局与远景。近处橱窗、店门、栏杆等需要补建。上海中心导入高度约656模型单位，不把它当成准确米制模型。250单位分区是工程试参数；跨格连通建筑完整保留，因此不是严格等宽裁切。

原型测试使用(-3000,1800)诊断位置，绝不是已确定店址。半径300为试参数，不能证明门窗视野已完整覆盖。模型坐标尚未对应真实地图的北向与比例，南京东路及店铺未定位。已有counter_v002保持不变，尚未拼入城市。

加载原型真的从独立文件读取/移除网格，但材质缓存可能继续驻留；未进行内存或帧率测量，不宣称有固定性能收益。没有调用千星API，也未验证千星允许任意外部模型导入。

## 下一阶段

结合实际地图和地标控制点校准朝向/比例，确定南京东路东段店址与滨江路线；选取实际可见区域，补近景、灯光和声音。随后在千星中验证原生资产映射及分区启用能力。

地理参考：https://ghzyj.sh.gov.cn/hp/20200927/d24fca6050f043b8b69e87d7f5b32953.html
该规划说明提供南京东路东段连接外滩的依据，不是本模型已精确校准的证据。
