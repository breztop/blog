---
title: How Does a C++ Program Exit?
date: '2026-11-23T22:56:05+08:00'
draft: false
author: 微风中的快乐
description: Compare returning from main with exit, quick_exit, _Exit and abort, including which cleanup routines run.
tags:
- C++
- Process Management
- Destructors
categories:
- Programming Languages
cover:
  image: images/09a15ac4b9932cab.webp
  relative: true
  hiddenInSingle: false
  alt: How Does a C++ Program Exit?
machineTranslated: true
---

**The C++ program exit entry is divided into three layers by the initiating: language and startup code, C++ standard library, operating system and signal.** Let `main` return when normal closing.

I recently wrote a front-end program. The function is running out and the program collapses every time it leaves `main`. I've put the problem in a pool that must be used and not changed. Which cleanup will be jumped together when you go around the troubles in the vault?

## I. LANGUAGE AND STARTING CODE: main What happens when you return?

In the case of a common desktop or server program, the operating system gives control to the start-up code of the operating library, which then calls `main`. `crt0` is the name of some tool chain for the start-up code. The following is a simplified call chain, which is finally taken over by the Platform ' s process termination mechanism.[C++ working draft . main function](https://eel.is/c++draft/basic.start.main) · [glibc Startup Code](https://github.com/bminor/glibc/blob/release/2.39/master/sysdeps/nptl/libc_start_call_main.h)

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

**`return code`.** When `main` returns, C++ destroys the living automatic object and then delivers return value to `std::exit`. The automatic object here is usually a normal local object in the function. Leaves a file, lock or memory to this object. destructor releases the resource when leaving scope. This is RAII. `return` in the normal function only returns to the caller, and return value of `main` enters the process exit process.[C++ working draft . main function](https://eel.is/c++draft/basic.start.main)

**Go to the end of `main`.** The last Right Bracket equals `return 0`. Both are Executive Board target destruction, reporting success to host. `return EXIT_FAILURE` can be written visibly if it is necessary to convey a failure to the caller.

**Unusual escape `main`.** C++ calls `std::terminate` when an anomaly processor for matching is not found. Whether to start the caller's place before calling is a matter of realization. If a program can handle a failed task, you can capture an anomaly from the upper layer, record the cause, and return the failure code from `main`.[C++ working draft . terminate trigger](https://eel.is/c++draft/except.terminate)

### Change line to see the difference between return and exit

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

The exit code for both runs is `0`. Only `return 0` printed `local destroyed`. Move `std::exit(0)` into a deeper function, so that the automatic object on the call chain that was still alive at the time is skipped, including `local` in `main`.[C++ working draft . main function](https://eel.is/c++draft/basic.start.main)

## II. C++ Standard library: what to clean up every exit path

| Imports | Clean-up performed | Common uses |
| --- | --- | --- |
| `main` returns or reaches the end | Local destruction, then exit normally | Applications closed daily |
| `std::exit` | Call thread local destruction, static destruction, normal echo and C flow cleanup for thread | End the whole process directly by application |
| `std::quick_exit` | Quick Exit Backback | I'm going to bypass the static tailings that have been located. |
| `std::_Exit` | Skip destruction and exit echoes | The key end is done manually. |
| `std::abort` | Trigger `SIGABRT`, skipping general cleanup | Reporting of fatal malfunctions and retention of diagnostic opportunities |
| `std::terminate` | Give to the termination process function, default call `abort` | C++ handles uncontinuable cases when running |

### std::exit: Skip caller, keep out clean

**The first step is thread local destruction.** Which thread calls `std::exit` and which thread constructed `thread_local` objects is destruction.[C++ Draft Work • Exit Order](https://eel.is/c++draft/basic.start.term) · [Quit function](https://eel.is/c++draft/support.start.term)

**The second step is static destruction and `atexit` echo.** The two can be staggered. Use the common single thread for initialization of the running period to construct static objectA, register for return B, and finally construct static objectC. The order of exit is destruction, B, A and destruction. When cross-file or multiple thread initializations, the order of execution at the exit is extrapolated according to the established sequence between object initialization and callback registration.[C++ working draft . Static destruction and echo order](https://eel.is/c++draft/basic.start.term#6)

**The third step is to process C's `FILE*`.** Normal exit refreshs the unwritten C current buffer, closes the open C stream, and removes the temporary file created by `std::tmpfile()`. `std::cout` et al. Standard C++ output also has its own closing mechanism, and the last `std::ios_base::Init` instance destruction refreshs them. The local `std::ofstream` created by itself is closed by its own destruction or visible, especially when calling `std::exit`.[C++ Draft Task . Exit function](https://eel.is/c++draft/support.start.term#9) · [Standard stream initialization and refreshing](https://eel.is/c++draft/ios.init)

**What's the program going to the system?** `0` and `EXIT_SUCCESS` for success, `EXIT_FAILURE` for failure. The meaning of other values depends on the agreement of the platform and the process itself.[C++ Draft Work . Exiting Status](https://eel.is/c++draft/support.start.term#9)

**Father, process how?** On Linux, the father process with `waitpid` waits for the Son process to end. Son process When normal exits,`WEXITSTATUS` Only take the lower 8 bits of exit code, so... `exit(256)` I'll read it. `0`. Sub process When the signal terminates, use `WIFSIGNALED` to determine the cause of the termination and read the signal number with `WTERMSIG`.[Linux wait(2)](https://man7.org/linux/man-pages/man2/wait.2.html)

**What does the shell see?** In Bash, `$?` gives the previous command’s status. Bash uses `126` when it finds a command but cannot run it and `127` when it cannot find it. If a signal terminates the command, `$?` is `128 + signal number`. Choose application errors in the range 1–125 to avoid ambiguity. [Bash Handbook Exit Status](https://man7.org/linux/man-pages/man1/bash.1.html#EXIT_STATUS)

**When do you pick it?** If the command liner print help or finds an error in the parameter, you can end process directly at the application entry. `main` When you get your own results, just go. `return` It's a good way to clean up the locals. Library function should give the state or anomaly to the caller. Static or thread Local object destruction Incoming `std::exit` It triggers undefined behaviour.`atexit` Revert execution is already in the exit process. Re-entry `exit` It is also an undefined act.[C++ working draft . main function](https://eel.is/c++draft/basic.start.main#4) · [C Working draft § 7.24.4.4](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf#page=381)

### std::quick_exit: Completion after running a dedicated return

`std::quick_exit(code)` performs the function registered with `std::at_quick_exit`, and calls `std::_Exit(code)`. Register A, B before exit, and run B before executing A. Automatic objects, `thread_local` objects for the current thread, static object and `atexit` echoes are skipped. C The buffers of standard I/O are determined by the bottom level.[C++ Working Draft . quick_exit](https://eel.is/c++draft/support.start.term#13) · [C Working draft § 7.24.4.5](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf#page=381)

When calling a pad to a temporarily unrepairable static destruction or to exit the echo, you can go around it with `quick_exit`. Writes the data to be saved before calling and waits for work thread to exit. The exit process also awaits completion if the document or other locks are to be written.

### std::_Exit: Skipped even fast exit echo

`std::_Exit(code)` directly into the process termination path, does not perform C++ objects destruction, `atexit` or `at_quick_exit` echoes. In this Linux/ glibc experiment, it will not help refresh the standard output buffer in the user state. The operating system still recovers resources such as process address space and file descriptors. Operational save, submit, delete or cross-process notifications need to be completed before calling.[C++ Working Draft _ _ Exit](https://eel.is/c++draft/support.start.term#2) · [glibc Linux _ exit Achieved](https://github.com/bminor/glibc/blob/release/2.39/master/sysdeps/unix/sysv/linux/_exit.c) · [Linux _exit(2)](https://man7.org/linux/man-pages/man2/_exit.2.html)

When the key closing has been done manually and even rapid exit returns need to be avoided, this path can be used to deliver the exit status directly.

### std::abort: Active reporting of fatal malfunctions

`std::abort()` triggers `SIGABRT`, and even if the processing function that captures the signal returns, `abort` causes the program to cease abnormally. It does not perform C++ objects destruction and two exit echoes. C The flow buffers are stated as being determined by fulfilment. Linux By default, `SIGABRT` will be terminated with core dumps, and process limitations and system configuration will influence the actual generation of the dumps.[C Working draft § 7.24.4.1](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf#page=380) · [C++ Draft Work • Exit Order](https://eel.is/c++draft/basic.start.term#8) · [Linux core(5)](https://man7.org/linux/man-pages/man5/core.5.html)

This path can be used to leave a debugging trail when it is asserted that the internal state has been damaged. For example, the process has detected that the queued reading and writing index crossed the allocated buffer zone and that it is more valuable to leave a call pad at the crash site than to continue to operate the queue.

### std::terminate: Give termination process function

`std::terminate()` calls for an end-processing function. The default processing function calls `std::abort()`. The application can be replaced with `std::set_terminate`, leaving the necessary diagnostic information, and then clearly choosing the `abort` or `_Exit` termination path. The custom processing function is a contract that terminates the program, and it needs to ensure that it neither returns nor lets the anomaly escape.[Draft C++ Worker _ Termination Process Function](https://eel.is/c++draft/exception.terminate)

These trigger conditions are met on a regular basis, and each article corresponds to a different screening position.[C++ working draft . terminate trigger](https://eel.is/c++draft/except.terminate)

- **Anomalous unacquired.** Unusual escapes from the `main` or thread entrances, with no corresponding catch code on the outer layer.
- **The `noexcept` function escapes abnormally.** The caller of this function cannot receive an anomaly crossing the border, even if it has `catch`. The failure to catch anomalies and the crossing of `noexcept` is judged by the number of cadastrals that were opened prior to termination according to the realization rules.
- **destruction was thrown out of an anomaly when the place was expanded.** The operating library is processing the first anomaly, and the object destruction lets another anomaly escape.
- **Static or thread Local object initialization, destruction Failed.** The occurrence of an anomaly during the initialization of a non-local static or thread local variable triggers the termination. A static or thread local object escapes an anomaly at destruction and triggers an end.
- **Quit calling back to escape the anomaly.** Whether `atexit` or `at_quick_exit` returns, the exception escapes into `terminate`.
- **`std::thread` destruction `joinable()` is true.** destructor calls `std::terminate()`. After the thread function runs, `joinable()` may still be true.
- **Code is clearly called.** For example, apply a single, fatal bug processing entry to call `std::terminate()`.

### Three registrations are in charge of which way to go.

**`std::atexit(f)`** Returns a non-parametric return to the normal checkout. Returns from `main` will also enter this path. The data required for the callback should remain in place until it is called. For example, the local configuration of `main` may have been destruction before it was implemented, and the echo can no longer be used through global pointer.

**`std::at_quick_exit(f)`** To `quick_exit` to register a separate return. Both types of returns can be checked for return value, and `0` for success. Two return forms are independent and the same operation can be registered separately if it is indeed necessary to do it on two paths.[C++ Draft Work • Exiting Return](https://eel.is/c++draft/support.start.term)

**`std::set_terminate(f)`** Replaces the current termination processing function and returns the old processing function. The application can be set uniformly on startup.[C++ Working Draft . set_terminate](https://eel.is/c++draft/set.terminate)

### How the operating library connected to the operating system

**Common ELF environments for GCC and Clang.** When itanim C++ ABI was used, compiler Usually. `__cxa_atexit` Register static destruction . `__cxa_finalize` as defined by ABI can execute the entries in reverse and allow process exits to be registered by running a library. `exit` of glibc 2.39 is just inside the exit table and ends with `_exit`. This packaging function on Linux calls `exit_group`, and the kernel ends the entire thread group.[Itanium C++ ABI · DSO destruction](https://itanium-cxx-abi.github.io/cxx-abi/abi.html#dso-dtor) · [glibc · exit](https://github.com/bminor/glibc/blob/release/2.39/master/stdlib/exit.c) · [glibc · Linux _exit](https://github.com/bminor/glibc/blob/release/2.39/master/sysdeps/unix/sysv/linux/_exit.c)

**MSVC and Windows.** Microsoft CRT documents explain that `exit` first handles thread local destruction, then reverses the functions registered with `atexit` and `_onexit` and then refreshs the file buffer. Upon Windows process, `ExitProcess` will end process and its thread and send process DLL separation notifications.[Microsoft CRT · exit](https://learn.microsoft.com/en-us/cpp/c-runtime-library/reference/exit-exit-exit) · [Windows · ExitProcess](https://learn.microsoft.com/en-us/windows/win32/api/processthreadsapi/nf-processthreadsapi-exitprocess)

### On-the-ground: exit only from the entrance, which outputs will remain.

I use the same single thread program to create normal local, `thread_local` and static object exit echoes. destruction and the return to the standard error output each with a mark, and the program prewrites to the full buffer standard output line. Only the last exit entrance is to be changed at each time. The experimental environment is Ubuntu 24.04, GCC 16.1, glibc 2.39, compiled by C++17.

![Single thread measurements. main returns three categories of destruction and atexit, exit skips local destruction and quick_exit performs only special echoes. _Exit, abort and default terminate do not execute the measured destruction and echoes.](images/2bbf028adbe266c0.webp)

In this experiment, both `main` returns and direct call `exit` wrote buffer data. The former executed a partial object destruction more times. The default `terminate` also prints the running library diagnosis for a standard error output, and then ends with `SIGABRT` as with `abort`.

## Operational system: who has the opportunity to turn a stop request into a normal exit

The following signal behaviour is taken as an example of an Linux/POSIX environment. The operating system can send a signal to process or it can be terminated directly. Cleaning up depends on process having no chance to rerun his own shutdown code.[Linux signal(7)](https://man7.org/linux/man-pages/man7/signal.7.html)

| Trigger Method | Default result | What else can the program do? |
| --- | --- | --- |
| `SIGTERM`、`SIGINT` | Terminate process | Capture stop request. |
| `SIGKILL` | Force termination process | Reliance on normal saving and next recovery |
| `SIGSEGV`、`SIGFPE`、`SIGILL` | Linux Default termination and attempt to dump | Use of dump and debugger to detect malfunctions |
| Working thread function returns, `pthread_exit` | End Call thread | Let the other thread continue, if necessary, `join`. |

**`SIGTERM` and `SIGINT` are manageable stop requests.** Common `kill PID` default `SIGTERM` and terminal Ctrl-C usually forward process group `SIGINT`. A single thread application allows the signal processing function to set only one sign, and the main loops the mark and then saves the data, closes the file and returns. The processing function may break the code that was writing the log, using `printf`, streaming or ordinary cross-locks in it, and will make exits more likely to be new trouble spots.[Linux signal(7)](https://man7.org/linux/man-pages/man7/signal.7.html) · [Linux signal-safety(7)](https://man7.org/linux/man-pages/man7/signal-safety.7.html)

**`SIGKILL` There is no closing opportunity in the program.** process cannot capture, shield or ignore it. OOMkiller for Linux may select process and force it to be terminated, and the power outage will stop the entire system. Such interruptions should be subject to the submission, regular preservation and resumption of normal business.[Linux signal(7)](https://man7.org/linux/man-pages/man7/signal.7.html) · [Linux kernel document . OOM killer](https://docs.kernel.org/admin-guide/mm/concepts.html#oom-killer)

**`SIGSEGV`, `SIGFPE`, `SIGILL` are often used to report executive failures.** Illegal memory visits, certain arithmetical anomalies and illegal instructions may trigger the corresponding signal. The default action for Linux is to terminate and try to generate core dumps. When a synchronisation failure occurs, the signal processing function returns the possibility to return to the original failure point. The investigation of such issues prioritizes system dumps and debugger positioning and avoids the initiation of complex log and resource recovery processes at failure sites.[Linux signal(7)](https://man7.org/linux/man-pages/man7/signal.7.html) · [Linux core(5)](https://man7.org/linux/man-pages/man5/core.5.html)

**The working thread function returns.** The normal local object in the function press scopedestruction, and the thread constructed `thread_local` object will also be destruction. Other jobs thread can continue running.[C++ working draft . thread Local destruction](https://eel.is/c++draft/basic.start.term#2)

**Visible call `pthread_exit`.** POSIX ends its call to thread and performs the thread registered cleanup function and thread specific data destructor. The last POSIX thread exits and the process ends.[Linux pthread_exit(3)](https://man7.org/linux/man-pages/man3/pthread_exit.3.html)

**destruction for an thread object.** When `joinable()` is true, destructor of `std::thread` calls `std::terminate()`, and `std::jthread` of C++20 makes a stop request and calls `join()`. The thread function checks to stop the request and handles blockage waiting before there is a chance to return in time.[C++ working draft thread destruction](https://eel.is/c++draft/thread.thread.destr) · [jthread destruction](https://eel.is/c++draft/thread.jthread.cons)

## How to make exit a controlled shutdown.

**Tie resource lifetime to a local object.** File objects, lock guards and memory-bearing intelligence pointer are suitable for placement in specific scope. Let them clean up by pressing scope, leaving a less reliance between static objects across files.

**Leave the process decision to the application portal.** The library reports errors and uses a decision to retry, alert the user, abandon the current task or return the failure code. Writes `exit` into a library function, which deprives the user of the library of these options.

**Notify thread to stop work and wait until the end.** Stopped receiving new tasks, notifying work thread and awakening block while waiting, and then one `join` by one. Closes the shared files, logs, and queues after work thread exits.

When you call `std::exit`, the running library starts to exit clean-up. The work thread that is still running may access the global object that is in destruction.[C++ Draft Work • Exit Order](https://eel.is/c++draft/basic.start.term)

**Turns the interfaces off visibly with the library.** Call the `shutdown`, `close` or destruction function provided by the library to advance the release of resources to the time when the application can also report errors. If the normal return still triggers a static destruction confirmed malfunction, then consider `quick_exit` bypassing it. The application also takes over other skipped normal closings.

**Cleans up the process resource.** The application itself creates a locked file for mutual rejection, and deletes it as agreed. Apply the POSIX name sharing memory to remove the name as requested by `shm_unlink`.[Linux shm_open(3)](https://man7.org/linux/man-pages/man3/shm_open.3.html)

**Write the data that needs to be sustained to the storage device.** `fflush` or `flush` is responsible for handing the data over to the system from the user state buffer. The document needs to continue the synchronisation provided by the platform, such as Linux for `fsync`, and check the results when it can still be recovered after the power is out.[Linux fsync(2)](https://man7.org/linux/man-pages/man2/fsync.2.html)

**Distinguishing normal closures from fatal failures.** Normal level stops `main` returns, prefers a shorter path only after bypassing the specified cleanup. `abort` or default `terminate` when it is determined to be fatal failure allows the caller and debugger to see an abnormal termination.

## Five, three minimum examples.

### Example one: the destruction static that relies on the library will collapse.

Assumption library provides an `a_shutdown()` application that can be used to visibly close, but destruction of static object still collapses. In the example below, the main program closes the library, refreshs its standard output and skips static destruction. Rapid exit returns leave only one diagnosis, and key refreshers are completed before callback.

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

These results are obtained by running three separate exits using the simulation library.

- Change `std::quick_exit(status)` to `return status`, the static destruction tag in the program library, and then end with `SIGABRT`.
- Call `std::quick_exit(status)`, the message on the program library to close the mark and quickly exit the echo, save the new output, exit code `0`.
- Converts to `std::_Exit(status)`, the program retains the fresh output and exits with `0` and quickly exits the echoes and skips.

When calling back to register failed, the example ends with `std::_Exit(EXIT_FAILURE)` process. When this diagnosis is not required, you can save registration and call `std::_Exit(status)` directly after completion of the necessary clean-up.

When the actual library does not have an `shutdown`, confirm who closes the files, thread and cross-process resources that it controls.

### Example 2: Return normally after receiving SIGTERM or Ctrl-C

This example of POSIX single thread is registered as an `sigaction` processing function. The signal processing function only writes to the `sig_atomic_t` sign, and the main loop is checked every small time. `kill -TERM <PID>` or Ctrl-C press the front desk to see that local objects are normal destruction.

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

The multiple thread POSIX program can block these signals before creating work thread, and then use a special thread to call `sigwait` to receive a stop request and to process the normal thread sync mechanism. This saves data and coordinates the shutdown in the normal thread context.[Linux signal(7)](https://man7.org/linux/man-pages/man7/signal.7.html)

### Example 3: Custom terminate leaving a line of diagnosis

`write` of POSIX below tries to write a fixed message to a standard error and then calls `abort`. This diagnosis is written directly to the standard error profiler, bypassing the applied log system and the C++ output buffer.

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

The experiment read `fatal termination` on a standard error, process was subsequently terminated by `SIGABRT`.[C++ Working Draft . terminate](https://eel.is/c++draft/exception.terminate) · [Linux write(2)](https://man7.org/linux/man-pages/man2/write.2.html)

## Finally: how to exit the entrance

- **The procedure is closed. **returns from `main`, allowing local objects to finish cleaning when leaving scope.
- **Program has to end the whole process from the current call point**`std::exit` retains static clean-up and normal exit echoes, skipping normal local objects still alive.
- **We've confirmed static failure.**, clear the key ahead and use `std::quick_exit`. Even dedicated echoes are out of date with `std::_Exit`.
- **Program cannot continue.**, report a fatal failure with `abort`, or let C++ run through `terminate` to terminate the processing function.
- **External request stopped**, turn the treatable signal into a normal return. In the face of mandatory terminations, the data are restored to those that were completed before the shutdown.

Go back to the library where you started, first find out if the downfall was local destruction, static destruction, or quit the echo. After identifying the failure point, the path that will bypass it and leave behind the required clean-up will be selected.
