---
title: C++ 类模板：从类型推导到模板参数
date: '2026-10-11T23:08:47+08:00'
draft: false
author: 微风中的快乐
description: 接着函数模板往下学：用 Box 理解类模板，读懂 CTAD、推导指引、默认实参、非类型形参、模板模板形参和成员函数模板。
tags:
- C++
- 类模板
- CTAD
- 泛型编程
categories:
- 编程语言
series:
- C++ 模板
series_no: 2
---

函数模板让同一段逻辑适用于不同类型。类模板则把这种思路延伸到**数据结构和对象的接口**。

一个 `Box<int>` 保存整数，一个 `Box<double>` 保存浮点数。它们来自同一份模板，却是不同的具体类型。

> 本篇路线：定义类模板 → 实参推导 → 推导指引 → 默认实参 → 数值形参 → 模板作为参数 → 成员模板。

下面的示例以 C++17 为主；聚合类的自动实参推导会单独标明 C++20。

---

## 01 / 类模板：先描述结构，再确定类型

```cpp
#include <iostream>
#include <utility>

template<typename T>
class Box {
public:
    explicit Box(T value)
        : value_(std::move(value)) {}

    const T& get() const {
        return value_;
    }

private:
    T value_;
};

int main() {
    Box<int> number{42};
    Box<double> decimal{3.14};
    std::cout << number.get() << '\n';
    std::cout << decimal.get() << '\n';
}
```

`T` 是类型形参，构造函数和数据成员共同使用这个类型。提供模板实参后，`Box<int>` 与 `Box<double>` 就分别形成具体的类特化。

这里的 `template<typename T>` 也可以写成 `template<class T>`。**这两种类型形参写法没有“任意类型”和“只能是类类型”的区别。**

不过，模板并不保证所有类型都能实例化。这个例子需要按值接收和保存 `T`；如果尝试 `Box<void>`，数据成员 `void value_` 就不合法。

## 02 / CTAD：让编译器根据初始化推导

C++17 引入类模板实参推导，简称 **CTAD**。对上一节的 `Box`，可以这样创建对象：

```cpp
Box number{42};     // Box<int>
Box decimal{3.14};  // Box<double>
```

编译器会从构造函数形成推导候选，再根据初始化实参确定模板实参。这里的构造函数形参是 `T`，因此整数和浮点实参分别推导出 `int` 与 `double`。



*一个通用容器，依据输入值形成具体类型。配图用于概念示意。*

### 不要混淆 C++17 与 C++20 的聚合推导

如果只有数据成员，没有显式构造函数：

```cpp
template<typename T>
struct AggregateBox {
    T value;
};

AggregateBox box{42}; // C++20：聚合 CTAD
```

这种聚合类的自动推导属于 C++20。若要在 C++17 中使用相同初始化写法，可以提供推导指引：

```cpp
template<typename T>
AggregateBox(T) -> AggregateBox<T>;
```

> CTAD 不是“看到类名，就能在所有位置省略模板实参”。它依赖允许推导的上下文和可用的推导候选。

## 03 / 推导指引：明确希望得到哪种类型

推导指引告诉编译器：**遇到某种初始化实参时，应选择哪个类模板特化。**

```cpp
#include <cstddef>
#include <string>
#include <utility>

template<typename T>
struct Test {
    explicit Test(T input)
        : value(std::move(input)) {}

    T value;
};

Test(int) -> Test<std::size_t>;
Test(const char*) -> Test<std::string>;

int main() {
    Test count{1};      // Test<std::size_t>
    Test text{"hello"}; // Test<std::string>
}
```

注意，非模板推导指引 `Test(int) -> ...` 前面**不写 `template<>`**。它不是模板显式特化，也没有函数体。

推导出的类型还必须能够接受原来的实参。上面的 `text` 最终调用 `Test<std::string>` 的构造函数，由字符串字面量构造一个 `std::string`。

`int` 到 `std::size_t` 的指引只是演示类型选择；如果实参可能为负数，需要先确认无符号转换是否符合实际语义。

### 同时推导类型和数量

```cpp
#include <cstddef>

template<typename T, std::size_t N>
struct Values {
    T data[N];
};

template<typename T, typename... Rest>
Values(T, Rest...)
    -> Values<T, 1 + sizeof...(Rest)>;

Values values{1, 2, 3, 4, 5}; // Values<int, 5>
```

`sizeof...(Rest)` 给出剩余实参的数量。这个指引采用第一个实参的类型，示例使用同类型整数；如果混合类型，还要考虑其余元素能否合法初始化 `T`，以及是否发生窄化转换。

另一种常见误区，是把一个指针直接推导为带未知长度数组成员的类特化。**推导指引只决定类型，不会自动分配数组、决定长度或补出构造函数。**

## 04 / 默认模板实参：为常见情况准备默认值

```cpp
template<typename T = int>
struct DefaultBox {
    T value{};
};

DefaultBox<> a{}; // 明确使用默认类型 int
// C++17：CTAD 使用默认类型。
DefaultBox b;
```

默认模板实参与 CTAD 是两个概念：前者提供默认类型，后者负责从允许的初始化上下文选择具体特化。

在非静态数据成员声明中，通常仍然需要写出具体类型：

```cpp
struct Holder {
    DefaultBox<> member{};

    // 静态成员的定义可以使用 CTAD。
    inline static DefaultBox shared{};

    // DefaultBox member2; // 错误
};
```

因此，不能笼统地说“类里面任何成员都不能用 CTAD”。非静态成员与带定义的静态变量要分开考虑。

标准库也广泛使用默认模板实参。比如 `std::vector<int>` 通常使用默认的 `std::allocator<int>`；`std::basic_string` 的字符特征和分配器也有默认值。

`std::string` 是 `std::basic_string<char>` 的类型别名，不是另一个需要写成 `std::string<T>` 的类模板。

## 05 / 非类型模板形参：把大小变成类型的一部分

```cpp
#include <array>
#include <cstddef>
#include <iostream>

template<typename T, std::size_t N = 10>
class FixedArray {
public:
    constexpr std::size_t size() const {
        return N;
    }

    T& operator[](std::size_t index) {
        return data_.at(index);
    }

    const T& operator[](
        std::size_t index) const {
        return data_.at(index);
    }

private:
    std::array<T, N> data_{};
};

int main() {
    FixedArray<int, 5> values;
    for (std::size_t i = 0;
         i < values.size(); ++i) {
        values[i] = static_cast<int>(i * i);
    }
    for (std::size_t i = 0;
         i < values.size(); ++i) {
        std::cout << values[i] << ' ';
    }
}
```

`T` 表示元素类型，`N` 表示固定数量。`FixedArray<int, 5>` 与 `FixedArray<int, 10>` 是不同类型；省略 `N` 时采用默认值 `10`。

例子用 `std::array::at` 访问元素，越界时抛出异常。模板中的固定大小不等于自动取消下标检查。

标准库的 `std::array<T, N>`、`std::bitset<N>` 也是这类设计。类型和数值共同确定容器的结构，但容器里的数据仍然可以在运行时改变。

### 数值形参可以组成参数包

```cpp
#include <cstddef>
#include <iostream>

template<typename T, T... Values>
struct ValueList {
    static constexpr std::size_t size() {
        return sizeof...(Values);
    }

    static void print() {
        ((std::cout << Values << ' '), ...);
        std::cout << '\n';
    }
};

// 在函数体内使用：
ValueList<int, 1, 2, 3>::print();
ValueList<char, 'a', 'b', 'c'>::print();
```

非类型模板形参包的语法从 C++11 就已存在；这里的折叠表达式需要 C++17。两者不能一并归为 C++20 新特性。

C++20 扩展了非类型模板形参支持的类型，包括浮点类型和符合结构类型要求的类类型。但字符串字面量不能直接作为任意指针模板实参；用字符串参与这类模板设计，往往需要符合规则的包装类型。

## 06 / 模板模板形参：把模板本身传进来

普通类型形参接收一个类型；**模板模板形参接收一个符合形参要求的模板**。

```cpp
template<typename T>
struct MyContainer {
    T value{};
};

template<template<typename> class C>
struct Wrapper {
    C<int> container;
};

Wrapper<MyContainer> wrapper;
```

这里传入的是 `MyContainer` 这份模板，`Wrapper` 再用 `C<int>` 形成具体的成员类型。



*传入容器模板，再在适配器内部选择元素类型。*

### 用同一个接口适配 vector 与 list

```cpp
#include <iostream>
#include <list>
#include <memory>
#include <vector>

template<typename T,
         template<typename, typename>
         class C = std::vector>
struct ContainerAdapter {
    C<T, std::allocator<T>> container;

    void add(const T& value) {
        container.push_back(value);
    }

    void print() const {
        for (const auto& value : container) {
            std::cout << value << ' ';
        }
        std::cout << '\n';
    }
};

// 在函数体内使用：
ContainerAdapter<int> sequence;
ContainerAdapter<int, std::list> links;
```

这个接口依赖 `push_back` 和范围遍历，因此适用于具有这些操作的容器，不能理解成“所有容器都能直接替换”。模板形参列表也需要匹配。

### 工厂也可以接收产品模板

```cpp
#include <memory>

template<typename T>
struct Product {
    T value{};
};

template<template<typename> class P>
struct Factory {
    template<typename T>
    static std::unique_ptr<P<T>> create() {
        return std::make_unique<P<T>>();
    }
};

// 在函数体内使用：
auto product = Factory<Product>::create<int>();
```

`Factory` 选择产品模板，成员函数 `create<T>` 再选择产品的类型实参。

### 与数值形参结合：可配置缓存

```cpp
#include <cstddef>
#include <stdexcept>
#include <string>
#include <string_view>
#include <unordered_map>

template<std::size_t MaxBytes>
struct TextCache {
    std::unordered_map<int, std::string> items;

    void insert(
        int key, std::string_view text) {
        if (text.size() > MaxBytes) {
            throw std::length_error(
                "text too long");
        }
        items[key] = std::string{text};
    }
};

template<std::size_t N,
         template<std::size_t> class C>
struct CacheSystem {
    C<N> cache;
};

// 在函数体内使用：
CacheSystem<10, TextCache> system;
system.cache.insert(1, "HelloWorld");
```

这个例子将最大文本字节数和缓存模板分开配置。使用 `std::string` 保存内容，避免把不能直接赋值的原生字符数组当作映射值。

若使用原生字符缓冲区，`"HelloWorld"` 还需要一个结尾空字符，不能放进 `char[10]`。

## 07 / 成员模板与可变参数类模板

### 类是不是模板，与成员函数是不是模板，是两回事

```cpp
#include <iostream>
#include <string>

struct Printer {
    template<typename T>
    void print(const T& value) const {
        std::cout << "Value: "
                  << value << '\n';
    }

    void print(const std::string& text) const {
        std::cout << "String: "
                  << text << '\n';
    }
};

// 在函数体内使用：
Printer printer;
printer.print(42); // 模板
// 普通重载：
printer.print(std::string{"world"});
printer.print("world"); // 模板
```

`Printer` 是普通类，也可以拥有成员函数模板。最后一个调用的字符串字面量与模板直接匹配；普通重载需要先转换成 `std::string`，不会因为名称相同就自动优先。

在类模板里定义成员函数模板时，也要区分类的模板形参与成员函数自己的模板形参。

### 把多个不同类型的值装进 tuple

```cpp
#include <iostream>
#include <tuple>
#include <type_traits>
#include <utility>

template<typename... Ts>
class TupleBox {
public:
    template<typename... Us>
    explicit TupleBox(Us&&... inputs)
        : values_(
            std::forward<Us>(inputs)...) {}

    void print() const {
        std::apply([](const auto&... items) {
            ((std::cout << items << ' '), ...);
            std::cout << '\n';
        }, values_);
    }

private:
    std::tuple<Ts...> values_;
};

template<typename... Us>
TupleBox(Us&&...)
    -> TupleBox<std::decay_t<Us>...>;

int main() {
    int first = 1;
    TupleBox box{first, "2", '3', 4.0};
    box.print();
}
```

类形参 `Ts...` 决定存储类型，构造函数形参 `Us...` 负责接收并转发输入。推导指引使用 `std::decay_t` 去掉引用等，并让数组类型退化为指针。

这里的构造函数 `Us&&...` 可以进行转发引用推导。不要把已经固定的类模板形参写成 `Ts&&...` 后，就认为它能无条件接受所有左值。

示例中的字符串字面量经 `decay` 后存储为 `const char*`。这不是因为“数组不能赋值”才触发推导，且保存指针并不等于复制它指向的全部内容。

如果只是组合多个模板，也可以使用模板模板形参包：

```cpp
#include <tuple>

template<template<typename> class... Containers>
struct MultiContainer {
    std::tuple<Containers<int>...> containers;
};
```

如果随后用 `decltype` 对 `const auto&` 元素进行类型判断，得到的类型包含引用与 `const`；比较具体类类型前，需要按目的去掉这些修饰。

## 最后，记住四个区别

1. **模板与类型不同。** `Box` 是模板，`Box<int>` 是具体类型。
2. **默认实参与 CTAD 不同。** 一个提供默认选择，一个根据上下文推导。
3. **推导指引与构造函数不同。** 指引决定类型，构造函数仍负责合法初始化。
4. **类形参与成员形参不同。** 保存哪些类型，与本次调用接收哪些类型，可以分别设计。

读类模板时，沿着“**模板接收什么 → 形成什么类型 → 对象如何初始化 → 成员如何工作**”这条线，通常就能把复杂语法拆开。

---

### 进一步阅读

- [C++ 标准草案：类模板实参推导](https://eel.is/c++draft/over.match.class.deduct)
- [C++ 标准草案：推导指引](https://eel.is/c++draft/temp.deduct.guide)
- [C++ 标准草案：推导的类模板特化类型](https://eel.is/c++draft/dcl.type.class.deduct)
- [C++ 标准草案：模板形参](https://eel.is/c++draft/temp.param)
- [Clang：各 C++ 版本的语言特性支持](https://clang.llvm.org/cxx_status.html)

*本文配图由 AI 生成，用于辅助理解；语言规则以标准说明为准。*
