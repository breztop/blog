---
title: C++ 变量模板：把类型映射为值
date: '2026-10-13T21:51:19+08:00'
draft: false
author: 微风中的快乐
description: 变量模板从 C++14 开始可用。读懂类型相关常量、constexpr 与 inline、默认实参、数值参数包、类静态成员模板和标准库的 _v 写法。
tags:
- C++
- 变量模板
- 类型特征
- constexpr
categories:
- 编程语言
series:
- C++ 模板
series_no: 3
---

函数模板描述一组函数，类模板描述一组类型。如果希望**一份定义，对应不同类型或数值参数下的变量**，就可以使用变量模板。

最常见的例子，是按类型提供常量或类型判断结果。你经常见到的 `std::is_same_v<T, U>`，正是变量模板的一种应用。

> 本篇路线：基本定义 → constexpr 与 inline → 不同特化 → 默认实参 → 参数包 → 类静态成员 → 标准库应用。

变量模板从 C++14 开始可用；文中带 `inline` 或使用标准库 `_v` 的示例需要 C++17，`std::numbers` 示例需要 C++20。

---

## 01 / 一份定义，一组类型相关的值

```cpp
template<typename T>
constexpr T pi =
    static_cast<T>(3.14159265358979323846L);

constexpr double pi_double = pi<double>;
constexpr float pi_float = pi<float>;
```

`pi` 是变量模板；`pi<double>` 与 `pi<float>` 是不同的变量模板特化，分别具有相应的类型和初始化值。



*类型参数确定具体特化；不同类型的表示能力也不同。*

这个写法并不会保证所有 `T` 都适合表示圆周率。比如 `pi<int>` 的转换会丢掉小数部分，得到 `3`。设计变量模板时，仍然要明确允许哪些类型。

### 变量模板不一定是编译期常量

```cpp
#include <cstddef>

template<typename T>
inline std::size_t count = 0;

// 在函数体内使用：
++count<int>;
++count<double>;
```

这里每种类型都有自己的可修改计数值。变量模板负责把参数映射到变量，`constexpr` 才进一步限制初始化和常量表达式的使用。

因此，“变量模板”与“编译期常量”不是同一个概念。

## 02 / constexpr、const 与 inline 分别做什么？

```cpp
#include <limits>
#include <type_traits>

template<typename T>
inline constexpr T max_value =
    std::numeric_limits<T>::max();

static_assert(std::is_same_v<
    decltype(max_value<int>), const int>);
```

这个例子里：

- `template` 定义参数化的变量家族。
- `constexpr` 要求满足常量初始化规则，并让对象具有 `const` 属性。
- `inline` 是 C++17 的内联变量机制，用于支持符合规则的跨翻译单元多重定义。

所以 `decltype(max_value<int>)` 是 `const int`，不是 `int`。

### 写进头文件时，为什么常见 inline constexpr？

C++17 起，命名空间作用域的内联变量可以放在头文件中，被多个翻译单元包含。在满足定义一致性等规则时，同一个内联变量实体共享其地址。

`inline` 在这里并不是“要求编译器把变量展开”，也不能简单理解成“更快”。它主要处理定义和链接层面的语义。

`constexpr` 与 `inline` 的职责不同。命名空间作用域的 `constexpr` 变量不能一概认为自动拥有内联变量语义。

## 03 / 不同模板实参，对应不同特化

变量模板不仅可以接收类型，还可以接收数值：

```cpp
#include <cstddef>

template<std::size_t N>
inline constexpr std::size_t fixed_value = N;

static_assert(fixed_value<10> == 10);
static_assert(fixed_value<20> == 20);
static_assert(
    &fixed_value<10> != &fixed_value<20>);
```

这里 `<10>` 与 `<20>` 选择不同的变量特化。相同特化被多次使用，也不会因为多用一次就变成另一个变量。

当代码需要这些对象的地址时，地址必须符合语言对不同对象的规定；如果只需要常量值，编译器也可能直接使用常量结果。**不能据此断言每次实例化都会在最终程序里保留一个可见符号和独立内存占用。**

`inline` 共享的是同一个特化在不同翻译单元中的实体，不会把不同模板实参的特化合成同一个变量。

## 04 / 默认实参：变量模板也需要写出尖括号

```cpp
#include <cstddef>

template<typename T = int>
inline constexpr T default_value = T{};

constexpr int zero = default_value<>;
constexpr double decimal_zero =
    default_value<double>;

template<std::size_t N = 66>
inline constexpr std::size_t size_value = N;

constexpr auto ten = size_value<10>;
constexpr auto sixty_six = size_value<>;
```

`default_value<>` 明确表示使用模板默认实参，因此等价于 `default_value<int>`。

这里不能把变量模板名直接当作一个已经确定的变量来用。即使所有模板形参都有默认值，使用时也需要相应的模板实参列表。

类型形参决定对象的类型，非类型形参提供值；它们都可以有默认实参，但含义不同。

## 05 / 参数包：把一组数值组成常量对象

```cpp
#include <array>
#include <cstddef>
#include <type_traits>

template<std::size_t... Values>
inline constexpr
std::array<std::size_t, sizeof...(Values)>
    value_array = {Values...};

static_assert(value_array<1, 2, 3>.size() == 3);
static_assert(value_array<1, 2, 3>[1] == 2);

static_assert(std::is_same_v<
    decltype(value_array<1, 2, 3>),
    const std::array<std::size_t, 3>>);
```

`Values...` 是非类型模板形参包，`sizeof...(Values)` 给出其长度。包展开后，这些值成为 `std::array` 的初始化内容。

这个组合有几个容易混淆的版本要求：

| 特性 | 开始支持的版本 |
| --- | --- |
| 可变参数模板 | C++11 |
| 变量模板 | C++14 |
| 内联变量、标准库 `_v` 便利写法 | C++17 |

把它们组合在一起时，需要按照实际使用的最高版本要求选择语言标准。

## 06 / 类中的静态数据成员模板

变量模板也可以作为类的静态数据成员模板出现：

```cpp
#include <limits>

struct Configuration {
    static constexpr int timeout = 30;

    template<typename T>
    static constexpr T epsilon =
        std::numeric_limits<T>::epsilon();
};

constexpr double epsilon_double =
    Configuration::epsilon<double>;

constexpr float epsilon_float =
    Configuration::epsilon<float>;
```

`Configuration` 本身是普通类，而 `epsilon` 是静态数据成员模板。可以通过类名和模板实参访问，不需要先创建对象。

### C++17 的隐式 inline

C++17 起，声明为 `constexpr` 的静态数据成员隐式具有 `inline` 语义。因此，这类成员通常可以在类内完成定义。

但“C++17 以前所有静态成员都必须在类外定义”太笼统了：较早标准已经允许某些 `const` 整数成员或 `constexpr` 静态成员在类内写初始化器；在被 ODR 使用等情况下，才可能还需要相应的类外定义。

另一个普通内联静态变量的例子是：

```cpp
struct Settings {
    inline static int retry_count = 3;
};
```

它可以修改，也不要求初始化表达式属于编译期常量。再次说明：`inline` 与 `constexpr` 各自解决不同的问题。

## 07 / 标准库的 _v：把类型特征读成一个值

```cpp
#include <type_traits>

static_assert(std::is_same_v<int, int>);
static_assert(!std::is_same_v<int, double>);
static_assert(std::is_integral_v<unsigned>);
static_assert(std::is_pointer_v<int*>);
```



*类型特征把关于类型的问题，表示为可使用的布尔值。*

C++17 的 `_v` 便利写法让这些判断更简洁。以 `std::is_same` 为例：

```cpp
std::is_same<int, double>::value;
std::is_same_v<int, double>;
```

二者给出相同判断结果。可以把 `_v` 的设计理解成对类型特征类模板中 `::value` 的变量模板封装。

此外，`std::is_same_v<const int, int>` 为 `false`。如果想忽略某些修饰，需要先明确自己要比较的是原始类型，还是经过转换后的类型。

### C++20 的数学常量

```cpp
#include <numbers>

constexpr double circle_pi =
    std::numbers::pi_v<double>;
constexpr float small_pi =
    std::numbers::pi_v<float>;
```

`std::numbers::pi_v<T>` 为受支持的浮点类型提供圆周率常量。与开头的简单自定义示例不同，不能把它当作可以任意传入整数类型的模板。

这类变量模板很适合需要按类型选择常量的泛型代码。

## 最后，记住这五件事

1. **变量模板从 C++14 开始可用。** 它描述一组参数化的变量。
2. **不是所有变量模板都是常量。** 可修改变量也可以模板化。
3. **constexpr 与 inline 要分开理解。** 一个涉及常量语义，一个涉及定义与链接。
4. **不同实参对应不同特化。** 优化后的程序布局不能只根据模板语法推断。
5. **_v 是熟悉这项特性的好入口。** 从类型特征读起，再设计自己的类型相关值。

读变量模板时，可以先问：**模板实参是什么？具体变量的类型是什么？它能修改吗？是否要用于常量表达式？**

---

### 进一步阅读

- [C++ 标准草案：模板与变量模板](https://eel.is/c++draft/temp.pre)
- [C++ 标准草案：模板的实例化](https://eel.is/c++draft/temp.inst)
- [C++ 标准草案：静态数据成员](https://eel.is/c++draft/class.static.data)
- [C++ 标准草案：类型特征](https://eel.is/c++draft/type.traits)
- [C++ 标准草案：数学常量](https://eel.is/c++draft/numbers)
- [Clang：各 C++ 版本的语言特性支持](https://clang.llvm.org/cxx_status.html)

*本文配图由 AI 生成，用于辅助理解；语言规则以标准说明为准。*
