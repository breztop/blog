---
title: 'Bloom Filters: How They Save Memory and How to Size Them'
date: '2026-12-11T22:08:42+08:00'
draft: false
author: 微风中的快乐
description: Estimate memory needs, choose a false positive rate and decide when a Bloom filter earns its place in a system.
tags:
- Bloom Filters
- Hash Functions
- Probabilistic Data Structures
categories:
- Algorithms and Data Structures
cover:
  image: images/5ce66a7242c1ab71.webp
  relative: true
  hiddenInSingle: true
  alt: 'Bloom Filters: How They Save Memory and How to Size Them'
machineTranslated: true
---

Query data, check a non-existent key, and each query is checked from a database, takes time very much, uses memory to load and is too large. Bloom filter is a good helper to solve this problem. It is intended to filter 99 per cent of queries and reduce high cost consumption. The core principle of its work is to judge first, if it says:**It must not exist. **Just skip the library. It says... **It might exist.**, go to the database to confirm.[Original paper for Bloom](https://crystal.uta.edu/~mcguigan/cse6350/papers/Bloom.pdf), which saves 99% of data queries.

RocksDB uses precisely this algorithm. Enables Bloom filter to check if the key sought is in an SST data file. No, just skip the file.

![Query keys go through Bloom filter, continue to search accurately when they may exist, and skip when they do not exist.](images/5ce66a7242c1ab71.webp)

* Chart 1 confirms that there is no such thing as a skip, and the possibility of it continues to be investigated. *

## Algorithm principles -- insert time in 1, find 0 on query

Prepare a row of `0` under the data structure. When a key is inserted, give this key to hash function, calculate a few locations in array, and then change them to `1`. When you look at this key, you find the same way to find the positions. If you see an `0`, you can be sure that this key has not been inserted. Inserted keys leave `1` in these positions.

The following is an example of 8 locations. When inserting A, change the `1、3、6` bit to `1`.

- Check B to see `1、4、6` bit. The 4th place is still `0`, so B must not have been inserted.
- Check C to see `1、3、6` bit. A has changed all three to `1`, so the filter says C "may exist." C. Never intruded. This is the judgment. **Fake positive.**.

![Inserts the first, third, and sixth places after A. B finds the fourth place at 0 and is determined not to exist. C finds all places at 1 and returns the possibility of existence.](images/122f1f98886f869d.webp)

*Figure 2 makes it possible to share the same set of positions, and the false positive results are derived from these overlaps. *

Standard Bloom filter Change `0` to `1`. If you change A to `0` on deletion, the other key shares will also be cleared. Bloom filter can be used if you want to delete. It takes a number for each location, adds a number for insertion, and reduces one when the inserted key is removed.

## Use target false positive rate to reverse array size

If you expect to insert **100,000 different keys.**, Hope false positive rate about **1%**It's working. **117.1 KiB** bit array, per key check **7 Positions**. One percent of this is that for every 100 keys that do not exist, an average of about one "possibly exists."

| Target false positive rate | How many keys per key? | array Digits | Bit array Size |
| --- | ---: | ---: | ---: |
| 10% | 3 | 480,833 | 58.7 KiB |
| 1% | 7 | 959,296 | 117.1 KiB |
| 0.1% | 10 | 1,437,764 | 175.5 KiB |

When half of array is `1`, the probability of reading `1` is half. Consider the three checks as almost separate, and the probability of reading `1` to all three is approximately `1/2 × 1/2 × 1/2 = 12.5%`. The more `1` in array, the greater the chances of finding all `1`.

`m` for how many bits array, `n` for how many different keys you want to store, and `k` for how many keys you want. It is assumed that one person is selected independently and evenly for each writing. The probability that no one is selected for a write is `1 − 1/m`. The probability that this number will remain `0` after having written a total of `k × n` times is about `exp(−kn/m)`. With an `1` minus it, you get the probability of reading to `1`. By multiplying the `k` probability by the above, false positive rate`p` can be estimated.

```text
p ≈ (1 − exp(−kn/m))^k
```

How many keys should I check when array size and key count are set? The optimal value given by the formula is approximately `(m/n) × ln(2)`. At this point, about half of array is `1`. If you have set the target false positive rate, you can estimate the array digits, then take the number of queries, and then renumber the number of digits with the integer numbers.

```text
m₀ ≈ −n × ln(p) / ln(2)^2
k  ≈ (m₀/n) × ln(2)，取整且至少为 1
m  = 向上取整(−k × n / ln(1 − p^(1/k)))
```

## Test

The code is simple, because it's designed to process the data bits. Each byte has eight bits, so the most simple is: `pos / 8` finds which byte and `pos % 8` finds this byte position.

Example produces seven locations with two hashs. The first counts the starting point, the second counts the number of steps per jump. For example, starting with the 1st, every time you jump twice, you check the 1st and 3rd and 5th places. Go to the end of array, count from the beginning. It's called**Double hash**.

Stores 10,000 keys, checking 7 bits per key, estimated at 1% target false positive rate, requiring `95,930` bits. The code selects a slightly larger prime number `95,947`, so that any non-zero step less than array length runs through the entire group position before it is repeated.

Saves the code below as `bloom.cpp`. The program inserts 10,000 keys and examines each of them, and looks for 100,000 keys that have never been inserted, and see how many times it will receive a "possibly existing " .

```cpp
#include <array>
#include <cassert>
#include <cstddef>
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <string>
#include <string_view>
#include <utility>

class BloomFilter {
public:
    void add(std::string_view key) {
        auto [pos, step] = locate(key);
        for (std::size_t i = 0; i < k; ++i) {
            bits[pos / 8] |= 1u << (pos % 8);
            pos = (pos + step) % m;
        }
    }

    bool may_contain(std::string_view key) const {
        auto [pos, step] = locate(key);
        for (std::size_t i = 0; i < k; ++i) {
            if ((bits[pos / 8] & (1u << (pos % 8))) == 0) {
                return false;
            }
            pos = (pos + step) % m;
        }
        return true;
    }

private:
    static constexpr std::size_t m = 95947;
    static constexpr std::size_t k = 7;
    std::array<std::uint8_t, (m + 7) / 8> bits{};

    static std::uint64_t hash(std::string_view key, std::uint64_t seed) {
        std::uint64_t h = seed;
        for (unsigned char c : key) {
            h = (h ^ c) * 1099511628211ULL;
        }
        h = (h ^ (h >> 30)) * 0xbf58476d1ce4e5b9ULL;
        h = (h ^ (h >> 27)) * 0x94d049bb133111ebULL;
        return h ^ (h >> 31);
    }

    static std::pair<std::size_t, std::size_t> locate(std::string_view key) {
        return {hash(key, 14695981039346656037ULL) % m,
                1 + hash(key, 0x9e3779b97f4a7c15ULL) % (m - 1)};
    }
};

int main() {
    BloomFilter filter;
    constexpr int inserted = 10000;
    constexpr int queries = 100000;

    for (int i = 0; i < inserted; ++i) {
        filter.add("stored-" + std::to_string(i));
    }
    for (int i = 0; i < inserted; ++i) {
        assert(filter.may_contain("stored-" + std::to_string(i)));
    }

    int false_positives = 0;
    for (int i = 0; i < queries; ++i) {
        if (filter.may_contain("missing-" + std::to_string(i))) {
            ++false_positives;
        }
    }
    std::cout << false_positives << '/' << queries << " = "
              << std::fixed << std::setprecision(3)
              << 100.0 * false_positives / queries << "%\n";
}
```

```bash
g++ -O2 -Wall -Wextra bloom.cpp -o bloom
./bloom
```

Run results like `978/100000 = 0.978%`. 10,000 inserted keys were checked. Uninserted keys are 978 keys that are misreported as " possible existence " .

## How much time and resources can be saved?
### Case one
It is assumed that the application will launch 1,000 queries per second, of which 700 do not find data. A remote database is checked for 5 milliseconds, where 0.2 millisecond CPU time is actually used. Checks the local filter for CPU 10 microseconds and false positive rate for 1%.

The filter can block `700 × 99% = 693` out of 700 requests for which data are not available. The remaining seven, plus 300, were able to find the data, but the database was still available. **The database has been called from 1,000 to 307 per second, a 69.3 per cent reduction.**

- **How long does it take to wait for each query?** Only 30.7% of the requests are spent on a 0.01 millisecond filter, plus 5 milliseconds. The average time spent was `0.01 + 30.7% × 5 = 1.545` milliseconds, about less than the original **3.46 ms**.
- **CPU less doing much.** Processing all requests for this second was originally `1,000 × 0.2 = 200` millisecond CPU time for the database. Now the database uses 61.4 milliseconds, and the application is used as a filter for 10 millisecond. On both sides together, 71.4 milliseconds, less. **128.6 milliseconds CPU time**.
- **How much more memory?** To record 100,000 different keys, press the 1% set in the front, the application needs to be extra. **117.1 KiB** Give a bit to array.

### Case II
Assuming 1,000 per second, only 10 could not find data. Check the memory flower for 50 microseconds. Filter takes 10 microseconds, false positive rate.1%. This way, on average, only 10 times per second, with 99% of the requests checked for memory. The average time spent is `10 + 99% × 50 ≈ 59.5` microseconds. In this scenario, **Just check the memory for about 9.5 microseconds.**.


## Keep filters up with data changes

As soon as a new key is visible in the database, the filter must let it through. Otherwise the application may report that it does not exist. During a rebuild or replication lag, bypass the filter and query the database directly. Concurrent updates to the bit array must preserve every `1` set by another thread.

Whether the operation needs to use Bloom filter and, depending on the algorithmic nature, the following cost queries are required: a filter helps you undercheck the database. Another is the percentage of requests for which data are not available that are released. If the cost savings are much greater than the cost of searching and processing the data, then an additional component could be used to process the filter.
