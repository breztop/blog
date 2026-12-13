---
title: C++ 待决名：读懂 typename、template 和 this->
date: '2026-10-17T21:02:59+08:00'
draft: false
author: 微风中的快乐
description: 先分清语法消歧，再追踪名字查找。用嵌套类型、成员模板、依赖基类和 ADL，理解模板报错的来由。
tags:
- C++
- 待决名
- typename
- 模板
- 两阶段查找
categories:
- 编程语言
series:
- C++ 模板
series_no: 4
---

模板代码里，为什么有时必须补上 `typename`，有时又需要 `.template`？为什么把 `f()` 改成 `this->f()`，找到的函数就不同了？

**先分成两个问题：这句话怎样解析？这个名字去哪里查找？** 两者有关，却不能用同一句口诀代替。

本篇主要使用 C++17 案例；涉及 C++20 放宽规则时单独说明。

## 01 / 待决名：含义依赖模板参数

```cpp
template<class T>
void work() {
    typename T::value_type value{};
}
```

`T::value_type` 的含义与 `T` 有关。不同类可以提供不同的成员类型，也可能根本没有这个类型。

不是所有写在模板里的名字都依赖模板参数。例如，固定的 `std::size_t` 不会仅仅因为出现在模板中，就变成待决名。

## 02 / typename：按照类型解析

在上面的函数体局部变量声明中，`typename` 告诉编译器：将后面的依赖限定名字解释为类型。

```cpp
struct A {
    using value_type = int;
};

struct B {
    static int value_type;
};

// work<A>()：成员名字表示类型
// work<B>()：仍有问题，typename 不会把数据变成类型
```

关键字帮助解析，但不会创建成员，也不会保证具体模板实参满足要求。

不要把规则扩大成“模板中每个双冒号前都必须写 `typename`”。已经确立为类型的名字、特定语法位置等有不同规则；C++20 也放宽了部分类型专用上下文。**需要结合位置与语言版本判断。**

## 03 / 一个常见例子：只读容器的迭代器

```cpp
template<class C>
void first(const C& c) {
    typename C::const_iterator it = c.begin();
    (void)it;
}
```

函数接收 `const C&`，因此用 `const_iterator` 对应 `begin()` 的返回类型。这里要求 `C` 提供这两个接口，并且类型相容。

只补上 `typename`，不能修复 `iterator` 与 `const_iterator` 不匹配。若不需要显式写类型，局部变量通常可以用 `auto` 简化。



## 04 / template：后面是模板实参列表

```cpp
template<class Obj>
void invoke(Obj& obj) {
    obj.template foo<int>();
}
```

`obj` 的类型依赖 `Obj`。当成员尚未被确立为模板时，`template` 用于表明后面的 `<int>` 是模板实参列表，而不是把 `<` 按其他表达式语法解释。

它可以出现在适用的 `.`、`->` 或 `::` 之后。不是所有依赖成员模板调用都一律需要额外标记：已经通过查找确立为模板的名字也要按相应规则分析。

这里使用成员未知的泛型对象来展示典型歧义。具体类型仍然必须有可调用的成员模板 `foo`。

两个关键字也可能同时出现：

```cpp
template<class T>
void make() {
    typename T::template rebind<int>::type x{};
}
```

`template` 解释 `rebind<int>`，`typename` 解释最终的限定类型名字。它们各有职责。

## 05 / 非依赖调用：先看定义时的声明

```cpp
void g(double);

template<class T>
void call() {
    g(1);
}

void g(int);

// 对这个非依赖调用，候选来自模板定义语境
// call<int>() 中的调用使用 g(double)
```

这里调用的实参是固定整数常量，调用不依赖 `T`。后面新增的 `g(int)` 不会让它在实例化时重新选择一次。

这是名字查找和候选集合的问题，不能只比较调用位置附近哪个参数类型更合适。

## 06 / 依赖调用：不是实例化时重新搜遍所有函数

```cpp
template<class T>
void run(T value) {
    show(value);
}

namespace demo {
    struct Item {};
    void show(Item) {}
}

// run(demo::Item{});
```

对这样的依赖调用，可以把候选来源理解为两条通道：模板定义语境中的普通非限定查找，以及按规则进行的参数相关查找 ADL。

`demo::Item` 的关联命名空间包括 `demo`，因此这里可以通过 ADL 找到对应的 `show`。这不等于“实例化位置所有可见函数都自动加入候选”。

```cpp
void g(double);

template<class T>
void run_number(T value) {
    g(value);
}

void g(int);

// run_number(1) 中仍使用 g(double)
```

内建 `int` 不提供自定义类那样的关联命名空间。定义之后增加的普通重载，不会因这次实例化而自动补进候选集合。

## 07 / 依赖基类：f() 与 this->f() 的路径不同

```cpp
template<class T>
struct X {
    void f() const {}
};

void f() {}

template<class T>
struct Y : X<T> {
    void a() const { f(); }
    void b() const { this->f(); }
};

// Y<int>{}.a() → 全局 f
// Y<int>{}.b() → X<int>::f
```

模板定义时，普通非限定查找不直接搜索依赖基类 `X<T>`。裸写的 `f()` 在这组声明里找到全局函数。

`this->f()` 明确进行当前对象的成员访问。在这个例子中，实例化后可以解析到依赖基类里的成员。

如果没有全局 `f`，直接写出的无参调用也可能在模板定义时就报错。不要把“基类里有同名函数”当成普通查找一定能找到它的保证。



## 08 / 其他写法，不要机械互换

```cpp
template<class T>
struct Y : X<T> {
    using X<T>::f;

    void a() { f(); }
    void b() { X<T>::f(); }
};
```

`using` 可以把基类成员引入查找，显式的 `X<T>::f()` 则直接限定目标。二者与 `this->f()` 不能在所有程序中机械替换：例如，显式限定的虚函数调用会抑制虚派发，成员引入声明也会影响可见的重载集合。

排查模板报错时，按这个顺序走：**先看依赖关系，再看语法解释，然后列出查找路径，最后核对成员与类型是否满足要求。**

参考：[标准工作草案：名字解析](https://eel.is/c++draft/temp.res.general)、[模板名字](https://eel.is/c++draft/temp.names)、[依赖类型与基类](https://eel.is/c++draft/temp.dep.type)、[依赖调用候选](https://eel.is/c++draft/temp.dep.candidate)、[虚函数调用](https://eel.is/c++draft/class.virtual)。文中示例为讲解片段，未进行编译执行。
