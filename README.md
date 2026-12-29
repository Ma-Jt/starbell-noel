# 星铃之夜 · 手势圣诞树

**[走进雪夜 ↗](https://ma-jt.github.io/starbell-noel/)**　·　**[下载独立 HTML ↓](https://github.com/Ma-Jt/starbell-noel/releases/latest/download/Starbell-Noel.html)**　·　[手势图鉴](#手势图鉴)　·　[查看版本](https://github.com/Ma-Jt/starbell-noel/releases/latest)

[![星铃之夜，满树金灯照亮雪地上行驶的小火车。点击进入雪夜。](showcase/cover.jpg)](https://ma-jt.github.io/starbell-noel/)

先试着握拳。树上的灯会一颗颗离开松枝，落进你的掌心。慢慢张开手，看它们沿着来时的路，重新点亮整棵树。

点左下角 **开启手势**，允许浏览器使用摄像头。让整只手入镜，动作保持约半秒。也可以点 **手势图鉴** 逐项试玩，用鼠标或触屏转动、放大和装饰圣诞树。

## 今夜的巡游

两只手一起比 V。小火车鸣笛出发，礼盒跳出五个小伙伴，驯鹿牵着雪橇从极光下掠过。趁它们还在天上，试试用食指点一只驯鹿。

[![双手比 V 触发的圣诞巡游。点击在线体验。](showcase/parade.webp)](https://ma-jt.github.io/starbell-noel/)

| 两根食指牵起星灯 | 双拳托起水晶球 |
| :---: | :---: |
| [![随指尖起伏的星星灯串](showcase/lights.jpg)](showcase/lights.jpg) | [![水晶球里也有一辆绕树行驶的小火车](showcase/globe.jpg)](showcase/globe.jpg) |
| **打开树下的五个礼盒** | **放飞枝头的心愿灯** |
| [![驯鹿、姜饼人、雪人、小熊和胡桃夹子](showcase/toys.jpg)](showcase/toys.jpg) | [![冰蓝色灯光下升起的暖橙色灯笼](showcase/lanterns.jpg)](showcase/lanterns.jpg) |

## 手势图鉴

### 单手

| 怎么做 | 会发生什么 |
| --- | --- |
| 食指指向，停留半秒 | 触碰星星、挂饰、礼物或小火车 |
| 拇指与食指捏合 | 摘下挂饰，挪到另一根枝头松开。对准另一件挂饰松手，两件就会交换位置 |
| 食指慢慢画一个大圈 | 召来流星雨 |
| 张开手掌 | 点亮灯串，移动手掌拨开飘雪 |
| 握拳 | 把灯光聚到手里，带着它们移动 |
| 张掌向左或向右横扫 | 转到树的另一面 |
| 食指和中指比 V | 召唤驯鹿雪橇 |
| 竖起大拇指 | 在烛光鎏金、冰湖月色、莓果糖霜和极光派对之间切换 |
| 伸出食指、中指和无名指 | 五个礼盒依次弹开 |
| 伸出拇指和小指 | 小火车鸣笛加速 |
| 伸出食指和小指 | 让极光出现或隐去 |

### 双手

| 怎么做 | 会发生什么 |
| --- | --- |
| 张开双掌，缓慢拉开或靠近 | 拉近看挂饰的花纹，或退回全景 |
| 双掌朝向镜头，从两侧快速靠拢 | 点燃烟花 |
| 两手各伸一根食指 | 在两指之间牵起一串星灯 |
| 双手握拳，再慢慢拉开 | 托起一颗逐渐变大的水晶球 |
| 双手比 V | 开启圣诞巡游 |
| 食指尖在上，拇指尖在下，分别相触比心 | 送出一颗闪光的心和你的祝福 |

图鉴会点亮本次实际识别过的动作。手没有完整入镜、背光太强或两手互相遮挡时，试着退后一点，放松后再做一次。

## 给远方的人

右上角的信封可以写一句祝福。选「送上树顶」，下次触碰树顶金星或双手比心时，祝福就会出现。选「保存贺卡」可以把当前雪景和祝福存成一张 PNG。贺卡里不含摄像头预览。

- 只需分享 [Starbell-Noel.html](https://github.com/Ma-Jt/starbell-noel/releases/latest/download/Starbell-Noel.html)（16.2 MiB）。将文件保存到本机后，建议使用近期的桌面版 Chrome 直接打开。也可[在线体验](https://ma-jt.github.io/starbell-noel/)或查看[竖屏画面](showcase/mobile.jpg)。
- 识别模型、场景、字体和音效都在文件中。点击「开启手势」才会请求摄像头，不使用麦克风。画面在本机处理，不会上传。隐藏小窗仍可识别，点「关闭摄像头」才会停止采集。
- 鼠标拖动空处旋转，滚轮缩放。触摸屏支持单指拖动和双指缩放。按 **H** 隐藏界面，**G** 开关图鉴，**M** 切换音效，**F** 全屏，**R** 还原圣诞树。

## 构建与验证

[Three.js](https://github.com/mrdoob/three.js) 绘制松枝、1,366 颗灯光粒子、100 件初始挂饰、小火车和礼盒。没有 WebGL 2 时会使用预渲染图集和 Canvas 绘制简化画面。19 种互动音效由 Web Audio 合成。横竖屏小镇背景为本项目生成的插画。图标来自 Lucide，标题使用 Great Vibes。

手部关键点由 [MediaPipe Hand Landmarker](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) 计算。打包脚本校验模型，关闭所用版本的指标上报，将运行时和模型内嵌到 HTML。第三方许可与修改说明随文件提供，模型许可见 [Apache 2.0](camera/LICENSE.apache)。

运行成品无需安装开发工具。从源码构建需要 Node.js、npm 与 Python 3，浏览器测试另需本机 Chrome。

```sh
npm ci
npm ci --prefix camera
npm run build
npm test
npm run test:browser
```

生成的 `docs/index.html` 与对应版本的 Release 单文件内容一致。修改三维模型后可先运行 `npm run bake` 更新轻量图集。安装有 FFmpeg 的环境可用 `npm run preview` 重新生成展示图和巡游动图，演示通过内置图鉴触发。

发布前还在断网 Chrome 中用模拟摄像头回放了手势样本，17 项均有触发记录。该结果只覆盖测试样本，现场表现会受光线、拍摄角度和设备帧率影响。仓库不包含手部照片或摄像头录像。
