# V-Type PV · 代码重建工程

「不稳定发电机 / V-Type」竖屏宣传 PV（720×1280 · 30 fps · 15.13 秒）的纯代码渲染工程与分镜分析文档。每一帧都是时间 `t` 的确定性纯函数，支持 WebGL Live2D 网格形变、WebGL 后期特效通道、实时预览播放器与多进程无头渲染导出。

## 目录结构

- `dl-recreate-pro/`：Pro 版代码渲染工程（核心渲染管线、十段镜头 `s01`–`s10`、Live2D 网格驱动与羽刃组件、预览播放器与导出工具）
- `dl-analysis/`：前期结构分析与提示词文档（`复刻手册.md` / `.html`、`视频编辑提示词_赛博改版.md` / `.html`）

## 快速开始

需要 Node.js、Chrome / Edge（CDP 无头渲染）以及 `ffmpeg`（导出 MP4）。

```powershell
cd dl-recreate-pro
node tools/server.mjs --port 8761          # 打开 http://127.0.0.1:8761/player/index.html#t=3.5
node tools/export.mjs                      # 导出 out/dl_recreate_720x1280.mp4（默认带 FLAC 音轨）
```

更多镜头说明、工具参数与配色说明见 [dl-recreate-pro/README.md](dl-recreate-pro/README.md)。

> 注：`dl-recreate-pro/assets/audio/ref_audio.wav` 仅用于节奏对照与本地预览；如需公开发布成片，建议通过 `--audio <wav>` 替换为自有音频。
