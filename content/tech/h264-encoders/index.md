---
title: H.264 编码调参实战：从 B 帧重排到码率、QP 和低延迟
date: '2026-12-15T21:12:12+08:00'
draft: false
author: 微风中的快乐
description: 对照五套编码器的码控与帧结构参数，用 libavcodec 追踪首包，再用 x264 复现 QP 上限与 VBV 的冲突。
tags:
- H.264
- FFmpeg
- 视频编码
categories:
- 技术
---

## 五套编码器的参数怎么对齐？

下表限定为 8 位 H.264/AVC。每行先写控制目标，再列原生 API 字段或模式。Apple 会话属性省略 `kVTCompressionPropertyKey_`，AMF 属性省略 `AMF_VIDEO_ENCODER_`，x264 用 CLI 名称。不同设备和驱动支持的组合会变，接入时还要查能力、检查返回值、回读生效参数。

| 控制项 | VideoToolbox | NVENC | QSV / oneVPL | AMF | x264 |
|---|---|---|---|---|---|
| 码控模式 | 平均码率、恒定码率、质量 | CBR / VBR / CONSTQP | CBR / VBR / CQP / ICQ / LA_ICQ | CBR / 多种 VBR / CQP / QVBR | ABR / CRF / QP，CBR 需组合设置 |
| 平均码率目标 | AverageBitRate | averageBitRate | TargetKbps | TARGET_BITRATE | bitrate |
| 码率单位 | bit/s | bit/s | kbit/s，注意 BRCParamMultiplier | bit/s | kbit/s |
| 峰值或时间窗 | DataRateLimits，字节与秒成对 | maxBitRate | MaxKbps | PEAK_BITRATE | vbv-maxrate |
| 缓冲容量 | 用时间窗表达限额 | vbvBufferSize，bit | BufferSizeInKB，KB | VBV_BUFFER_SIZE，bit | vbv-bufsize，kbit |
| 质量目标 | Quality | VBR + targetQuality | ICQQuality | QVBR_QUALITY_LEVEL | crf |
| 指定量化值 | 单帧 BaseFrameQP | constQP | CQP | CQP | qp |
| I / P / B 分开设 QP | 按输入帧提交提示 | qpIntra / qpInterP / qpInterB | QPI / QPP / QPB | QP_I / QP_P / QP_B | ipratio / pbratio 调比例 |
| 最小 QP，限制精细量化 | MinAllowedFrameQP | enableMinQP + minQP | MinQPI / MinQPP / MinQPB | MIN_QP | qpmin |
| 最大 QP，限制粗量化 | MaxAllowedFrameQP | enableMaxQP + maxQP | MaxQPI / MaxQPP / MaxQPB | MAX_QP | qpmax |
| GOP 或关键帧间隔 | MaxKeyFrameInterval | gopLength | GopPicSize | IDR_PERIOD 控制 IDR | keyint |
| IDR 周期或关键帧请求 | ForceKeyFrame 请求关键帧 | idrPeriod | IdrInterval，按 I 帧间隔解释 | FORCE_PICTURE_TYPE | closed GOP 配合关键帧策略 |
| 常规 IPPP 结构 | AllowFrameReordering 关，限制重排 | frameIntervalP=1 | GopRefDist=1 | B_PIC_PATTERN=0 | bframes=0 |
| 常规 IBBP 结构 | 允许重排，具体模式由实现选择 | frameIntervalP=3 | GopRefDist=3 | B_PIC_PATTERN=2 | bframes=2，固定模式加 b-adapt=0 |
| 前瞻或预分析 | 查询具体会话 | enableLookahead / lookaheadDepth | LA_ICQ / LookAheadDepth | PreAnalysis | rc-lookahead |
| 低延迟入口 | EnableLowLatencyRateControl | ULTRA_LOW_LATENCY 调优 | AsyncDepth=1 起测，配合 IPPP | USAGE_ULTRA_LOW_LATENCY | tune zerolatency |
| 分析范围 | 查询多遍会话支持 | multiPass，单帧内分析 | LA 系列看未来帧 | 预分析依模式启用 | pass 1 / 2，整段素材 |

移植参数时，最容易出错的是把右边几列的数字原样搬过去。举三个具体例子。

- **码率单位。** 同一个 4 Mbit/s 目标，NVENC 的 averageBitRate 填 4,000,000。oneVPL 的倍率按 1 算，TargetKbps 填 4,000。FFmpeg 则写 `-b:v 4M`。
- **帧间隔。** 从 x264 的 `bframes=2` 换到 NVENC 的常规固定 GOP，要填 `frameIntervalP=3`。前者数两个锚点之间的 B 帧，后者数锚点之间隔了几个帧周期。
- **分析范围。** NVENC 开启 fullres 多遍模式后，第一遍会按全分辨率分析当前帧。前瞻要等未来帧。x264 全片两遍要把第一遍的统计结果交给第二遍。三者分别影响单帧算力、输入等待和素材读取流程。

### 同样写着 4 Mbit/s，码控的目标有什么不同？

同一段录屏，前半段是静止的编辑器，后半段是全屏滚动的终端。看编码器如何处理前半段省下的比特，就能区分几种常被混用的设置。

- **ABR 与全片两遍。** x264 单遍 ABR 根据已经编码的帧修正后续分配。全片两遍提前知道滚屏出现在什么位置，能在整段目标大小下重新分配预算。给两遍编码再加 VBV，局部峰值仍受缓冲约束。
- **CBR 与填充。** x264 同时设置 bitrate、vbv-maxrate、vbv-bufsize 可以约束码流，静止段仍可能远低于目标。要求硬 CBR 时，匹配目标与峰值，配置 VBV 和 `nal-hrd=cbr`，编码器可用填充数据补齐。此时可选 MPEG-TS。发送端仍要按时钟发包。
- **CRF 与受限 VBR。** x264 用 CRF 指定质量目标，再叠加 VBV，滚屏时可能为了守住预算而提高 QP。NVENC 的 VBR + targetQuality 也可以配合 maxBitRate。移植时用同一段滚屏比较可读性和峰值，CRF 23 与 targetQuality 23 没有统一的画质刻度。
- **CQP。** 固定基础量化值后，复杂段的代价直接体现在帧大小上。用它做对照，可以先看清参考结构变化对残差和码量的影响。比较前记录 AQ、I/P/B 偏移和实际 QP，避免把量化变化算到参考结构头上。

下文用 x264 实测两种常见故障。其他四列用于接口对照，具体设备可以沿用同一套测量方法。

## 关掉 B 帧，首包为什么还要等 400 毫秒？

给每帧递增的 PTS，时基设为 1/30。每次 `avcodec_send_frame` 成功后，反复调用 `avcodec_receive_packet`，直到返回 EAGAIN。记下首包出现时最后提交的帧号。第 0 帧提交完就能取包，记为 0。提交到第 12 帧才取到，说明编码器已经吃进了 13 帧。

测试程序 [`delay.c`](delay.c) 向 libx264 连续送入 90 帧 640×360 的 YUV420P 画面，亮度逐帧递增。固定 veryfast、30 fps、1 Mbit/s 目标与峰值、500 kbit VBV，关闭场景切换、自适应 B 帧、MB-tree 和同步前瞻，强制 CFR。每一组都在送完后排空编码器，核对输出 90 个包。

| 组 | 连续 B 帧上限 | B 金字塔 | RC 前瞻 | 帧线程 | 首包出现时的输入帧号 | 首包 DTS |
|---|---:|---|---:|---:|---:|---:|
| A | 0 | 关 | 0 | 1 | 0 | 0 |
| B | 2 | 关 | 0 | 1 | 2 | −1 |
| C | 2 | 开 | 0 | 1 | 2 | −2 |
| D | 0 | 关 | 12 | 1 | 12 | 0 |
| E | 2 | 关 | 12 | 1 | 12 | −1 |
| F | 0 | 关 | 0 | 4 | 3 | 0 |
| G | 2 | 关 | 12 | 4 | 15 | −1 |

D 和 E 给出了答案。关掉两个 B 帧，首包 DTS 从 −1 回到 0，首包依然要等第 12 帧。按实时采集 30 fps 换算，这 12 个间隔占 400 毫秒。程序以最快速度喂帧，表里测的是输入帧数。实际耗时还要用单调时钟记录。

### 前瞻和 B 帧的等待为什么没有相加？

在这组配置下，可以用下面的公式估算 x264 输出首包前需要额外接收的帧数 D。

```text
D = max(bframes, rc_lookahead)
D = D + frame_threads - 1
D = D + sync_lookahead + vfr_input
```

第一行最关键。B 帧决策和码控前瞻可以共用一段未来输入。E 组已经为前瞻保留了 12 帧，B 帧需要的 2 帧落在里面。G 组多开的三个帧线程又让流水线多容纳了三帧，结果为 15。

这段简化有两个前提。第一，本次启用了 VBV。只有启用 MB-tree 或 VBV 时，x264 才会把码控前瞻深度纳入第一行的比较。第二，本次固定 `b-adapt=0`。改为 trellis 自适应 B 帧决策且没有读取首遍统计时，起始深度会变成 `4 × max(bframes, 3)`。复现实验时还要看 x264 最终接受的参数，预设和参数校验都可能调整请求值。

### 同一条流，每帧等的时间也不同

B 组的前四个包如下。输入帧号、PTS 和 DTS 都以一个帧周期为单位。

![Display and decode order](images/ef1da61137c7a4e0.svg)

| 输出图像 | 取包时已送到 | PTS | DTS | 输入帧号减 PTS |
|---|---:|---:|---:|---:|
| I0 | 2 | 0 | −1 | 2 |
| P3 | 3 | 3 | 0 | 0 |
| B1 | 4 | 1 | 1 | 3 |
| B2 | 5 | 2 | 2 | 3 |

P3 刚送入就有输出，B1 却在送入第 4 帧后才出来。若 B1 要参考 P3，从采集 B1 到拿到 P3 至少隔两个周期。表里多出的一个周期来自这组配置的出包节奏。只计算参考关系，会低估 B1 在编码器里停留的时间。

再看 B、C 两组。B 金字塔允许一部分 B 图像成为其他图像的参考。解码端的 DPB 要保留仍被引用的图像，也要暂存等待显示的图像。x264 在这里把首包 DTS 再往前移一个单位，两组首包都在送入第 2 帧后出现。**用 PTS − DTS 推算编码耗时，会把重排时间戳和编码器等待混在一起。**

在实际程序里，用输入 PTS 关联送帧前和取包后的单调时钟。重复 PTS 需要额外的唯一标识。分别统计首包、稳定阶段的 P50/P95 和排空阶段。送帧返回 EAGAIN 时先取包，再重送原帧。流结束后送入 NULL，一直取到 EOF。漏掉最后这一步，长前瞻配置恰好会少算一批尾帧。

## 设了 1.5 Mbit/s 的峰值，为什么还能跑到 3.75 Mbit/s？

这次把重排、前瞻和帧并行都关掉，单独观察码控。[`vbv.py`](vbv.py) 生成 2 秒黑场，紧接 4 秒 testsrc2 运动图，1280×720、30 fps。帧号从 0 开始，第 60 帧发生硬切。GOP 上限为 240，关闭场景切换检测，脚本核对全片仅首包标有关键帧标志。这样就能观察一次代价很大的 P 帧更新。

固定 `-b:v 1500k -maxrate 1500k`、单线程、veryfast、zerolatency 和 `vbv-init=0.9`。只改变缓冲容量和最大 QP。运动段码率用最后 120 个视频包的总比特数除以 4 秒，告警数统计全片 x264 日志里的 VBV underflow。

| VBV 容量 | qpmax | 切换帧大小 | 连续 3 帧最大总量 | 运动段均值 | 下溢告警 |
|---:|---:|---:|---:|---:|---:|
| 150 kbit | 51 | 121.8 kbit | 215.0 kbit | 1.454 Mbit/s | 0 |
| 150 kbit | 28 | 180.9 kbit | 419.6 kbit | 3.748 Mbit/s | 120 |
| 750 kbit | 51 | 415.2 kbit | 775.7 kbit | 1.606 Mbit/s | 0 |
| 750 kbit | 28 | 415.2 kbit | 783.9 kbit | 3.825 Mbit/s | 117 |

表里有两种超出目标的现象。第三行可以用缓冲解释，第二行已经出现持续下溢。

### 先算每个时间窗能花多少比特

固定帧率下，可以按帧估算 VBV 的可用预算。令 B 为容量，R 为补充速率，F 为帧率，Sᵢ 为当前帧消耗的比特，Cᵢ 为编码当前帧前可用的比特。每帧的简化更新如下。

```text
underflow = Sᵢ > Cᵢ
Cᵢ₊₁ = min(B, max(0, Cᵢ − Sᵢ) + R/F)
```

这里每个帧周期补 50 kbit。黑场期间消耗很少，切换前预算可以接近满额。若从满额开始，连续三帧之间只有两次补充机会，合计最多可用 `B + 2 × 50 kbit`。

- 第一行最多可用 250 kbit，实测连续三帧最大总量约 215 kbit。
- 第三行最多可用 850 kbit，实测约 776 kbit。运动段四秒一共多用了约 423 kbit，前面攒下的预算足以解释这笔差额。
- 第二行光切换帧就用了 180.9 kbit，已经超过整个 150 kbit 缓冲。即使之前全是黑场，额度也攒不到这么多。

这个估算用于排查量级。精确验证 HRD 要按码流的到达和移除时序计算，MP4 视频包的计数口径也和编码器内部有差别。

### qpmax 究竟限制了什么？

在 H.264 常用的 8 位亮度量化范围内，QP 每增加 6，量化步长约翻倍。编码器发现当前画面太贵时，可以提高 QP，舍去更多残差细节。把 qpmax 从 51 收紧到 28，码控就无法再用更粗的量化压低码量。

对比第二行和第四行。多给 600 kbit 缓冲，只少了三次告警。运动段每秒仍要产出接近 4 Mbit 的数据，缓冲只能暂时吸收差额。此时若链路预算固定，先放宽 qpmax，再对照画质决定是否降低分辨率或帧率。若细节要求固定，就要重新估算所需带宽。

还要区分三个层级。CQP 的 I/P/B 参数决定各类图像的基础量化值。码控里的 minQP、maxQP 限制可调范围。AQ 可以根据局部复杂度改变块级量化。分析码流时，切片头的初始亮度 QP 可从 `26 + pic_init_qp_minus26 + slice_qp_delta` 得到，宏块还可以用 `mb_qp_delta` 更新它。只读第一个切片头，无法判断全帧有多少块触及上限。[H.264 规范第 7、8 章](https://www.itu.int/rec/T-REC-H.264/en)

## 把同一批包交给限速发送器

假设每隔 1/30 秒把一个完整视频包送进队列，链路独占 1.5 Mbit/s，初始队列为空，忽略音频、协议开销和重传。设 Qᵢ 为第 i 个包刚入队后的积压比特数。

```text
Qᵢ = max(0, Qᵢ₋₁ − R/F) + Sᵢ
发完当前包还需的时间 = Qᵢ / R
```

同一帧进入两套模型，方向恰好相反。它消耗 VBV 的可用额度，又增加发送端的待发数据。以下是用实测包大小回放得到的模拟值。

| VBV 容量 | qpmax | 发完队尾所需时间的峰值 | 最后一帧入队时还要发多久 |
|---:|---:|---:|---:|
| 150 kbit | 51 | 82.2 ms | 32.6 ms |
| 750 kbit | 51 | 474.0 ms | 315.5 ms |
| 150 kbit | 28 | 6,027.2 ms | 6,027.2 ms |
| 750 kbit | 28 | 6,233.4 ms | 6,233.4 ms |

前两组都没有 VBV 下溢，发送端的峰值却相差近 392 毫秒。若产品给视频发送分配了 100 毫秒预算，1.5 Mbit/s 的链路最多容纳 150 kbit 待发数据。实测的切换帧有 415.2 kbit。即使它到达时队列为空，发完也得约 277 毫秒。

## 换到硬件编码器，先验收哪几项？

把同一段黑场切运动图送给硬件，保留输入 PTS、取包时间、包大小和实际发出时间。先建立无重排、无前瞻、最小可用异步深度的基线。接着每次只恢复一项能力。

1. **首包迟到。** 同时看首包前成功提交了几帧、一次提交阻塞多久。若提交数下降而提交耗时上升，队列可能移到了调用方。oneVPL 尤其要把提交操作和等待同步点的耗时分开记。
2. **切屏后积压。** 对齐硬切前后各一秒的逐帧大小、QP 分布和队列长度。只在切换瞬间冲高，先比较两档缓冲。队列持续增长，先解除 QP 上限做对照，再看稳定段产出是否回到发送预算。
3. **新观众首屏慢。** 单独测请求关键帧到收到可解码接入点的时间。检查 NAL 类型 5 的 IDR 切片，以及接收端能否取得匹配的 SPS、PPS。普通 I 图像之后的帧仍可能引用接入点之前的图像。把这一段等待单列，才看得出缩短 GOP 对首屏到底有多大帮助。

### 复现命令

本次使用 FFmpeg N-123867-g5c35d0b880 和 libx264。在文章目录运行，需安装带 libx264 的 FFmpeg、ffprobe、libavcodec 和 libavutil 开发文件、pkg-config、C 编译器及 Python 3。

```bash
cc -O2 -Wall -Wextra delay.c -o /tmp/h264-delay \
  $(pkg-config --cflags --libs libavcodec libavutil)
/tmp/h264-delay > /tmp/h264-delay.csv
python3 vbv.py
```

CSV 按配置分组，查看每组第一行就能复核首包数据。计算逐帧等待时排除 `drain=1` 的行，排空时的 90 是结束标记。第二个脚本输出切换帧大小、连续三帧最大总量、运动段平均码率、下溢次数和两项队列时间。换版本后先核对帧序与告警，再比较具体数值。
