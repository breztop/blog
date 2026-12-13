---
title: 用全特化为指定类型单独定义模板
date: '2026-10-27T22:46:16+08:00'
draft: false
author: 微风中的快乐
description: 全特化不是运行时分支，也不是类继承。用类模板和变量模板理解 template<>、独立成员、声明顺序与头文件中的 inline。
tags:
- C++
- 模板
- 全特化
- 泛型编程
categories:
- 编程语言
series:
- C++ 模板
series_no: 5
---

同一份模板能处理很多类型。但有时，**某一组确定的模板实参需要另一份定义**。

例如，默认显示 `other`，遇到 `int` 就显示专属标签。这就是理解模板全特化的入口。

> 本系列分 4 篇：全特化入门 → 函数特化与重载 → 偏特化匹配 → 歧义、约束与嵌套。前两篇对应视频上期，后两篇对应下期。

## 01 / 主模板描述通用情况

```cpp
template<class T>
struct Label {
    static constexpr const char* name = "other";
};
```

`T` 是尚未确定的类型参数。使用 `Label<double>`，就把 `double` 代入这份通用定义。

这里的 `name` 是类中的静态常量成员。示例按 C++17 及之后的规则讲解，它也具有隐式 `inline` 属性。

## 02 / 全特化确定全部实参

```cpp
template<>
struct Label<int> {
    static constexpr const char* name = "int";
};

// Label<int>::name    是 "int"
// Label<double>::name 是 "other"
```

看两个位置：前面的 `template<>` 是空的模板参数列表，后面的 `Label<int>` 指出具体实参。

**这一层不再保留待填写的模板参数，所以叫全特化。** 如果主模板有两个类型参数，全特化也要确定两个，例如 `Pair<int, double>`。

它由类型实参选择，不是在运行时检查对象类型，也不意味着性能一定变快。



## 03 / 类全特化是一份独立定义

```cpp
template<class T>
struct Box {
    void common() {}
};

template<>
struct Box<int> {
    int value = 0;
    void extra() {}
};
```

`Box<int>` 没有自动得到 `common()`。这两份定义之间，没有由特化语法自动建立的继承关系。

特化可以拥有不同的成员、布局和接口。如果外部泛型代码依赖统一接口，就需要你主动保持一致。

> 判断题：`Box<int>{}.common()` 能不能使用？在上面这组定义里不能，因为整数特化没有这个成员。

## 04 / 变量模板也能全特化

变量模板可以把类型映射为值；全特化则为指定类型换一份定义。

```cpp
template<class T>
inline constexpr const char* type_name = "?";

template<>
inline constexpr const char* type_name<int> = "int";

template<>
inline constexpr const char* type_name<void> = "void";
```

`type_name<char>` 使用主模板，`type_name<int>` 使用整数全特化。

变量模板从 C++14 开始提供；这里使用的内联变量写法需要 C++17。

## 05 / 特化要写自己的说明符

函数模板、变量模板的显式特化是否具有 `inline`、`constexpr` 等相关属性，由**特化自己的声明**决定。

不要因为主模板写了 `inline constexpr`，就认为全特化自动拥有相同属性。上面的变量例子在每一份定义上都明确写出这些说明符，便于放在头文件中使用。

类本身也不能直接套用“类是否为 constexpr”这样的说法；要分清讨论的是函数、变量，还是类的成员。



## 06 / 声明顺序不是小事

先声明主模板，再声明相应特化。特化声明还必须赶在会导致相关隐式实例化的首次使用之前；跨翻译单元时，各处相应使用都要能看到需要的声明。

```cpp
template<class T> struct Record;
template<> struct Record<int>;

Record<int>* p = nullptr; // 可以：指向不完整类型
// Record<int> value;     // 此处不能创建对象

template<>
struct Record<int> {
    int value = 0;
};
```

这里只声明、尚未定义的 `Record<int>` 是不完整类型。声明指针不要求它完整，直接创建对象则需要完整定义。

## 07 / 这一篇的判断方法

看到一份定义时，先问：**这一层的模板实参是不是已经全部确定？**

如果答案是“是”，再看它是否通过 `template<>` 对应已有模板，通常就能识别显式全特化。

下一篇进入最容易混淆的部分：函数模板的全特化、普通函数重载和 `requires` 约束，分别在做什么。

参考：[C++ 标准工作草案：显式特化](https://eel.is/c++draft/temp.expl.spec)、[类静态数据成员](https://eel.is/c++draft/class.static.data)。文中例子用于讲解，未进行编译执行；配图为本系列原创代码图解。
