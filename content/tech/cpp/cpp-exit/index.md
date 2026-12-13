---
title: C++ 程序如何退出？
date: '2026-11-23T22:56:05+08:00'
draft: false
author: 微风中的快乐
description: 从 main 返回、主动结束进程、响应外部信号，分别会执行哪些清理？按语言、标准库和操作系统三层讲清 C++ 程序的退出路径。
tags:
- C++
- 进程管理
- 析构函数
categories:
- 编程语言
cover:
  image: images/09a15ac4b9932cab.webp
  relative: true
  hiddenInSingle: false
  alt: C++ 程序如何退出？
---

**C++ 程序的退出入口按发起方分三层：语言与启动代码、C++ 标准库、操作系统与信号。** 正常关闭时，让 `main` 返回。

最近我写了个前端程序。功能都跑完了，程序每次离开 `main` 时却会崩溃。我把问题定位到一个必须用、又改不了的依赖库。绕过库里的故障时，哪些清理会一起被跳过？

## 一、语言与启动代码：main 返回以后会发生什么

以常见的桌面或服务器程序为例，操作系统把控制权交给运行库的启动代码，运行库再调用 `main`。`crt0` 是一些工具链对启动代码的称呼。下面是简化后的调用链，最后由平台的进程终止机制接手。[C++ 工作草案 · main 函数](https://eel.is/c++draft/basic.start.main) · [glibc · 启动代码](https://github.com/bminor/glibc/blob/release/2.39/master/sysdeps/nptl/libc_start_call_main.h)

```text
运行库启动代码 → main()
  ├─ return code，或走到末尾（code 为 0）
  │    → 析构 main 中尚未销毁的自动对象
  │    → std::exit(code)
  │    → 当前线程的 thread_local 析构
  │    → 静态对象析构与 atexit 回调
  │    → 刷新、关闭 C 流，清理 tmpfile 文件
  │    → 进程结束，宿主环境取得退出状态
  └─ 异常离开 main，且没有匹配的处理器
       → std::terminate()
       → 默认 std::abort()
```

**`return code`。** 从 `main` 返回时，C++ 会先销毁还活着的自动对象，再把返回值交给 `std::exit`。这里的自动对象通常就是函数里的普通局部对象。把文件、锁或内存交给这类对象管理，离开作用域时析构函数就会释放资源，这就是 RAII。普通函数里的 `return` 只返回给调用者，`main` 的返回值才会进入进程退出流程。[C++ 工作草案 · main 函数](https://eel.is/c++draft/basic.start.main)

**走到 `main` 的末尾。** 最后一个右花括号相当于 `return 0`。两种写法都执行局部对象析构，向宿主报告成功。需要向调用方传达失败时，可以显式写 `return EXIT_FAILURE`。

**异常逃出 `main`。** 找不到匹配的异常处理器时，C++ 会调用 `std::terminate`。调用它之前是否展开调用栈由实现决定。程序如果能处理任务失败，可以在上层捕获异常，记录原因，再从 `main` 返回失败码。[C++ 工作草案 · terminate 触发条件](https://eel.is/c++draft/except.terminate)

### 改一行，看清 return 和 exit 的区别

```cpp
#include <cstdio>
#include <cstdlib>

struct Trace {
    ~Trace() { std::puts("local destroyed"); }
};

int main() {
    Trace local;
    return 0;  // 换成 std::exit(0); 再运行
}
```

两次运行的退出码都是 `0`。只有 `return 0` 打印了 `local destroyed`。把 `std::exit(0)` 挪到更深的函数里，调用链上当时仍然活着的自动对象一样会被跳过，包括 `main` 里的 `local`。[C++ 工作草案 · main 函数](https://eel.is/c++draft/basic.start.main)

## 二、C++ 标准库：每条退出路径清理什么

| 入口 | 执行的清理 | 常见用途 |
| --- | --- | --- |
| `main` 返回或到达末尾 | 局部析构，再走正常退出 | 应用程序日常关闭 |
| `std::exit` | 调用线程的线程局部析构、静态析构、普通回调及 C 流清理 | 由应用直接结束整个进程 |
| `std::quick_exit` | 快速退出回调 | 绕开已定位的静态收尾故障 |
| `std::_Exit` | 跳过析构和退出回调 | 关键收尾已经手动完成 |
| `std::abort` | 触发 `SIGABRT`，跳过常规清理 | 报告致命故障并保留诊断机会 |
| `std::terminate` | 交给终止处理函数，默认调用 `abort` | C++ 运行时处理无法继续的情况 |

### std::exit：跳过调用栈，保留退出清理

**第一步是线程局部析构。** 哪个线程调用 `std::exit`，就析构哪个线程已构造的 `thread_local` 对象。[C++ 工作草案 · 退出顺序](https://eel.is/c++draft/basic.start.term) · [退出函数](https://eel.is/c++draft/support.start.term)

**第二步是静态析构和 `atexit` 回调。** 两者可以交错。以常见的单线程、运行期初始化为例，先构造静态对象 A，再注册回调 B，最后构造静态对象 C，退出时的顺序就是 C 的析构、B、A 的析构。跨文件或多线程初始化时，要根据对象初始化和回调注册之间已经确定的先后关系推断退出时的执行顺序。[C++ 工作草案 · 静态析构与回调顺序](https://eel.is/c++draft/basic.start.term#6)

**第三步是处理 C 的 `FILE*`。** 正常退出会刷新未写出的 C 流缓冲、关闭还打开的 C 流，并删除 `std::tmpfile()` 创建的临时文件。`std::cout` 等 C++ 标准输出流也有自己的收尾机制，最后一个 `std::ios_base::Init` 实例析构时会刷新它们。自己创建的局部 `std::ofstream` 要靠自己的析构或显式关闭，尤其是直接调用 `std::exit` 时。[C++ 工作草案 · 退出函数](https://eel.is/c++draft/support.start.term#9) · [标准流初始化与刷新](https://eel.is/c++draft/ios.init)

**程序传给系统什么？** `0` 和 `EXIT_SUCCESS` 代表成功，`EXIT_FAILURE` 代表失败。其他数值的含义取决于平台和程序自己的约定。[C++ 工作草案 · 退出状态](https://eel.is/c++draft/support.start.term#9)

**父进程怎么读？** 在 Linux 上，父进程用 `waitpid` 等待子进程结束。子进程正常退出时，`WEXITSTATUS` 只取退出码的低 8 位，所以 `exit(256)` 会读成 `0`。子进程被信号终止时，用 `WIFSIGNALED` 判断终止原因，再用 `WTERMSIG` 读取信号编号。[Linux wait(2)](https://man7.org/linux/man-pages/man2/wait.2.html)

**Shell 怎么显示？** 在 Bash 里用 `$?` 查看上一条命令的状态。Bash 用 `126` 表示找到了命令却无法执行，用 `127` 表示找不到命令。命令被信号终止时，`$?` 的值是 `128 + 信号编号`。应用的自定义失败码可以在 1–125 里挑几个值，避免与这些状态混淆。[Bash 手册 · Exit Status](https://man7.org/linux/man-pages/man1/bash.1.html#EXIT_STATUS)

**什么时候选它？** 命令行程序打印帮助或发现参数有误时，可以在应用入口决定直接结束进程。`main` 自己拿到结果时，直接 `return` 就能同时完成局部清理。库函数遇到错误，应把状态或异常交给调用方。静态或线程局部对象的析构里调用 `std::exit` 会触发未定义行为，`atexit` 回调执行时已经处于退出流程，重入 `exit` 同样属于未定义行为。[C++ 工作草案 · main 函数](https://eel.is/c++draft/basic.start.main#4) · [C 工作草案 · §7.24.4.4](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf#page=381)

### std::quick_exit：跑完专用回调就结束

`std::quick_exit(code)` 会执行通过 `std::at_quick_exit` 注册的函数，再调用 `std::_Exit(code)`。退出前依次注册 A、B，运行时就是 B 先执行、A 后执行。自动对象、当前线程的 `thread_local` 对象、静态对象和 `atexit` 回调都跳过。C 标准 I/O 的缓冲刷新、流关闭和临时文件清理由底层实现决定。[C++ 工作草案 · quick_exit](https://eel.is/c++draft/support.start.term#13) · [C 工作草案 · §7.24.4.5](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf#page=381)

当调用栈指向暂时无法修复的静态析构或退出回调时，可以用 `quick_exit` 绕过去。调用前先写出需要保存的数据，并等待工作线程退出。快速退出回调如果还要写文件或等锁，退出过程也会等它完成。

### std::_Exit：连快速退出回调也跳过

`std::_Exit(code)` 直接进入进程终止路径，不执行 C++ 对象析构、`atexit` 或 `at_quick_exit` 回调。在本文的 Linux/glibc 实验里，它也不会帮忙刷新用户态的标准输出缓冲。操作系统仍会回收进程的地址空间和文件描述符等资源。业务上的保存、提交、删除或跨进程通知，需要在调用前完成。[C++ 工作草案 · _Exit](https://eel.is/c++draft/support.start.term#2) · [glibc · Linux _exit 实现](https://github.com/bminor/glibc/blob/release/2.39/master/sysdeps/unix/sysv/linux/_exit.c) · [Linux _exit(2)](https://man7.org/linux/man-pages/man2/_exit.2.html)

关键收尾已经手工做完、连快速退出回调都需要避开时，可以用这条路径直接交付退出状态。

### std::abort：主动报告致命故障

`std::abort()` 触发 `SIGABRT`，即使捕获该信号的处理函数随后返回，`abort` 也会使程序异常终止。它不执行 C++ 对象析构和两类退出回调。C 流缓冲是否写出由实现决定。Linux 默认对 `SIGABRT` 采取带 core 转储的终止动作，是否实际生成转储还受进程限制和系统配置影响。[C 工作草案 · §7.24.4.1](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf#page=380) · [C++ 工作草案 · 退出顺序](https://eel.is/c++draft/basic.start.term#8) · [Linux core(5)](https://man7.org/linux/man-pages/man5/core.5.html)

断言失败或程序发现内部状态已经损坏时，可以用这条路径留下调试线索。比如程序已经检测到队列的读写索引越过了分配的缓冲区，在崩溃现场留下调用栈比继续操作队列更有价值。

### std::terminate：交给终止处理函数

`std::terminate()` 调用终止处理函数。默认处理函数调用 `std::abort()`。应用可以用 `std::set_terminate` 更换它，先留下必要的诊断信息，再明确选择 `abort` 或 `_Exit` 等终止路径。自定义处理函数的契约是终止程序，它需要自行确保既不返回也不让异常逃出。[C++ 工作草案 · 终止处理函数](https://eel.is/c++draft/exception.terminate)

日常会遇到这些触发条件，每条都对应不同的排查位置。[C++ 工作草案 · terminate 触发条件](https://eel.is/c++draft/except.terminate)

- **异常无人捕获。** 异常逃出 `main` 或线程入口，外层没有相应的捕获代码。
- **异常逃出 `noexcept` 函数。** 该函数的调用者即使写了 `catch`，也接不到越过这条边界的异常。未捕获异常和越过 `noexcept` 的情况，都要按实现规则判断终止前展开了多少栈。
- **栈展开时析构又抛出异常。** 运行库正在处理第一个异常，对象析构时又让另一个异常逃了出去。
- **静态或线程局部对象初始化、析构失败。** 非局部的静态或线程局部变量初始化时抛出异常会触发终止。静态或线程局部对象析构时让异常逃出，也会触发终止。
- **退出回调让异常逃出。** 无论是 `atexit` 还是 `at_quick_exit` 的回调，异常逃出都进入 `terminate`。
- **`std::thread` 析构时 `joinable()` 为真。** 析构函数会调用 `std::terminate()`。线程函数跑完以后，`joinable()` 仍可能为真。
- **代码显式调用。** 比如应用有自己统一的致命错误处理入口，主动调用 `std::terminate()`。

### 三个注册函数分别管哪条路

**`std::atexit(f)`** 给正常退出注册一个无参数回调。从 `main` 返回也会进入这条路径。回调需要的数据应活到它被调用为止。比如 `main` 的局部配置在回调执行前就可能已经析构，回调不能再通过全局指针使用它。

**`std::at_quick_exit(f)`** 给 `quick_exit` 单独注册回调。注册两类回调时都可以检查返回值，`0` 表示成功。两张回调表独立，同一个操作确实需要在两条路径上做时，可以分别注册。[C++ 工作草案 · 退出回调](https://eel.is/c++draft/support.start.term)

**`std::set_terminate(f)`** 替换当前的终止处理函数并返回旧处理函数。应用可以在启动时统一设置它。[C++ 工作草案 · set_terminate](https://eel.is/c++draft/set.terminate)

### 运行库是怎么接上操作系统的

**GCC 和 Clang 的常见 ELF 环境。** 采用 Itanium C++ ABI 时，编译器通常用 `__cxa_atexit` 注册静态析构。ABI 定义的 `__cxa_finalize` 可以倒序执行相关条目，也允许进程退出时由运行库遍历注册表。glibc 2.39 的 `exit` 就在内部遍历退出表，最后进入 `_exit`。Linux 上这个包装函数调用 `exit_group`，内核结束整个线程组。[Itanium C++ ABI · DSO 析构](https://itanium-cxx-abi.github.io/cxx-abi/abi.html#dso-dtor) · [glibc · exit](https://github.com/bminor/glibc/blob/release/2.39/master/stdlib/exit.c) · [glibc · Linux _exit](https://github.com/bminor/glibc/blob/release/2.39/master/sysdeps/unix/sysv/linux/_exit.c)

**MSVC 和 Windows。** 微软 CRT 的文档说明，`exit` 先处理线程局部析构，再倒序调用经 `atexit` 和 `_onexit` 注册的函数，随后刷新文件缓冲。到了 Windows 进程层，`ExitProcess` 会结束进程及其线程，还会发送进程级 DLL 分离通知。[Microsoft CRT · exit](https://learn.microsoft.com/en-us/cpp/c-runtime-library/reference/exit-exit-exit) · [Windows · ExitProcess](https://learn.microsoft.com/en-us/windows/win32/api/processthreadsapi/nf-processthreadsapi-exitprocess)

### 实测：只换退出入口，哪些输出会留下

我用同一个单线程程序创建普通局部、`thread_local` 和静态对象，再注册两种退出回调。析构和回调往标准错误输出各写一条标记，程序预先往全缓冲的标准输出写一行。每次只切换最后的退出入口。实验环境是 Ubuntu 24.04、GCC 16.1、glibc 2.39，按 C++17 编译。

![单线程实测。main 返回执行三类析构和 atexit，exit 跳过局部析构，quick_exit 只执行专用回调。_Exit、abort 和默认 terminate 未执行所测析构和回调。](images/2bbf028adbe266c0.webp)

在这次实验中，`main` 返回与直接调用 `exit` 都写出了缓冲数据。前者多执行了一次局部对象析构。默认 `terminate` 还向标准错误输出打印了运行库诊断，随后与 `abort` 一样以 `SIGABRT` 结束。

## 三、操作系统：谁有机会把停止请求变成正常退出

以下信号行为以 Linux/POSIX 环境为例。操作系统可以向进程送信号，也可以直接终止它。能否清理取决于进程有没有机会重新运行自己的关停代码。[Linux signal(7)](https://man7.org/linux/man-pages/man7/signal.7.html)

| 触发方式 | 默认结果 | 程序还能做什么 |
| --- | --- | --- |
| `SIGTERM`、`SIGINT` | 终止进程 | 捕获停止请求，主动收尾 |
| `SIGKILL` | 强制终止进程 | 依靠平时保存和下次恢复 |
| `SIGSEGV`、`SIGFPE`、`SIGILL` | Linux 默认终止并尝试转储 | 用转储和调试器查故障 |
| 工作线程函数返回、`pthread_exit` | 结束调用线程 | 让其他线程继续，必要时 `join` |

**`SIGTERM` 与 `SIGINT` 是可处理的停止请求。** 常见的 `kill PID` 默认发 `SIGTERM`，终端里的 Ctrl-C 通常向前台进程组发 `SIGINT`。单线程程序可以让信号处理函数只设置一个标志，主循环看到标志后再保存数据、关文件并返回。处理函数可能打断本来正在写日志的代码，在里面再用 `printf`、流输出或普通互斥锁，会让退出多出新的故障点。[Linux signal(7)](https://man7.org/linux/man-pages/man7/signal.7.html) · [Linux signal-safety(7)](https://man7.org/linux/man-pages/man7/signal-safety.7.html)

**`SIGKILL` 没有程序内的收尾机会。** 进程不能捕获、屏蔽或忽略它。Linux 的 OOM killer 可能选中进程并强制终止它，断电则会让整个系统停下来。应对这类中断靠平时的事务提交、定期保存和重启恢复。[Linux signal(7)](https://man7.org/linux/man-pages/man7/signal.7.html) · [Linux 内核文档 · OOM killer](https://docs.kernel.org/admin-guide/mm/concepts.html#oom-killer)

**`SIGSEGV`、`SIGFPE`、`SIGILL` 常用于报告执行故障。** 非法内存访问、某些算术异常和非法指令都可能触发相应的信号。Linux 的默认动作是终止并尝试生成 core 转储。同步故障发生时，从信号处理函数返回可能回到原来的故障点。调查这类问题优先用系统转储和调试器定位，避免在故障现场启动复杂的日志和资源回收流程。[Linux signal(7)](https://man7.org/linux/man-pages/man7/signal.7.html) · [Linux core(5)](https://man7.org/linux/man-pages/man5/core.5.html)

**工作线程函数返回。** 函数里的普通局部对象按作用域析构，该线程已构造的 `thread_local` 对象也会析构。其他工作线程可以继续运行。[C++ 工作草案 · 线程局部析构](https://eel.is/c++draft/basic.start.term#2)

**显式调用 `pthread_exit`。** POSIX 会结束调用它的线程，执行该线程注册的清理函数和线程特定数据的析构函数。最后一条 POSIX 线程退出时，进程也会结束。[Linux pthread_exit(3)](https://man7.org/linux/man-pages/man3/pthread_exit.3.html)

**线程对象的析构。** 当 `joinable()` 为真时，`std::thread` 的析构函数调用 `std::terminate()`，C++20 的 `std::jthread` 则会发出停止请求，再调用 `join()`。线程函数要检查停止请求并处理阻塞等待，才有机会及时返回。[C++ 工作草案 · thread 析构](https://eel.is/c++draft/thread.thread.destr) · [jthread 析构](https://eel.is/c++draft/thread.jthread.cons)

## 四、怎么把退出做成一次可控的关停

**把资源的生命周期绑到局部对象。** 文件对象、锁守卫和拥有内存的智能指针都适合放在具体作用域里。让它们按作用域清理，跨文件的静态对象之间就少一层依赖。

**把结束进程的决定留给应用入口。** 库负责报告错误，应用决定重试、提示用户、放弃当前任务，还是返回失败码。把 `exit` 写进库函数，会让库的调用者失去这些选择。

**先通知线程停工，再等待收尾。** 关停时先停止接收新任务，通知工作线程并唤醒阻塞等待，再逐个 `join`。等工作线程退出后，再关闭共用的文件、日志和队列。

直接调用 `std::exit` 时，运行库会开始退出清理。仍在运行的工作线程可能访问正在析构的全局对象。[C++ 工作草案 · 退出顺序](https://eel.is/c++draft/basic.start.term)

**先用依赖库的显式关闭接口。** 调用库提供的 `shutdown`、`close` 或销毁函数，可以把释放资源的时机提前到应用还能报告错误的时候。如果正常返回仍会触发一个已确认有故障的静态析构，再考虑用 `quick_exit` 绕开它。应用也要接手其他被跳过的正常收尾。

**清理跨进程资源。** 应用自行创建了用于互斥的锁文件，就按协议删除它。应用负责管理 POSIX 命名共享内存时，按约定调用 `shm_unlink` 移除名字。[Linux shm_open(3)](https://man7.org/linux/man-pages/man3/shm_open.3.html)

**把需要持久化的数据写到存储设备。** `fflush` 或 `flush` 负责把数据从用户态缓冲交给系统。文件需要在断电后仍能恢复时，继续执行平台提供的同步操作，例如 Linux 的 `fsync`，并检查结果。[Linux fsync(2)](https://man7.org/linux/man-pages/man2/fsync.2.html)

**区分正常关闭和致命故障。** 正常关停走 `main` 返回，绕过指定清理时才选更短的路径。确认为致命故障时，`abort` 或默认的 `terminate` 能让调用方和调试器看到异常终止。

## 五、三个最小例子

### 例一：依赖库的静态析构会崩

假设库提供了 `a_shutdown()`，应用能用它显式收尾，但静态对象的析构仍然会崩。在下面的示例中，主程序先关闭库，再刷新自己的标准输出，最后跳过静态析构。快速退出回调只留下一条诊断，关键的刷新在调用前完成。

```cpp
#include <cstdio>
#include <cstdlib>

void a_init();
void a_run();
void a_shutdown();

int main() {
    a_init();
    a_run();
    a_shutdown();

    const int status = std::fflush(stdout) == 0
        ? EXIT_SUCCESS : EXIT_FAILURE;
    if (std::at_quick_exit([] {
        std::fputs("quick exit callback\n", stderr);
        std::fflush(stderr);
    }) != 0) {
        std::_Exit(EXIT_FAILURE);
    }
    std::quick_exit(status);
}
```

用模拟库分别运行三种退出方式，得到这些结果。

- 把 `std::quick_exit(status)` 改成 `return status`，程序打印库的静态析构标记，随后以 `SIGABRT` 结束。
- 调用 `std::quick_exit(status)`，程序打印库的关闭标记和快速退出回调的消息，保留已经刷新的输出，退出码为 `0`。
- 改用 `std::_Exit(status)`，程序仍保留已刷新的输出并以 `0` 退出，快速退出回调被跳过。

回调注册失败时，示例用 `std::_Exit(EXIT_FAILURE)` 结束进程。应用不需要这条诊断时，可以省去注册，在完成必要清理后直接调用 `std::_Exit(status)`。

实际库没有 `shutdown` 时，先确认它掌管的文件、线程和跨进程资源由谁收尾。

### 例二：收到 SIGTERM 或 Ctrl-C 后正常返回

这个 POSIX 单线程示例用 `sigaction` 注册处理函数。信号处理函数只写入 `sig_atomic_t` 标志，主循环每隔一小段时间检查一次。用 `kill -TERM <PID>` 或在前台按 Ctrl-C，都可以观察到局部对象正常析构。

```cpp
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <signal.h>
#include <thread>

volatile sig_atomic_t stop = 0;

void on_stop(int) { stop = 1; }

struct Session {
    ~Session() { std::puts("session closed"); }
};

int main() {
    struct sigaction action{};
    action.sa_handler = on_stop;
    sigemptyset(&action.sa_mask);
    if (sigaction(SIGTERM, &action, nullptr) == -1 ||
        sigaction(SIGINT, &action, nullptr) == -1) {
        return EXIT_FAILURE;
    }

    Session session;
    std::puts("ready");
    std::fflush(stdout);
    while (!stop) {
        std::this_thread::sleep_for(std::chrono::milliseconds(20));
    }
    return EXIT_SUCCESS;
}
```

多线程 POSIX 程序可以在创建工作线程前屏蔽这些信号，再用专门的线程调用 `sigwait` 收到停止请求，交给正常的线程同步机制处理。这样保存数据和协调关停都在普通线程上下文中完成。[Linux signal(7)](https://man7.org/linux/man-pages/man7/signal.7.html)

### 例三：自定义 terminate 留下一行诊断

下面用 POSIX 的 `write` 尝试往标准错误写一条固定消息，然后调用 `abort`。这条诊断直接写入标准错误描述符，绕过应用的日志系统和 C++ 输出缓冲。

```cpp
#include <cstdlib>
#include <exception>
#include <unistd.h>

[[noreturn]] void on_terminate() noexcept {
    constexpr char message[] = "fatal termination\n";
    (void)::write(STDERR_FILENO, message, sizeof(message) - 1);
    std::abort();
}

int main() {
    std::set_terminate(on_terminate);
    throw 1;  // 演示一个没有被捕获的异常
}
```

实验在标准错误上读到了 `fatal termination`，进程随后由 `SIGABRT` 终止。[C++ 工作草案 · terminate](https://eel.is/c++draft/exception.terminate) · [Linux write(2)](https://man7.org/linux/man-pages/man2/write.2.html)

## 最后：怎么选退出入口

- **程序正常结束**，从 `main` 返回，让局部对象在离开作用域时完成清理。
- **程序要主动从当前调用点结束整个进程**，`std::exit` 会保留静态清理和普通退出回调，跳过还活着的普通局部对象。
- **已经确认静态收尾有故障**，把关键清理提前，再用 `std::quick_exit`。连专用回调也要跳过时，用 `std::_Exit`。
- **程序不能继续执行**，用 `abort` 报告致命故障，或让 C++ 运行时通过 `terminate` 交给终止处理函数。
- **外部请求停止**，把可处理的信号变成一次正常返回。面对强制终止，数据恢复靠停机前已经完成的保存。

回到开头那个依赖库，先从调用栈找出崩的是局部析构、静态析构，还是退出回调。确认故障点以后，再选能绕开它、又能留下所需清理的那条路径。
