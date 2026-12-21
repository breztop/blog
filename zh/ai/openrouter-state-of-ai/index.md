# OpenRouter《2026 年 AI 现状》中文编译摘要

微风中的快乐 · 2026-12-15 · https://blog.brez.top/zh/ai/openrouter-state-of-ai/


OpenRouter《2026 年 AI 现状》中文编译摘要｜Peter Walker 分析了智能体如何改变模型用量、推理价格和企业账单。

2025 年 12 月至 2026 年 11 月，OpenRouter 处理了 3,130 万亿个词元（Token），约为上一年度的 25 倍。同期，用户支出约为上一年度的 9 倍。

## 智能体反复读取了什么？

智能体每调用一次工具，下一轮请求往往要带上此前的指令、工作记录和工具返回的结果。任务越长，同一段内容就越可能被反复读取。

OpenRouter 根据工具调用频率、请求间隔等特征对 API 密钥分类。2026 年 10 月，智能体类密钥平均每次请求包含 86,200 个词元，人工交互类约为 3,500 个。到 11 月，智能体类密钥已占平台词元总量的 79%。

![OpenRouter 原图 III.4｜智能体与人工交互的单次请求词元数对比](https://gblog.brez.top/zh/ai/openrouter-state-of-ai/images/e86909f757734764.webp)

## 每百万词元的平均费用为何下降？

从 2026 年 1 月第一个完整周到 11 月 23 日当周，每百万付费词元的平均费用从 0.88 美元降至 0.14 美元，降幅达 84%。

按报告估算，提示词缓存的普及贡献了 33 个百分点，用户转向开放权重模型贡献了 28 个百分点，输入词元占比上升又贡献了 16 个百分点。

![OpenRouter 原图 V.2｜每百万付费词元平均价格下降的原因](https://gblog.brez.top/zh/ai/openrouter-state-of-ai/images/1a652953f438996a.webp)

## 同一个模型，不同的账单

10 月 31 日至 11 月 30 日，50 家推理服务商提供了权重相同的 DeepSeek V4.1 Flash 1017。按用户实际支付的费用计算，每百万词元最低 0.0064 美元，最高 0.107 美元，相差近 17 倍。

![OpenRouter 原图 VI.2｜同一模型在 50 家推理服务商的实际价格分布](https://gblog.brez.top/zh/ai/openrouter-state-of-ai/images/f729612c3f158c3f.webp)

OpenRouter 还追踪了 2,734 个企业账户。这些账户 6 月至少支出 100 美元，11 月仍在付费，日均付费词元用量变化至少 10%。其中 57% 的账户用量增加。在用量增加的账户中，31% 的支出持平或下降。

[原文：OpenRouter · State of AI 2026](https://openrouter.ai/state-of-ai/2026)

