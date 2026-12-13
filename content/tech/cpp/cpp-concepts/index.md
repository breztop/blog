---
title: C++20 约束与概念：把模板的要求写在前面
date: '2026-11-21T21:34:00+08:00'
draft: false
author: 微风中的快乐
description: 模板能接收一个类型，不代表这个类型支持函数里要做的操作。从 a + b 开始，看看 concept 和 requires 怎样写清要求，再检查成员类型、返回结果和常用标准库概念。
tags:
- C++
- C++20
- Concepts
- requires
- 模板
categories:
- 编程语言
series:
- C++ 模板
series_no: 11
---

给两个整数求和，可以写一个模板：

```cpp
template<class T>
auto add(T a, T b) {
    return a + b;
}
```

传入 `2` 和 `3`，这段代码很好理解。换成两个 `std::string`，加号表示拼接，也说得通。

但如果传入两个没有定义加法的对象，函数体里的 `a + b` 就无法成立。

模板参数写着 `class T`，函数却对 `T` 有一个具体要求：**两个这样的对象必须能相加。** C++20 的 Concepts，让这类要求可以直接写在模板入口。

以下示例使用 C++20。代码按小节逐步补充，同名概念沿用前面的定义。

## 给要求起个名字

先把“能相加”写成一个名叫 `Addable` 的概念：

```cpp
#include <string>

template<class T>
concept Addable = requires(T a, T b) {
    a + b;
};

struct Tag {};

static_assert(Addable<int>);
static_assert(Addable<std::string>);
static_assert(!Addable<Tag>);
```

`concept` 后面是概念的名字。右边的 `requires` 表达式负责检查要求，这里检查 `a + b` 能否形成合法的表达式。

`int` 支持整数加法，`std::string` 支持字符串拼接，所以都满足要求。空类型 `Tag` 没有定义加法，不满足这条要求。

`static_assert` 是编译期断言，用来把这些判断直接写进代码。

`requires(T a, T b)` 里的 `a` 和 `b` 是供检查使用的名字。这里不会真的创建两个对象，也不会在运行时执行一次加法。这个写法本身不要求 `T` 可以默认构造。



`Addable` 这个名字也有边界：目前只要求表达式合法，还没有规定相加后的结果类型，更没有保证这个加法满足交换律。

## 把概念放到函数入口

有了上面的定义，函数可以改成这样：

```cpp
template<Addable T>
auto add(T a, T b) {
    return a + b;
}

auto total = add(2, 3);  // 5
auto text = add(std::string{"Hello, "},
                std::string{"Concepts"});

// add(Tag{}, Tag{});  // Tag 不满足约束
```

`template<Addable T>` 的意思是：`T` 要满足 `Addable`。

在选择这个函数模板时，编译器会先考虑约束是否满足。传入 `Tag`，这个模板不能成为可用的候选；如果也没有别的合适重载，整个调用仍然会报错。

这样，接口声明已经告诉使用者需要什么。错误提示也有机会从“不满足 Addable”开始说明原因，具体提示的排版取决于编译器。

约束覆盖的是你写出来的要求。函数体里如果还有其他没有检查的操作，照样可能产生错误。

## 两种 requires，做的事情不同

同样的要求，也可以用 `requires` 子句写在模板参数后面：

```cpp
template<class T>
    requires Addable<T>
auto add_with_clause(T a, T b) {
    return a + b;
}
```

这个函数和上面的 `add` 都要求 `T` 满足 `Addable`。这里使用不同函数名，便于把两种写法并排阅读。

容易混淆的是，前面的概念定义里也出现了 `requires`。

`requires(T a, T b) { a + b; }` 是 **requires 表达式**，它描述一组检查，结果是 `true` 或 `false`。`requires Addable<T>` 是 **requires 子句**，它把条件附加到这个模板声明上。

一个负责描述检查，一个负责把条件用到声明中。分清这一点，再读带约束的函数就容易多了。

## 能调用，还可以要求结果合适

只检查 `a + b` 是否合法，不能说明结果一定是什么类型。比如整数相加和字符串拼接，得到的结果就不同。

读取对象的大小时，也可以同时关心两件事：对象能否调用 `size()`，返回值能否转换成 `std::size_t`。

```cpp
#include <concepts>
#include <cstddef>
#include <vector>

template<class T>
concept Sized = requires(const T& x) {
    { x.size() }
        -> std::convertible_to<std::size_t>;
};

static_assert(Sized<std::vector<int>>);
static_assert(!Sized<int>);
```

`{ x.size() } -> ...` 是复合要求：先检查表达式能否成立，再检查它的结果是否满足箭头后面的概念。

这里的 `x` 是 `const T&`，因此要求对象在只读状态下也能调用 `size()`。这个细节直接关系到函数能接收什么对象。

`std::convertible_to` 表达转换要求，并不要求返回类型恰好就是 `std::size_t`。如果接口需要类型完全一致，可以使用 `std::same_as<std::size_t>`；这种要求会更严格，返回引用等情况也会影响判断。

## 检查成员类型，要写 typename

有时候，接口需要类型提供一个内部类型名，例如容器常见的 `value_type`。

```cpp
#include <vector>

template<class T>
concept HasValueType = requires {
    typename T::value_type;
};

static_assert(HasValueType<std::vector<int>>);
static_assert(!HasValueType<int>);
```

`typename T::value_type;` 是类型要求，检查这个名字能否表示一个类型。`typename` 在这里告诉编译器，我们要找的是类型名。

如果还要求这个成员类型是整数，可以继续增加一条条件：

```cpp
#include <concepts>

template<class T>
concept IntegralContainer = requires {
    typename T::value_type;
    requires std::integral<typename T::value_type>;
};

static_assert(IntegralContainer<std::vector<int>>);
static_assert(!IntegralContainer<std::vector<double>>);
```

内部的 `requires 条件;` 叫嵌套要求，它要求这个条件为真。

这里不能直接写成 `std::integral<typename T::value_type>;` 来代替它。后者只是检查这段表达式是否合法；概念的值即使为 `false`，表达式本身仍可能合法。

## 先看看标准库已经提供了什么

常见要求可以直接使用 `<concepts>` 中的标准概念：

| 概念 | 主要用途 |
| --- | --- |
| `std::integral<T>` | 检查整数类型，包含 `bool` 和字符类型 |
| `std::floating_point<T>` | 检查浮点类型 |
| `std::same_as<T, U>` | 要求两个类型相同 |
| `std::convertible_to<From, To>` | 表达类型之间的转换要求 |
| `std::derived_from<D, B>` | 表达公开、无歧义的继承关系，也接受同一个类类型 |

例如，一个计算接口只接收整数或浮点类型，可以把两条要求组合起来：

```cpp
#include <concepts>

template<class T>
concept Arithmetic =
    std::integral<T> || std::floating_point<T>;

template<Arithmetic T>
T square(T value) {
    return value * value;
}
```

这里的 `||` 表示满足其中一条即可。需要同时满足多条条件时，可以使用 `&&`。

这个例子沿用了标准库的整数分类，所以也接受 `bool`。如果业务只想处理某一类数值，应继续按接口的实际用途收紧要求。

给概念命名时，也尽量说明它对应的操作或用途：`HasValueType` 关心成员类型，`Sized` 关心读取大小。名字和检查内容对得上，调用者才能从函数声明看懂接口。

概念能检查类型和表达式，也可以表达接口应遵守的语义约定；计算结果是否符合业务含义，仍要靠实现和验证保证。

参考：[概念定义](https://eel.is/c++draft/temp.concept)、[requires 表达式](https://eel.is/c++draft/expr.prim.req)、[带约束的声明](https://eel.is/c++draft/temp.constr.decl)、[标准库概念](https://eel.is/c++draft/concepts.lang)。
