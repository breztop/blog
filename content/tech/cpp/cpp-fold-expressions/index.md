---
title: C++17 折叠表达式：读懂省略号、括号与空参数包
date: '2026-11-16T22:42:29+08:00'
draft: false
author: 微风中的快乐
description: 从四种写法到打印、求和、类型判断和字符串拼接，用展开式看清左右折叠、初值与空包的边界。
tags:
- C++
- C++17
- 折叠表达式
- 可变参数模板
- 模板
categories:
- 编程语言
series:
- C++ 模板
series_no: 9
---

可变参数模板能接收一串参数。接下来，我们常常要对它们逐个输出、计算总和，或者检查它们是否满足同一个条件。

**C++17 的折叠表达式，用一条组合规则把参数包展开成表达式。** 读懂它的关键，是把省略号还原成具体括号。

## 01 / 先分清参数包与运算符

```cpp
template<class... Args>
auto sum(Args... args) {
    return (0 + ... + args);
}

// sum(1, 2, 3)
// 展开为：((0 + 1) + 2) + 3
```

`args` 是待展开的参数包，`+` 是连接元素的运算符，`0` 是不包含该参数包的初始表达式。外层圆括号属于折叠表达式的语法，不能直接删掉。

这并不限定参数一定是整数。每一步是否有效、结果是什么类型，仍取决于实际操作数和运算符。

## 02 / 四种形式：先看初值，再看结合方向

把三个包元素记作 `a`、`b`、`c`，初值记作 `init`：

```cpp
// 一元左折叠
(... op pack)
// ((a op b) op c)

// 一元右折叠
(pack op ...)
// (a op (b op c))

// 二元左折叠
(init op ... op pack)
// (((init op a) op b) op c)

// 二元右折叠
(pack op ... op init)
// (a op (b op (c op init)))
```

这里是语法示意，`op` 和 `pack` 需要替换为真实运算符与参数包。二元折叠中，省略号两边必须使用**同一个运算符**。



## 03 / 用减法看出左右差别

```cpp
template<int... I>
inline constexpr int left_sub = (... - I);

template<int... I>
inline constexpr int right_sub = (I - ...);

// left_sub<10, 3, 2>  → (10 - 3) - 2 → 5
// right_sub<10, 3, 2> → 10 - (3 - 2) → 9
```

**左、右说的是表达式的结合结构，不是通用的求值先后保证。** 涉及副作用时，还要看具体运算符的排序规则；不要把“右折叠”简单理解成所有动作都从右向左执行。

## 04 / 空包：哪些运算有默认答案

对空参数包，一元折叠只有下面三类默认结果：

- `&&`：`true`。
- `||`：`false`。
- `,`：`void()`，一个无值表达式。

一元 `+`、`*` 等折叠没有空包结果。若业务需要支持空包，可以显式给出合适的初值：

```cpp
template<int... I>
inline constexpr int sum = (0 + ... + I);

template<int... I>
inline constexpr int product = (I * ... * 1);

// sum<>       → 0
// product<>   → 1
// product<2, 3, 4> → 24
```

初值不仅处理空包，也参与后续类型与重载选择。数值零、整数零和字符串对象不能不加区分地互换。

## 05 / 打印：逗号负责串起每次输出

```cpp
#include <iostream>

template<class... Args>
void print(const Args&... args) {
    ((void)(std::cout << args << ' '), ...);
}

// print("luse", 1, 1.2);
// 输出按参数顺序进行，末尾也有空格
```

每个元素先形成一次输出表达式，再通过逗号折叠连接。转成 `void` 是为了明确使用内建逗号运算符。

内建逗号保证左操作数先于右操作数完成。因此，这里即使使用一元右折叠，输出仍按参数顺序进行。

## 06 / 类型判断：多个条件汇成一个结果

```cpp
#include <type_traits>

template<class First, class... Rest>
inline constexpr bool all_same =
    (std::is_same_v<First, Rest> && ...);

// all_same<int, int, int>    → true
// all_same<int, double, int> → false
// all_same<int>             → true
```

它先把 `First` 分别与 `Rest` 中的每个类型比较，再把布尔结果用逻辑与组合。

`all_same<int>` 的 `Rest` 为空，使用空 `&&` 折叠的结果 `true`。`all_same<>` 则缺少必需的 `First`，不是同一回事。

内建 `&&` 具有短路求值行为，但**短路不会自动使不合法的模板表达式变得合法**。语法和类型检查、模板实例化与运行时求值要分开理解。



## 07 / 字符串拼接：先建立真实的字符串对象

下面的实现先创建结果，再依次追加片段：

```cpp
#include <string>

template<class... Args>
std::string concatenate(const Args&... args) {
    std::string out;
    (out.append(args), ...);
    return out;
}

// concatenate("Hello", " ", "World")
// → "Hello World"
// concatenate() → 空字符串
```

这里要求每个实参都能被 `std::string::append` 接受。它不是支持任意类型的通用格式化函数。

不要把字符串字面量直接交给 `+` 做折叠，并认为尾部加上 `""` 就一定能修复：字面量通常转换成指针，两个这样的指针不能相加。让字符串对象参与操作，或像上面一样显式追加，更容易看清行为。

## 08 / 展开在编译期，操作未必在编译期

模板实例化会形成具体表达式，但求值是否发生在编译期，取决于使用语境和表达式是否满足常量表达式要求。

常量求和适合编译期；标准输出通常是运行时行为。折叠表达式首先是一种简洁的表达方式，不自动等价于“零开销”或“更快”。

读代码时依次问四件事：**包在哪里？括号怎样结合？空包怎么处理？运算符实际做什么？**

参考：[标准工作草案：折叠表达式](https://eel.is/c++draft/expr.prim.fold)、[参数包展开与空折叠](https://eel.is/c++draft/temp.variadic)、[加法操作数要求](https://eel.is/c++draft/expr.add)。文中示例为讲解片段，未进行编译执行。
