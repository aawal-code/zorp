// DEV ONLY: answers for each guided blank, used to verify the course. Never shipped (not in web/).
module.exports = {
  vars: [['"Ada"', '"Ada"'], ['3', '3'], ['`Agent ${agent}, level ${level}`', 'f"Agent {agent}, level {level}"'], ['badge(agent, level)', 'badge(agent, level)']],
  decide: [['n % 2 === 0', 'n % 2 == 0'], ['if (n > 0) return "positive"; if (n < 0) return "negative"; return "zero";', 'return "positive" if n > 0 else ("negative" if n < 0 else "zero")'], ['n >= lo && n <= hi', 'n >= lo and n <= hi']],
  loops: [['total += i;', 'total += i'], ['n--;', 'n -= 1'], ['i % 2 === 0', 'i % 2 == 0']],
  lists: [['sum += n;', 'sum_ += n'], ['if (n > best) best = n;', 'if n > best: best = n'], ['result.push(n);', 'result.append(n)']],
  strings: [['text.toUpperCase() + "!"', 'text.upper() + "!"'], ['"aeiou".includes(ch)', 'ch in "aeiou"'], ['text.split("").reverse().join("")', 'text[::-1]']],
  dicts: [['{ name: name, age: age }', '{"name": name, "age": age}'], ['scores[who] || 0', 'scores.get(who, 0)'], ['counts[ch] = (counts[ch] || 0) + 1;', 'counts[ch] = counts.get(ch, 0) + 1']],
  transform: [['nums.map(n => n * 2)', '[n * 2 for n in nums]'], ['words.filter(w => w.length >= 5)', '[w for w in words if len(w) >= 5]'], ['items.reduce((a, b) => a + b, 0)', 'sum(items)']],
  recursion: [['n * factorial(n - 1)', 'n * factorial(n - 1)'], ['(n % 10) + sumDigits(Math.floor(n / 10))', '(n % 10) + sum_digits(n // 10)'], ['1', '1']],
  search: [['return i;', 'return i'], ['Math.floor((low + high) / 2)', '(low + high) // 2'], ['low = mid + 1;', 'low = mid + 1']],
  boss: [['"([{".includes(ch)', 'ch in "([{"'], ['pairs[open] === close', 'pairs[open] == close'], ['stack.length === 0', 'len(stack) == 0']],
  funcs: [['10', '10'], ['Math.min(...nums)', 'min(nums)'], ['return x => x + n;', 'return lambda x: x + n']],
  errors: [['Number.isNaN(n)', 'None'], ['nums.length === 0', 'len(nums) == 0'], ['if (age < 0) throw new Error("negative");', 'raise ValueError("negative")']],
  sorting: [['(a, b) => b - a', 'reverse=True'], ['seen', 'set(nums)'], ['a.length - b.length || a.localeCompare(b)', 'lambda w: (len(w), w)']],
  nested: [['grid[row][col]', 'grid[row][col]'], ['total += v;', 'total += v'], ['JSON.parse(text)', 'json.loads(text)']],
  oop: [['0', '0'], ['this.xp += n;', 'self.xp += n'], ['this.coins >= n', 'self.coins >= n']],
  structures: [['seen.has(n)', 'n in seen'], ['queue.shift()', 'queue.pop(0)'], ['seen[n] = true;', 'seen[n] = True']],
};
