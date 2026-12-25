---
description: "在 Home 里用一份模型做两件事。用 Open Notebook 核对引文，再到 NoteGen 写一段不夸大证据的笔记。"
---
# 第二款应用，还要重新配模型吗？

假设你已经用 Open Notebook 读过一段材料。现在要写一篇短评，你更喜欢 NoteGen 的编辑器。两款桌面应用都需要文本生成。先试试让写作接着用读书时的模型。

<div class="hand-off" role="group" aria-label="两款桌面应用的用法示意">
  <strong>Home　·　文本生成</strong>
  <div><span>Open Notebook<small>读原文，查证据</small></span><span>NoteGen<small>写短评，查措辞</small></span></div>
  <small>可以共用模型。要引用的那句话，由你选择和复制。</small>
</div>

<aside class="practice"><a href="/practice/bookstore-zh.md" download>下载《书店的星期四》 .md ↓</a><span>有原文、审稿问题和写作位置。还没装 Home 也能先在本地文本编辑器作答，或从 <a href="https://nimi.ai/zh/apps/note-gen/">NoteGen 网页版</a>导入这份练习。先备份已有草稿，用后下载。公用设备上还要点「新建」清空。</span></aside>

## 先找出能沿用的那一项 {#first}

做完[一页书练习](./notebook#read)后，打开 Open Notebook 的 **Nimi Center**，记下刚才回答问题用的模型和运行位置。还没试过本机或云端请求？先[让一个模型完成一次回答](./models#test)。

在 Home 的 **应用** 里找 [NoteGen](https://nimi.ai/zh/apps/note-gen/)，核对发布者、权限后安装桌面版。只想写字的人可以先用它的网页直开应用编辑和下载 Markdown。下面要用到主电脑上的 AI 写作。

## 打开 NoteGen 的 Nimi Center {#next}

查看写作与对话用的模型（Writing & Chat Model）。

- **已有选择**。确认它是不是刚才的模型。账号默认配置可以填入相容的空项，会保留已存的选择。
- **还是空的**。选择刚才用过的本地能力或已有的云端连接。相容的本地权重不用重新下载。复用已有连接通常也不用再填服务商密钥。先核对运行位置，云请求可能发送材料并产生费用。
- **找不到它**。检查模型是否就绪、应用允许的运行位置和授权。别把密钥贴到笔记或对话框里。先[检查配置与连接](./models)，再决定是否换模型。

这里不用改全机的本地默认模型。更改它也可能影响其他应用之后的本地请求。[区分本机默认与账号默认](/zh/desktop/local-ai)。

## 留下一段经得起核对的笔记 {#write}

手动复制书店练习中店员记录的那句话，贴到 NoteGen 的新笔记。另写一句「延长营业带来了七位新顾客」。请模型帮你审稿。

> 只看我贴出的材料。指出结论里哪几个字超出了证据，再用一句话改写。保留能核对的数字。

<CopyPassage />

能确认的是五位顾客下班后来取预订书。“新顾客”没有依据。保留你认可的改写，保存后再打开。看得见原句、判断和出处，才算得到了一条以后能用的笔记。

## 这次省了什么？ {#check}

回想一下，第二次有没有重新下载权重或创建连接？有没有单独选模型？笔记里有没有只出现你打算带入的材料？模型是否可用、应用是否获准、资料是否移交，是三个可以分别检查的问题。

整理会议时，文字模型还能处理已有的文字稿。要从录音开始，先检查 [Meetily 的语音转写要求](https://nimi.ai/zh/apps/meetily/#permissions)。

[换一组应用，查看还缺什么](https://nimi.ai/zh/home/#reuse) · [不想再用这款应用](./continue#app)

## Source Basis

[模型配置与应用选择](/zh/desktop/local-ai) · [应用内配置接口](/zh/sdk/ai-config-surface) · [核对桌面声明](https://nimi.ai/zh/compare/?ids=open-notebook,note-gen)
