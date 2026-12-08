# dl-recreate · 镜头开发简报（所有镜头代理共用）

目标：用代码把 `E:\VC\v-type\dl.mp4`（15.13 秒，720×1280，30 fps）的**结构、时间点、特效和字体处理**重建出来。每一帧是时间 t 的纯函数。人物用项目根目录两张 gemini 图的抠图。

## 1. 工程

```
E:\VC\v-type\dl-recreate
  assets\char_a.png   1792x2400 RGBA 抠图：无翅膀，右手遮眼（眼罩）+ 左手向右伸出，大跨步
  assets\char_b.png   1792x2400 RGBA 抠图：同一人物，带机械翅膀与飘落的羽毛、双臂张开
  src\core.js         W,H=720x1280，clamp/lerp/seg/sstep/easeOut/easeIn/easeInOut/vnoise/fbm/hash1/fr(n)
  src\cfg.js          文案与色板（CFG.name / nameEn / title / slogan / vertical / ghost / tag / logoZh / logoEn / pill / headline / C.*）
  src\fx.js           后期状态：fx.rgb、addBand(fx,y0,y1,dx)、addBlock(fx,x,y,w,h,dx,dy)、fx.tint、fx.invert、fx.flash、fx.black、fx.radial、fx.mblur、fx.scan、fx.shake
  src\draw.js         D.bgGradient(ctx,'a'|'b')、D.grid(ctx,alpha)、D.condText(...)（Impact 压扁大字）、D.text(...)（微软雅黑）、D.spriteAt(...)
  src\shots\sNN.js    每个镜头一个文件：export default { id, name, t0, t1, draw(ctx, t, X) }；X = { fx, A, CFG, W, H }
  src\main.js         renderFrame(t) 按 t 选镜头 → 画到 2D 场景画布 → post.js 的 WebGL 后期 → 输出
  tools\snap.mjs      截帧 + 原片/我们的对比图
  docs\original_means.json   原片每帧的平均 RGB（第 n 帧对应下标 n-1）
```

`ctx` 是 720×1280 的 2D 画布，镜头里随便画；后期（RGB 分离、扫描线撕裂、色块位移、青/洋红双色调、反色、白闪/黑闪、径向模糊、动态模糊、全局抖动）通过 `X.fx` 请求，由 post.js 在整张图上做。`X.A.charA` / `X.A.charB` 是已解码的 `Image`。

## 2. 硬规则

- **确定性**：不许 `Math.random`、`Date`、有状态模拟、每帧变化的哈希（如 `hash(floor(t*N))`）。抖动用 `vnoise(t*频率+偏移, seed)` 这类 t 的连续函数。任何一帧都可以单独渲染、任意跳转。
- **原创绘制**：背景、大字、特效、飞轮、羽翼、LOGO、UI 全部用代码画（Canvas 2D 路径、渐变、文字、几何）；**不许把原片的帧或裁图当贴图放进画面**，原片帧只用来量尺寸、位置、颜色、时间，和做并排对比。人物只能用 `char_a / char_b`。
- 原片右上角 (x 412–708, y 22–74) 是平台水印，我们的画面里**不要画**，对比时忽略这一块。
- **只改自己负责的文件**（`src/shots/sNN.js`，可以在 `src/shots/` 下新增自己前缀的辅助文件，例如 `s05_wheel.js`）。不要改 `core.js / cfg.js / fx.js / post.js / draw.js / main.js / assets.js / tools/`；需要共享文件改动，在最后的报告里写出来由主会话改。
- 每帧耗时尽量 < 30 ms；离屏画布在模块里缓存（按尺寸复用），不要每帧新建大画布。
- 字体：英文压扁大字用 `Impact`（`D.condText`，`sx` 横向拉伸系数）；中文用 `Microsoft YaHei UI`/`Microsoft YaHei`（`D.text`，需要更粗时加同色描边）。

## 3. 文案与画面改动（相对原片）

- 人物：用 gemini 两张图，不是原片里的角色；姿势是图里的姿势（char_a：右手掌遮右眼 + 左手向前伸出；char_b：翅膀 + 双臂张开）。
- 名字、称号、口号用 `CFG`；竖排大字是 `CFG.vertical`（GENERATOR，9 个字母放进原来 7 个字母的长度，字高缩小到约 80%）。
- 鲨鱼全部不要；5–6.4 秒转场里的「鲨鱼冲镜头」改成「机械羽翼的羽片冲镜头」（同样的荧光黄 #FDFF8F + 荧光青 #7AFEF4 配色、同样的左下→右上方向与径向模糊）。
- 圆锯盘改成「不稳定发电机飞轮」（见 S05 简报）。
- 「虚环 VIRTUAL CIRCLE」的 LOGO 与片尾卡保留文案，但字形用代码自己构造，不描摹。

## 4. 看图与对比

```
node tools/snap.mjs --tag <你的标签> --f 29,35,45 --cols 3 --w 240
```

- 帧号是**原片帧号**（从 1 开始，t = (n-1)/30）。输出 `out/snap_<标签>/fNNNN.png`（我们的帧）和 `out/cmp/sheet_<标签>.png`（每对「orig | ours」）。**一定要给自己一个唯一的 --tag**，多个代理同时在渲染。
- `--w 360` 放大，`--single` 另外输出每帧全尺寸并排图。用 Read 工具看图。
- 原片帧：`E:\VC\v-type\dl-analysis\frames_all\fNNNN.jpg`（右上角有水印）；去水印后的 `E:\VC\v-type\dl-analysis\keyframes\` 有 51 张关键帧；`E:\VC\v-type\dl-analysis\复刻手册.md` 的 §2 逐镜头写了坐标、色值、时间点，**先读你负责的镜头那一节**。
- 先抽样（每 3–5 帧一张）看整体，再对着关键帧（切点、故障帧）逐帧对。至少迭代 3 轮；对比时关注：位置、尺寸、颜色、节奏（什么时候出现/消失）、故障形态。人物是不同的人，细节不同是对的，但**机位、景别、动势、遮挡关系**要对。

## 5. 报告

最后一条消息（150 字以内）：做完了什么、哪里是近似的、对共享文件的修改请求、已知问题。


