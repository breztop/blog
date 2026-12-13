---
title: C++ 函数模板：从类型推导到可变参数
date: '2026-10-01T23:30:44+08:00'
draft: false
author: 微风中的快乐
description: 一份循序渐进的函数模板笔记：读懂类型推导、转发引用、默认模板实参、非类型模板形参，以及参数包与折叠表达式。
tags:
- C++
- 函数模板
- 泛型编程
- C++20
categories:
- 编程语言
series:
- C++ 模板
series_no: 1
---

同一段比较逻辑，能不能同时用于 `int`、`double` 和 `std::string`？

函数模板给出的答案是：**先描述通用逻辑，再让编译器根据类型生成对应的函数特化。**

这篇笔记沿着一条学习路线展开：

> 定义模板 → 类型推导 → 转发引用 → 默认实参 → 非类型形参 → 重载 → 参数包。

示例覆盖 C++11、C++14、C++17 和 C++20。统一使用 C++20 编译即可运行文中的完整程序。

---

## 01 / 函数模板：一份逻辑，多种类型

函数模板可以看作创建函数的蓝图。`template<typename T>` 声明一个类型形参，函数体使用这个尚未确定的类型描述操作。

```cpp
#include <iostream>

template<typename T>
T max_value(T a, T b) {
    return (a > b) ? a : b;
}

int main() {
    std::cout << max_value(1, 2) << '\n';
    std::cout << max_value(1.2, 3.4) << '\n';
}
```

输出为：

```text
2
3.4
```

这里的 `typename` 也可以写成 `class`，对这种类型形参而言含义相同。

传入两个整数时，`T` 被推导为 `int`；传入两个 `double` 时，`T` 被推导为 `double`。不同模板实参对应不同的函数特化，重复使用同一特化不会因为多调用一次就再创建一个版本。



*一份模板蓝图，可以对应多个具体类型的函数特化。配图为概念示意。*

**类型也有使用条件。** 这个例子要求 `a > b` 能用于条件判断，参数传递和返回值构造也必须合法。模板并不意味着任意类型都能使用。

如果用 C++ Insights 查看转换结果，可以更直观地观察模板实例化。它展示的是编译器理解后的代码视图，**不是预处理器展开模板后的源文件**。

## 02 / 类型推导：为什么混合类型会失败？

观察下面两个调用：

```cpp
max_value(1, 2);      // T = int
// max_value(1, 1.2); // 推导失败
```

第二个调用需要从两个参数中推导出同一个 `T`：第一个参数对应 `int`，第二个参数对应 `double`，结果发生冲突。

> 对这里的 `T, T` 形参，模板推导不会先把 `int` 自动转换成 `double`，再决定 `T` 的类型。

可以明确告诉编译器希望使用的类型：

```cpp
max_value<double>(1, 1.2);
max_value(static_cast<double>(1), 1.2);
```

第一种先指定 `T = double`，随后按照普通参数传递规则转换实参；第二种先把两个实参统一为 `double`，再进行推导。

字符串也需要留意类型：

```cpp
#include <string>

std::string a = "alpha";
// max_value(a, "beta"); // std::string 与字符串字面量的推导不一致

max_value(a, std::string{"beta"});
max_value<std::string>(a, "beta");
```

另外，直接把两个字符串字面量传给按值接收的模板，数组通常会退化为指针；此时比较指针并不能实现想要的字符串字典序比较。比较文本时，优先明确使用 `std::string` 等字符串类型。

## 03 / 转发引用：让参数保持原来的值类别

在下面这个函数模板中，`T` 由调用推导，`T&&` 是**转发引用**，也常被称作“万能引用”。

```cpp
template<typename T>
void f(T&& value) {
    // ...
}
```

如果有 `int x = 10;`，推导结果如下：

| 调用 | 推导出的 T | 最终形参类型 |
| --- | --- | --- |
| `f(x)` | `int&` | `int&` |
| `f(10)` | `int` | `int&&` |

其中，`T = int&` 时，`T&&` 会经过引用折叠，得到 `int&`。

引用折叠的四种组合可以记成一张小表：

| 组合 | 结果 |
| --- | --- |
| `U&` 与 `&` | `U&` |
| `U&` 与 `&&` | `U&` |
| `U&&` 与 `&` | `U&` |
| `U&&` 与 `&&` | `U&&` |

**只有两边都是右值引用时，折叠结果才是右值引用。** 这些组合通过模板替换或类型别名产生，不能直接在声明里随意写“引用的引用”。

需要特别注意：`const T&&` 不是这里所说的转发引用，已经确定类型的 `int&&` 也不是。

### 为什么还需要 std::forward？

参数即使声明为 `T&&`，在函数体内直接使用它的名字，得到的表达式仍然是左值。

所以转发时需要 `std::forward<T>`：

```cpp
#include <iostream>
#include <utility>

void consume(int&) {
    std::cout << "lvalue\n";
}

void consume(int&&) {
    std::cout << "rvalue\n";
}

template<typename T>
void relay(T&& value) {
    consume(std::forward<T>(value));
}

int main() {
    int x = 10;
    relay(x);
    relay(10);
}
```

输出为：

```text
lvalue
rvalue
```



*转发时，左值仍作为左值传递，右值仍作为右值传递。*

`std::forward<T>` 依据 `T` 决定转换结果，可用 `static_cast<T&&>(value)` 理解其关键作用。它不是无条件去掉 `const`，也不是把所有参数都变成右值。

## 04 / 默认模板实参与返回类型

默认模板实参为无法从函数参数中推导的类型提供一个默认选择：

```cpp
template<typename T = int>
T zero() {
    return T{};
}

// 在函数体内调用：
zero();          // T = int
zero<double>();  // T = double
```

要区分两个位置：`template<typename T = int>` 设置的是**模板实参默认值**；函数形参中的 `int n = 100` 设置的是**函数调用的默认实参**。

标准库里的 `std::vector` 也使用默认模板实参，例如默认的分配器类型。`std::string` 则是 `std::basic_string<char>` 的类型别名，不是一个需要写成 `std::string<T>` 的模板。

### 从后置返回类型到简写函数模板

C++11 可以使用后置返回类型。下面的写法按值返回，并把条件表达式的类型中的引用和顶层 cv 限定去掉：

```cpp
#include <type_traits>

template<typename T1, typename T2>
auto max_mixed(const T1& a, const T2& b)
    -> typename std::decay<decltype(a > b ? a : b)>::type {
    return (a > b) ? a : b;
}
```

C++14 已经支持让函数的 `auto` 返回类型根据函数体推导：

```cpp
template<typename T1, typename T2>
auto max_mixed(const T1& a, const T2& b) {
    return (a > b) ? a : b;
}
```

C++20 则允许在普通函数形参位置使用 `auto`，形成简写函数模板：

```cpp
auto max_mixed(const auto& a, const auto& b) {
    return (a > b) ? a : b;
}
```

两个 `auto` 分别对应独立的类型形参，因此可以接收不同类型。能否比较、条件表达式如何形成结果，仍然要符合具体类型的规则。

如果把返回类型写成 `decltype(auto)`，推导可能保留引用。对于这种比较函数，若引用指向临时实参，调用结束后就可能悬空。**保留引用不是默认更好的选择，返回类型必须与对象生命周期一起考虑。**

## 05 / 非类型模板形参：把值写进模板

模板形参除了类型，也可以是值。这类参数通常称为非类型模板形参，英文简称 NTTP。

```cpp
#include <cstddef>
#include <iostream>

template<std::size_t N = 100>
void print_size() {
    std::cout << "Size is: " << N << '\n';
}

int main() {
    print_size();
    print_size<66>();
}
```

输出为：

```text
Size is: 100
Size is: 66
```

这里的 `N` 在模板实例化时就已确定，而不是运行时传进来的函数参数。

`std::array<T, N>` 是常见应用：`T` 表示元素类型，`N` 表示固定元素数量。`std::array<int, 3>` 与 `std::array<int, 5>` 是不同类型。

### C++20 扩展了可用类型

非类型模板形参可以使用符合规则的整数、枚举、指针和引用等类型。C++20 还增加了浮点类型和符合结构类型要求的类类型等支持。

“结构类型”有具体限制：例如可用的字面量类类型，其基类和非静态数据成员必须公开、不可为 `mutable`，并且类型也要满足对应要求。并不是所有类对象都能直接作为模板实参。

指针和引用的模板实参也有规则限制，例如不能直接引用字符串字面量、临时对象等。不能简单概括为“引用必须绑定编译期常量”或“不能指向不完全类型”。

### 一个编译期计算例子

```cpp
template<int N>
struct factorial {
    static_assert(N >= 0);
    static constexpr int value =
        N * factorial<N - 1>::value;
};

template<>
struct factorial<0> {
    static constexpr int value = 1;
};

static_assert(factorial<5>::value == 120);
```

这个例子用模板特化结束递归，再由常量表达式计算结果。由于结果类型是 `int`，这里只用小数值演示，不适用于任意大的阶乘。

`constexpr` 函数的结果也可以在满足规则时作为模板实参使用；这并不是到了 C++20 才出现的能力。

## 06 / 普通函数与函数模板可以重载

同名普通函数和函数模板可以同时存在：

```cpp
template<typename T>
T max_value(T a, T b) {
    return (a > b) ? a : b;
}

int max_value(int a, int b) {
    return (a > b) ? a : b;
}

// 在函数体内调用：
max_value(1, 2);       // 选择普通函数
max_value(1.2, 3.4);   // 选择函数模板
max_value<int>(1, 2);  // 显式使用函数模板
```

理解顺序是：先看候选是否可用，再比较实参转换等规则。在这个例子中，整数调用的两个候选匹配同样好，普通函数胜出；`double` 调用的模板匹配更好，胜过需要转换成 `int` 的普通函数。

> “总是优先普通函数”和“不能定义同名普通函数”都不准确。更复杂的重载还会涉及模板偏序与约束。

## 07 / 可变参数模板与折叠表达式

`typename... Args` 声明一个类型形参包；函数形参中的 `args` 则形成函数形参包。

它们让一个模板能够接收不同数量、不同类型的实参。C++17 的折叠表达式进一步简化了逐项处理。

### 例一：对多个数值求和

下面这个 C++20 示例要求至少有一个参数，并把输入限制为算术类型：

```cpp
#include <iostream>
#include <type_traits>

template<typename... Args>
requires (sizeof...(Args) > 0) &&
         (std::is_arithmetic_v<Args> && ...)
auto sum(const Args&... args) {
    using R = std::common_type_t<Args...>;
    return (static_cast<R>(args) + ...);
}

int main() {
    std::cout << sum(1, 2, 3.5, 4, 5) << '\n';
}
```

输出为 `15.5`。`std::common_type_t` 为这些数值类型提供共同类型，这里是 `double`。

这个类型工具不保证任意输入都能相加，也不保证数值转换总是精度无损；因此示例先明确了使用范围。

`(args + ...)` 属于一元右折叠，`(... + args)` 属于一元左折叠。折叠方向决定括号的分组方式；运算符具有副作用时，还要结合对应运算符的求值规则判断执行顺序。

### 例二：依次打印多个参数

```cpp
#include <iostream>

template<typename... Args>
void print(const Args&... args) {
    const char* separator = "";
    ((std::cout << separator << args,
      separator = " "), ...);
    std::cout << '\n';
}

int main() {
    print("Hello", 42, 3.14);
}
```

输出为 `Hello 42 3.14`，最后没有多余空格。这里使用逗号运算符折叠，依次执行每一项；`print()` 也可以成立，只输出换行。

### 例三：按运行时索引访问数组

```cpp
#include <cstddef>
#include <iostream>

template<typename T, std::size_t N,
         typename... Indices>
void print_elements(const T (&array)[N],
                    Indices... indices) {
    ((std::cout << array[indices] << ' '), ...);
    std::cout << '\n';
}

int main() {
    int values[] = {1, 2, 3, 4, 5};
    print_elements(values, 0, 2, 4);
}
```

输出的元素是 `1 3 5`。`N` 是非类型模板形参；但 `Indices...` 是**类型形参包**，`indices...` 是函数实参，其索引值并不是模板实参。

这里没有进行越界检查，调用方必须保证索引有效。模板本身不会自动让数组下标变得安全。

### 例四：把数值本身放入模板形参包

```cpp
#include <cstddef>
#include <iostream>

template<std::size_t... Ns>
void print_numbers() {
    ((std::cout << Ns << ' '), ...);
    std::cout << '\n';
}

int main() {
    print_numbers<1, 2, 3, 4, 5>();
}
```

这里的 `Ns...` 才是非类型模板形参包。数值在编译时确定，但 `std::cout` 输出仍发生在运行时。

另外，空参数包的一元折叠仅有少数运算符有默认结果：`&&` 为 `true`，`||` 为 `false`，逗号运算符为空操作。像求和里的 `+`，必须限制参数非空或另行提供初始值。

## 最后，记住这六件事

1. **模板描述通用逻辑。** 具体类型是否可用，取决于模板实际执行的操作。
2. **推导有自己的规则。** 混合类型不会自动统一成你期望的类型。
3. **转发引用需要结合推导与引用折叠理解。** 命名参数是左值，转发时使用 `std::forward`。
4. **返回值与生命周期一起考虑。** `decltype(auto)` 保留引用时，要注意悬空风险。
5. **类型包和数值包要分清。** 模板实参在编译时确定，不代表函数体中的所有工作都在编译时执行。
6. **折叠表达式从 C++17 开始可用。** 它替代的是参数包的展开写法，不会取消运算本身的使用条件。

学函数模板时，不必一次记住所有语法。先问自己三个问题：**参数怎么推导？函数体要求哪些操作？结果在什么时候、以什么类型产生？**

---

### 进一步阅读

- [C++ 标准草案：函数调用中的模板实参推导](https://eel.is/c++draft/temp.deduct.call)
- [C++ 标准草案：引用与引用折叠](https://eel.is/c++draft/dcl.ref)
- [C++ 标准草案：std::forward](https://eel.is/c++draft/forward)
- [C++ 标准草案：模板形参](https://eel.is/c++draft/temp.param)
- [C++ 标准草案：折叠表达式](https://eel.is/c++draft/expr.prim.fold)
- [Clang：各 C++ 版本的语言特性支持](https://clang.llvm.org/cxx_status.html)
- [C++ Insights：观察编译器理解后的代码](https://cppinsights.io/)

*本文配图由 AI 生成，用于辅助理解；语言规则以代码示例和标准说明为准。*
