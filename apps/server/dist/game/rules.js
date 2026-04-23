const cloneCountMap = (src) => new Map(src);
const isConsecutive = (orders) => {
    if (orders.length <= 1)
        return true;
    for (let i = 1; i < orders.length; i += 1) {
        if (orders[i] !== orders[i - 1] + 1)
            return false;
    }
    return true;
};
const buildCountMap = (cards) => {
    const count = new Map();
    for (const card of cards) {
        count.set(card.order, (count.get(card.order) ?? 0) + 1);
    }
    return count;
};
const pickAirplaneCandidates = (countMap, cardCount) => {
    const tripletOrders = [...countMap.entries()]
        .filter(([order, cnt]) => cnt >= 3 && order <= 14)
        .map(([order]) => order)
        .sort((a, b) => a - b);
    const candidates = [];
    for (let start = 0; start < tripletOrders.length; start += 1) {
        for (let end = start + 1; end < tripletOrders.length; end += 1) {
            const seq = tripletOrders.slice(start, end + 1);
            if (!isConsecutive(seq))
                continue;
            const tripletCount = seq.length;
            const copy = cloneCountMap(countMap);
            let valid = true;
            for (const order of seq) {
                const left = (copy.get(order) ?? 0) - 3;
                if (left < 0) {
                    valid = false;
                    break;
                }
                if (left === 0)
                    copy.delete(order);
                else
                    copy.set(order, left);
            }
            if (!valid)
                continue;
            const restCount = [...copy.values()].reduce((sum, c) => sum + c, 0);
            const primaryOrder = seq[seq.length - 1];
            if (restCount === 0 && cardCount === tripletCount * 3) {
                candidates.push({
                    kind: "airplane",
                    primaryOrder,
                    cardCount,
                    sequenceLength: tripletCount
                });
                continue;
            }
            if (restCount === tripletCount && cardCount === tripletCount * 4) {
                candidates.push({
                    kind: "airplane_single",
                    primaryOrder,
                    cardCount,
                    sequenceLength: tripletCount
                });
                continue;
            }
            const restAllPair = [...copy.values()].every((cnt) => cnt === 2);
            if (restAllPair && restCount === tripletCount * 2 && cardCount === tripletCount * 5) {
                candidates.push({
                    kind: "airplane_pair",
                    primaryOrder,
                    cardCount,
                    sequenceLength: tripletCount
                });
            }
        }
    }
    return candidates;
};
const uniqueByKey = (patterns) => {
    const map = new Map();
    for (const pattern of patterns) {
        const key = `${pattern.kind}-${pattern.primaryOrder}-${pattern.cardCount}-${pattern.sequenceLength ?? 0}`;
        map.set(key, pattern);
    }
    return [...map.values()];
};
export const analyzePlayPatterns = (cards) => {
    if (!cards.length)
        return [];
    const countMap = buildCountMap(cards);
    const entries = [...countMap.entries()].sort((a, b) => a[0] - b[0]);
    const orders = entries.map(([order]) => order);
    const counts = entries.map(([, cnt]) => cnt);
    const n = cards.length;
    const patterns = [];
    if (n === 1) {
        patterns.push({ kind: "single", primaryOrder: cards[0].order, cardCount: 1 });
    }
    if (n === 2) {
        const hasSJ = cards.some((c) => c.order === 16);
        const hasBJ = cards.some((c) => c.order === 17);
        if (hasSJ && hasBJ) {
            patterns.push({ kind: "rocket", primaryOrder: 17, cardCount: 2 });
        }
        if (entries.length === 1 && entries[0][1] === 2) {
            patterns.push({ kind: "pair", primaryOrder: entries[0][0], cardCount: 2 });
        }
    }
    if (n === 3 && entries.length === 1 && entries[0][1] === 3) {
        patterns.push({ kind: "triplet", primaryOrder: entries[0][0], cardCount: 3 });
    }
    if (n === 4) {
        if (entries.length === 1 && entries[0][1] === 4) {
            patterns.push({ kind: "bomb", primaryOrder: entries[0][0], cardCount: 4 });
        }
        const trip = entries.find(([, cnt]) => cnt === 3);
        if (trip) {
            patterns.push({ kind: "triplet_single", primaryOrder: trip[0], cardCount: 4 });
        }
    }
    if (n === 5) {
        const trip = entries.find(([, cnt]) => cnt === 3);
        const pair = entries.find(([, cnt]) => cnt === 2);
        if (trip && pair) {
            patterns.push({ kind: "triplet_pair", primaryOrder: trip[0], cardCount: 5 });
        }
    }
    // Straight: at least 5 singles, cannot include 2 or jokers.
    if (n >= 5 && entries.length === n && counts.every((cnt) => cnt === 1) && orders[orders.length - 1] <= 14 && isConsecutive(orders)) {
        patterns.push({
            kind: "straight",
            primaryOrder: orders[orders.length - 1],
            cardCount: n,
            sequenceLength: n
        });
    }
    // Pair straight: at least 3 consecutive pairs, cannot include 2 or jokers.
    if (n >= 6 &&
        n % 2 === 0 &&
        counts.every((cnt) => cnt === 2) &&
        orders[orders.length - 1] <= 14 &&
        isConsecutive(orders)) {
        patterns.push({
            kind: "pair_straight",
            primaryOrder: orders[orders.length - 1],
            cardCount: n,
            sequenceLength: n / 2
        });
    }
    // Four with two singles.
    if (n === 6) {
        const four = entries.find(([, cnt]) => cnt === 4);
        if (four) {
            patterns.push({
                kind: "four_two_single",
                primaryOrder: four[0],
                cardCount: 6
            });
        }
    }
    // Four with two pairs.
    if (n === 8) {
        const four = entries.find(([, cnt]) => cnt === 4);
        if (four) {
            const copy = cloneCountMap(countMap);
            const left = (copy.get(four[0]) ?? 0) - 4;
            if (left === 0)
                copy.delete(four[0]);
            else
                copy.set(four[0], left);
            const allPairs = [...copy.values()].length === 2 && [...copy.values()].every((cnt) => cnt === 2);
            if (allPairs) {
                patterns.push({
                    kind: "four_two_pair",
                    primaryOrder: four[0],
                    cardCount: 8
                });
            }
        }
    }
    patterns.push(...pickAirplaneCandidates(countMap, n));
    return uniqueByKey(patterns);
};
export const canBeat = (current, previous) => {
    if (current.kind === "rocket") {
        return previous.kind !== "rocket";
    }
    if (previous.kind === "rocket") {
        return false;
    }
    if (current.kind === "bomb" && previous.kind !== "bomb") {
        return true;
    }
    if (previous.kind === "bomb" && current.kind !== "bomb") {
        return false;
    }
    if (current.kind !== previous.kind) {
        return false;
    }
    switch (current.kind) {
        case "straight":
        case "pair_straight":
            return current.cardCount === previous.cardCount && current.primaryOrder > previous.primaryOrder;
        case "airplane":
        case "airplane_single":
        case "airplane_pair":
            return (current.sequenceLength === previous.sequenceLength &&
                current.cardCount === previous.cardCount &&
                current.primaryOrder > previous.primaryOrder);
        case "single":
        case "pair":
        case "triplet":
        case "triplet_single":
        case "triplet_pair":
        case "four_two_single":
        case "four_two_pair":
        case "bomb":
            return current.primaryOrder > previous.primaryOrder;
        default:
            return false;
    }
};
