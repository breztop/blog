---
title: C++ SFINAE：让不合适的模板退场，再用 Concepts 写清约束
date: '2026-11-18T23:18:11+08:00'
draft: false
author: 微风中的快乐
description: 同样是没有 size() 成员，为什么有时换个重载就能继续，有时却直接报错？从立即上下文、enable_if 和 void_t 出发，读懂 SFINAE，再对照 C++20 的约束。
tags:
- C++
- SFINAE
- 模板
- enable_if
- void_t
categories:
- 编程语言
series:
- C++ 模板
series_no: 10
---

写模板时，经常遇到这样的需求：有 `size()` 的对象，就调用它的成员；没有这个成员的对象，改走另一个重载。

看起来只是一道判断题，但检测放在哪里，会改变整个程序的命运。

**SFINAE 的重点，是让不适用的模板候选退出；它保护不了所有模板错误。**

下面先用 C++17 说明传统写法，再用 C++20 对照。各代码块按独立示例阅读。

## 01 / 先看见“候选退场”

SFINAE 来自 **Substitution Failure Is Not An Error**，通常译为“代换失败不是错误”。这里的代换，是把模板参数替换成实际的模板实参。

先看一个读取大小的例子：

```cpp
// C++17
#include <cstddef>
#include <iostream>
#include <vector>

template<class T>
auto try_size(const T& x) -> decltype(x.size()) {
    return x.size();
}

std::size_t try_size(...) {
    return 0;  // 本例的兜底约定
}

int main() {
    const std::vector<int> values{1, 2, 3};
    std::cout << try_size(values) << '\n'; // 按规则选择成员版本：3
    std::cout << try_size(42) << '\n';     // 按规则选择兜底版本：0
}
```

传入 `values` 时，可以推导出 `T`，返回类型中的 `decltype(x.size())` 也能成立。该函数模板的特化可以参与后续重载选择，在这组候选中胜过省略号重载。

传入整数时，`T` 被推导为 `int`。整数没有 `size()` 成员，代换无法形成这个返回类型，模板候选因此退出。剩下的省略号重载接住调用。

这个过程发生在编译期。程序运行时，没有先调用错误函数，再用异常处理补救。

本例把兜底结果约定为 `0`，只是为了看清选择过程；真实接口要另外考虑“本来就是空容器”和“不支持这个操作”是否需要不同的结果表示。



## 02 / 没有兜底，整个调用仍可能报错

“不是错误”不能理解成“不管怎样都能编译”。

如果去掉上例的省略号重载，再调用 `try_size(42)`，模板候选虽然因代换失败而退出，但最终已经没有合适的候选，调用仍会失败。

所以要分清两层结论：

- 形成某个模板候选时失败，是否可以让这个候选退出？
- 候选退出之后，整个调用是否还有合适的选择？

第一层得到肯定答案，并不保证第二层也能通过。

这些规则属于模板实参推导与代换的语境；不能把任意地方写出的 `std::enable_if_t<false, int>` 都当成一种会自动消失的声明。[标准草案：模板实参推导](https://eel.is/c++draft/temp.deduct.general)

## 03 / 关键边界：检测放进函数体，就变了

把检测从返回类型移进函数体：

```cpp
template<class T>
void inspect(const T& x) {
    x.size();  // 检测藏进函数体
}

void inspect(...) {}

// inspect(42); // 启用这行：函数体实例化时出现硬错误
```

对这个调用，函数模板的参数类型可以正常形成。重载选择时，`const int&` 的匹配胜过省略号，因此模板版本被选中。

随后实例化函数体，才发现整数没有 `size()`。这不是让候选安静退场的时机；编译器不会自动撤销刚才的选择，再回头尝试兜底重载。

SFINAE 的保护范围是规定代换位置的**立即上下文**。函数体中的错误，以及代换过程中触发的其他模板实例化错误，都不能一概归入这个范围。[标准草案：立即上下文与额外实例化](https://eel.is/c++draft/temp.deduct.general#8)

这也解释了一个实践建议：如果一个条件决定“这个重载是否应该存在于本次调用的候选中”，就应把它写到能参与筛选的位置。



## 04 / enable_if：一个有条件才提供类型的工具

`std::enable_if` 自身并不神秘：条件为真时，它提供成员类型 `type`；条件为假时，这个成员类型不存在。`std::enable_if_t` 是取得该类型的别名写法。[标准草案：enable_if](https://eel.is/c++draft/meta.trans.other)

把它放在代换位置，就能表达“只有满足条件，这个模板版本才参与本次选择”：

```cpp
// C++17
#include <type_traits>

template<class T,
         std::enable_if_t<std::is_integral_v<T>, int> = 0>
const char* category(T) {
    return "integral";
}

template<class T,
         std::enable_if_t<std::is_floating_point_v<T>, int> = 0>
const char* category(T) {
    return "floating";
}

// category(7)   ：选择 integral 版本
// category(2.5) ：选择 floating 版本
// category("x")：两个条件都不满足，没有匹配重载
```

这里使用有条件的非类型模板参数；不要只把两个模板的默认类型实参写成不同的 `enable_if` 条件，就认为一定得到了两个不同的函数模板。默认模板实参并不能单独区分函数模板签名。[标准草案：函数模板重载](https://eel.is/c++draft/temp.over.link)

筛选条件也不负责决定所有优先级。如果多个候选都满足条件，还要继续按重载规则判断；“通过筛选”不等于“必然获胜”。

## 05 / void_t：把表达式检测写成类型特征

除了筛选函数候选，传统代码还常用 SFINAE 配合类模板偏特化实现检测。

下面检测的是：**常量对象能不能调用 `size()`**。

```cpp
// C++17
#include <type_traits>
#include <utility>
#include <vector>

template<class T, class = void>
struct has_const_size : std::false_type {};

template<class T>
struct has_const_size<T,
    std::void_t<decltype(std::declval<const T&>().size())>>
    : std::true_type {};

struct MutableOnly {
    int size() { return 1; }
};

static_assert(has_const_size<std::vector<int>>::value);
static_assert(!has_const_size<int>::value);
static_assert(!has_const_size<MutableOnly>::value);
```

主模板先提供默认的 `false`。如果代换后能形成偏特化需要的类型，`std::void_t<...>` 得到 `void`，相应偏特化可以匹配，结果变成 `true`；否则继续使用主模板。

这里是**类模板偏特化的匹配**，不要称为“类模板函数重载”。

`std::declval<const T&>()` 只在这样的不求值语境中帮助描述表达式，不会真的构造一个对象。`const` 也不能随手删掉：只有非常量 `size()` 的类型，不满足本例检查的要求。[标准草案：类型特征声明](https://eel.is/c++draft/meta.type.synop)、[declval](https://eel.is/c++draft/declval)

检测的范围同样需要说清：表达式能够成立，不代表它的返回值满足业务要求，也不代表每一次运行都安全、正确。

## 06 / C++20：把“要求”直接写出来

上面的成员检测，可以用 requires 表达式表达：

```cpp
// C++20：与前面的例子分开使用
#include <cstddef>
#include <vector>

template<class T>
concept HasConstSize = requires(const T& x) {
    x.size();
};

template<HasConstSize T>
auto try_size(const T& x) {
    return x.size();
}

std::size_t try_size(...) {
    return 0;
}

static_assert(HasConstSize<std::vector<int>>);
static_assert(!HasConstSize<int>);
```

意图变得直接：这个函数的模板参数需要满足 `HasConstSize`。对相关模板实参，要求表达式中的这个成员访问不能成立时，相应约束不满足；该模板不会成为这次调用可用的选择。

因此，“检测特定成员只能依靠 SFINAE，Concepts 无法覆盖”是不准确的。成员函数调用、嵌套类型、表达式返回类型等，都有相应的要求写法。[标准草案：requires 表达式](https://eel.is/c++draft/expr.prim.req)

本例只要求 `x.size()` 合法，没有约束它返回什么类型。如果接口需要返回值可转换为 `std::size_t`，可以改用复合要求，并增加 `<concepts>`：

```cpp
#include <concepts>
#include <cstddef>

template<class T>
concept SizeLike = requires(const T& x) {
    { x.size() } -> std::convertible_to<std::size_t>;
};
```

## 07 / Concepts 很实用，但别把它讲成万能替身

约束不满足与传统代换失败，是不同的语言机制。它们经常都能达到筛选候选的效果，却不能据此认为改写以后，重载优先级与所有实例化细节都会自动保持一致。

比如，约束之间还存在规范化、包含关系等规则；复用命名概念，与到处重写一份看似相同的布尔表达式，也不能在所有重载场景中机械互换。[标准草案：约束](https://eel.is/c++draft/temp.constr)

也不要承诺“用了 Concepts，编译一定更快”。清楚的意图、更易组织的接口和诊断，是选择现代写法的实际理由；构建性能仍需要在具体实现和项目里测量。

requires 也不是任意错误的消音器。它的适用语境、要求本身以及检查时引发的额外实例化，仍有相应规则。



## 08 / 维护旧代码与编写新接口，分别怎么选

| 场景 | 建议 |
| --- | --- |
| 维护 C++17 或更早版本的库 | 理解现有代换位置、检测惯用法与兼容要求 |
| 已有大量 enable_if / void_t 接口 | 先确认原有行为，再决定是否迁移 |
| 新接口可以使用 C++20 | 优先考虑用 Concepts 和 requires 写明要求 |
| 需要类型特征给其他元程序消费 | 保留合适的类型特征接口，也可用概念结果实现它 |
| 遇到重载歧义或硬错误 | 分析具体候选、约束和实例化链，别只换语法 |

需要保留旧写法的理由，通常是语言版本、接口兼容与已有工程结构；不必把它说成“Concepts 天生表达不了成员检测或复杂重载”。

排查时，沿着这条链走：

**在哪里检测 → 失败是不是立即上下文中的代换失败 → 哪个候选退出 → 剩下谁可以被选择。**

看懂候选怎样进出，SFINAE 就不再是一句需要死记的缩写。

---

参考：本文依据用户原稿扩写，示例使用 C++17 / C++20 的相关规则；所引标准工作草案可能包含更新标准的其他内容。代码已做静态推演与文档核对，未在本次任务中编译执行。
