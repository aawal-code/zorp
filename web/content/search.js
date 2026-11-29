BEATS['search'] = {
  concept: 'Searching',
  intro: 'Find one item in a huge sorted list in about twenty looks instead of a million.',
  beats: [
    {
      t: 'predict', title: 'Every item, one by one',
      say: 'Linear search is honest and slow. Walk it in your head before you run it.',
      code: {
        js: 'function find(items, t) {\n  for (let i = 0; i < items.length; i++) {\n    if (items[i] === t) return i;\n  }\n  return -1;\n}\nconsole.log(find([7, 4, 9], 9));',
        py: 'def find(items, t):\n    for i in range(len(items)):\n        if items[i] == t:\n            return i\n    return -1\n\nprint(find([7, 4, 9], 9))'
      },
      ask: 'What does this print?',
      options: { js: ['-1', '0', '2', '3'], py: ['-1', '0', '2', '3'] },
      answer: { js: 2, py: 2 },
      output: { js: '2', py: '2' },
      why: '9 sits at index 2, so the loop hands back 2 the moment it gets there. -1 is only for a target that never shows up.',
      twin: {
        code: {
          js: 'function find(items, t) {\n  for (let i = 0; i < items.length; i++) {\n    if (items[i] === t) return i;\n  }\n  return -1;\n}\nconsole.log(find([7, 4, 9], 5));',
          py: 'def find(items, t):\n    for i in range(len(items)):\n        if items[i] == t:\n            return i\n    return -1\n\nprint(find([7, 4, 9], 5))'
        },
        options: { js: ['0', '1', '-1', '3'], py: ['0', '1', '-1', '3'] },
        answer: { js: 2, py: 2 },
        output: { js: '-1', py: '-1' },
        why: '5 is not in the list, so the loop finishes without returning and the last line gives -1.'
      }
    },
    {
      t: 'poke', title: 'The position, not the value',
      say: 'Close. It knows where 8 is, but it tells you 8 instead of the spot.',
      task: 'This prints 8. Make it print 1, the position of 8 in the list.',
      start: {
        js: 'function where(items, t) {\n  for (let i = 0; i < items.length; i++) {\n    if (items[i] === t) return items[i];\n  }\n  return -1;\n}\nconsole.log(where([5, 8, 2], 8));',
        py: 'def where(items, t):\n    for i in range(len(items)):\n        if items[i] == t:\n            return items[i]\n    return -1\n\nprint(where([5, 8, 2], 8))'
      },
      goal: { js: '// goal: prints 1', py: '# goal: prints 1' },
      checks: [
        { out: '1' },
        { expr: { js: 'where([5, 8, 2], 8)', py: 'where([5, 8, 2], 8)' }, expect: 1 },
        { expr: { js: 'where([4, 4], 4)', py: 'where([4, 4], 4)' }, expect: 0 },
        { expr: { js: 'where([1, 2], 9)', py: 'where([1, 2], 9)' }, expect: -1 }
      ],
      ref: {
        js: 'function where(items, t) {\n  for (let i = 0; i < items.length; i++) {\n    if (items[i] === t) return i;\n  }\n  return -1;\n}\nconsole.log(where([5, 8, 2], 8));',
        py: 'def where(items, t):\n    for i in range(len(items)):\n        if items[i] == t:\n            return i\n    return -1\n\nprint(where([5, 8, 2], 8))'
      },
      coach: [
        { match: { js: 'return items\\[i\\]', py: 'return items\\[i\\]' }, line: 'match', say: 'that returns the value 8, not where it sits', kind: 'hint' },
        { match: { js: 'return i;', py: 'return i' }, line: 'match', say: 'yes, i is the position', kind: 'ok' },
        { missing: { js: 'return i', py: 'return i' }, line: 'last', say: 'nothing here returns the index', kind: 'warn' }
      ]
    },
    {
      t: 'fix', title: 'One index short',
      say: 'Binary search keeps missing the last number. The bug is a single character.',
      task: 'This should print 3, the position of 7, but it prints -1.',
      broken: {
        js: 'function bs(nums, t) {\n  let low = 0, high = nums.length - 1;\n  while (low < high) {\n    const mid = Math.floor((low + high) / 2);\n    if (nums[mid] === t) return mid;\n    if (nums[mid] < t) low = mid + 1;\n    else high = mid - 1;\n  }\n  return -1;\n}\nconsole.log(bs([1, 3, 5, 7], 7));',
        py: 'def bs(nums, t):\n    low, high = 0, len(nums) - 1\n    while low < high:\n        mid = (low + high) // 2\n        if nums[mid] == t:\n            return mid\n        if nums[mid] < t:\n            low = mid + 1\n        else:\n            high = mid - 1\n    return -1\n\nprint(bs([1, 3, 5, 7], 7))'
      },
      bugs: [
        {
          line: { js: 3, py: 3 },
          say: 'The loop quits when low and high meet, so the one-item case never gets looked at.',
          fix: { js: '  while (low <= high) {', py: '    while low <= high:' }
        }
      ],
      checks: [
        { out: '3' },
        { expr: { js: 'bs([1, 3, 5, 7], 5)', py: 'bs([1, 3, 5, 7], 5)' }, expect: 2 },
        { expr: { js: 'bs([1, 3, 5, 7], 1)', py: 'bs([1, 3, 5, 7], 1)' }, expect: 0 },
        { expr: { js: 'bs([2, 4, 6], 7)', py: 'bs([2, 4, 6], 7)' }, expect: -1 },
        { expr: { js: 'bs([], 3)', py: 'bs([], 3)' }, expect: -1 }
      ],
      ref: {
        js: 'function bs(nums, t) {\n  let low = 0, high = nums.length - 1;\n  while (low <= high) {\n    const mid = Math.floor((low + high) / 2);\n    if (nums[mid] === t) return mid;\n    if (nums[mid] < t) low = mid + 1;\n    else high = mid - 1;\n  }\n  return -1;\n}\nconsole.log(bs([1, 3, 5, 7], 7));',
        py: 'def bs(nums, t):\n    low, high = 0, len(nums) - 1\n    while low <= high:\n        mid = (low + high) // 2\n        if nums[mid] == t:\n            return mid\n        if nums[mid] < t:\n            low = mid + 1\n        else:\n            high = mid - 1\n    return -1\n\nprint(bs([1, 3, 5, 7], 7))'
      },
      hints: [
        'Try the first number and the last number in the list. Which one fails?',
        'The loop stops while low and high are still equal, so it never checks a range of one item.',
        'Change the while condition to low <= high.'
      ]
    },
    {
      t: 'build', title: 'Build binary search',
      say: 'Three small pieces: the middle, the direction, then the loop.',
      goal: 'A sorted-list search in three steps: find the middle index, decide which half to keep, then loop until the range is empty.',
      steps: [
        {
          say: 'Step 1: the middle of a range. Round down so it is a real index.',
          add: { js: 'function mid(low, high) {\n  return ____;\n}', py: 'def mid(low, high):\n    return ____' },
          checks: [
            { expr: { js: 'mid(0, 9)', py: 'mid(0, 9)' }, expect: 4 },
            { expr: { js: 'mid(2, 3)', py: 'mid(2, 3)' }, expect: 2 },
            { expr: { js: 'mid(5, 5)', py: 'mid(5, 5)' }, expect: 5 },
            { expr: { js: 'mid(0, 0)', py: 'mid(0, 0)' }, expect: 0 }
          ],
          ref: {
            js: 'function mid(low, high) {\n  return Math.floor((low + high) / 2);\n}',
            py: 'def mid(low, high):\n    return (low + high) // 2'
          },
          coach: [
            { match: { js: 'return \\(low \\+ high\\) / 2', py: 'return \\(low \\+ high\\) / 2' }, line: 'match', say: 'that is a fraction in JS, use Math.floor', kind: 'warn' },
            { missing: { js: 'low \\+ high', py: 'low \\+ high' }, line: 'last', say: 'the middle is built from low and high', kind: 'hint' },
            { match: { js: 'Math\\.floor', py: '//', }, line: 'match', say: 'good, rounding down keeps it an index', kind: 'ok' }
          ]
        },
        {
          say: 'Step 2: compare the middle value with the target and say which half to keep.',
          add: {
            js: 'function side(nums, low, high, t) {\n  const m = mid(low, high);\n  ____\n}',
            py: 'def side(nums, low, high, t):\n    m = mid(low, high)\n    ____'
          },
          checks: [
            { expr: { js: 'side([1, 3, 5, 7], 0, 3, 3)', py: 'side([1, 3, 5, 7], 0, 3, 3)' }, expect: 'found' },
            { expr: { js: 'side([1, 3, 5, 7], 0, 3, 1)', py: 'side([1, 3, 5, 7], 0, 3, 1)' }, expect: 'left' },
            { expr: { js: 'side([1, 3, 5, 7], 0, 3, 7)', py: 'side([1, 3, 5, 7], 0, 3, 7)' }, expect: 'right' },
            { expr: { js: 'side([2, 4], 0, 1, 3)', py: 'side([2, 4], 0, 1, 3)' }, expect: 'right' }
          ],
          ref: {
            js: 'function mid(low, high) {\n  return Math.floor((low + high) / 2);\n}\nfunction side(nums, low, high, t) {\n  const m = mid(low, high);\n  if (nums[m] === t) return "found";\n  return nums[m] < t ? "right" : "left";\n}',
            py: 'def mid(low, high):\n    return (low + high) // 2\n\ndef side(nums, low, high, t):\n    m = mid(low, high)\n    if nums[m] == t:\n        return "found"\n    return "right" if nums[m] < t else "left"'
          },
          coach: [
            { missing: { js: '"found"', py: '"found"' }, line: 'last', say: 'handle the exact hit first, return "found"', kind: 'hint' },
            { match: { js: 'nums\\[m\\] > t', py: 'nums\\[m\\] > t' }, line: 'match', say: 'a bigger middle means the target is to the left', kind: 'hint' },
            { missing: { js: 'left', py: 'left' }, line: 'last', say: 'there are three answers: found, left, right', kind: 'warn' }
          ]
        },
        {
          say: 'Step 3: loop while the range still has items, using mid and side.',
          add: {
            js: 'function bs(nums, t) {\n  let low = 0, high = nums.length - 1;\n  ____\n  return -1;\n}',
            py: 'def bs(nums, t):\n    low, high = 0, len(nums) - 1\n    ____\n    return -1'
          },
          checks: [
            { expr: { js: 'bs([1, 3, 5, 7], 5)', py: 'bs([1, 3, 5, 7], 5)' }, expect: 2 },
            { expr: { js: 'bs([1, 3, 5, 7], 8)', py: 'bs([1, 3, 5, 7], 8)' }, expect: -1 },
            { expr: { js: 'bs([], 3)', py: 'bs([], 3)' }, expect: -1 },
            { expr: { js: 'bs([2], 2)', py: 'bs([2], 2)' }, expect: 0 },
            { expr: { js: 'bs([1, 3, 5, 7, 9], 9)', py: 'bs([1, 3, 5, 7, 9], 9)' }, expect: 4 }
          ],
          ref: {
            js: 'function mid(low, high) {\n  return Math.floor((low + high) / 2);\n}\nfunction side(nums, low, high, t) {\n  const m = mid(low, high);\n  if (nums[m] === t) return "found";\n  return nums[m] < t ? "right" : "left";\n}\nfunction bs(nums, t) {\n  let low = 0, high = nums.length - 1;\n  while (low <= high) {\n    const m = mid(low, high);\n    const dir = side(nums, low, high, t);\n    if (dir === "found") return m;\n    if (dir === "right") low = m + 1;\n    else high = m - 1;\n  }\n  return -1;\n}',
            py: 'def mid(low, high):\n    return (low + high) // 2\n\ndef side(nums, low, high, t):\n    m = mid(low, high)\n    if nums[m] == t:\n        return "found"\n    return "right" if nums[m] < t else "left"\n\ndef bs(nums, t):\n    low, high = 0, len(nums) - 1\n    while low <= high:\n        m = mid(low, high)\n        dir = side(nums, low, high, t)\n        if dir == "found":\n            return m\n        if dir == "right":\n            low = m + 1\n        else:\n            high = m - 1\n    return -1'
          },
          coach: [
            { missing: { js: 'while', py: 'while' }, line: 'last', say: 'you need a loop that keeps halving the range', kind: 'warn' },
            { match: { js: 'low = m;', py: 'low = m\\n' }, line: 'match', say: 'move past the middle or you loop forever', kind: 'warn' },
            { missing: { js: 'm \\+ 1', py: 'm \\+ 1' }, line: 'last', say: 'going right means low becomes mid plus one', kind: 'hint' },
            { match: { js: '"found"', py: '"found"' }, line: 'match', say: 'nice, the hit returns the index', kind: 'ok' }
          ]
        }
      ]
    },
    {
      t: 'predict', title: 'How many looks?',
      say: 'Halving is the whole trick. Count the steps for eight items.',
      code: {
        js: 'let n = 8, steps = 0;\nwhile (n > 1) {\n  n = Math.floor(n / 2);\n  steps++;\n}\nconsole.log(steps);',
        py: 'n, steps = 8, 0\nwhile n > 1:\n    n //= 2\n    steps += 1\nprint(steps)'
      },
      ask: 'What does this print?',
      options: { js: ['1', '2', '3', '8'], py: ['1', '2', '3', '8'] },
      answer: { js: 2, py: 2 },
      output: { js: '3', py: '3' },
      why: 'Eight becomes 4, then 2, then 1. Three halvings, so a list of eight needs at most three looks.',
      twin: {
        code: {
          js: 'let n = 16, steps = 0;\nwhile (n > 1) {\n  n = Math.floor(n / 2);\n  steps++;\n}\nconsole.log(steps);',
          py: 'n, steps = 16, 0\nwhile n > 1:\n    n //= 2\n    steps += 1\nprint(steps)'
        },
        options: { js: ['2', '3', '4', '16'], py: ['2', '3', '4', '16'] },
        answer: { js: 2, py: 2 },
        output: { js: '4', py: '4' },
        why: '16 to 8 to 4 to 2 to 1 is four halvings. Double the list, add one look.'
      }
    },
    {
      t: 'mastery', title: 'Mastery: search problems',
      say: 'Three new problems. Sorted input, no hints beyond one nudge each.',
      tasks: [
        {
          prompt: 'Write {fn}(nums) for a sorted list. Return true if any number appears twice in a row, otherwise false. An empty list has no repeats.',
          fn: { js: 'hasDup', py: 'has_dup' },
          checks: [
            { expr: { js: 'hasDup([1, 2, 2, 3])', py: 'has_dup([1, 2, 2, 3])' }, expect: true },
            { expr: { js: 'hasDup([1, 2, 3])', py: 'has_dup([1, 2, 3])' }, expect: false },
            { expr: { js: 'hasDup([])', py: 'has_dup([])' }, expect: false },
            { expr: { js: 'hasDup([5, 5])', py: 'has_dup([5, 5])' }, expect: true },
            { expr: { js: 'hasDup([1, 1, 2, 2])', py: 'has_dup([1, 1, 2, 2])' }, expect: true }
          ],
          ref: {
            js: 'function hasDup(nums) {\n  for (let i = 1; i < nums.length; i++) {\n    if (nums[i] === nums[i - 1]) return true;\n  }\n  return false;\n}',
            py: 'def has_dup(nums):\n    for i in range(1, len(nums)):\n        if nums[i] == nums[i - 1]:\n            return True\n    return False'
          },
          hints: ['Sorting puts equals side by side, so compare each item with the one before it.']
        },
        {
          prompt: 'Write {fn}(nums, t) for a sorted list. Return the index of the first item that is not smaller than t, or the list length if every item is smaller. This is where t would be inserted to keep the list sorted.',
          fn: { js: 'lowerBound', py: 'lower_bound' },
          checks: [
            { expr: { js: 'lowerBound([1, 3, 5, 7], 4)', py: 'lower_bound([1, 3, 5, 7], 4)' }, expect: 2 },
            { expr: { js: 'lowerBound([1, 3, 5, 7], 1)', py: 'lower_bound([1, 3, 5, 7], 1)' }, expect: 0 },
            { expr: { js: 'lowerBound([1, 3, 5, 7], 9)', py: 'lower_bound([1, 3, 5, 7], 9)' }, expect: 4 },
            { expr: { js: 'lowerBound([], 5)', py: 'lower_bound([], 5)' }, expect: 0 },
            { expr: { js: 'lowerBound([2, 2, 2], 2)', py: 'lower_bound([2, 2, 2], 2)' }, expect: 0 }
          ],
          ref: {
            js: 'function lowerBound(nums, t) {\n  let low = 0, high = nums.length;\n  while (low < high) {\n    const mid = Math.floor((low + high) / 2);\n    if (nums[mid] < t) low = mid + 1;\n    else high = mid;\n  }\n  return low;\n}',
            py: 'def lower_bound(nums, t):\n    low, high = 0, len(nums)\n    while low < high:\n        mid = (low + high) // 2\n        if nums[mid] < t:\n            low = mid + 1\n        else:\n            high = mid\n    return low'
          },
          hints: ['Let high start at the list length, and set high to mid instead of mid minus one.']
        },
        {
          prompt: 'Write {fn}(n). Count how many times you can halve n (rounding down) before it reaches 1. That is the most looks binary search needs on n items.',
          fn: { js: 'maxSteps', py: 'max_steps' },
          checks: [
            { expr: { js: 'maxSteps(1)', py: 'max_steps(1)' }, expect: 0 },
            { expr: { js: 'maxSteps(8)', py: 'max_steps(8)' }, expect: 3 },
            { expr: { js: 'maxSteps(9)', py: 'max_steps(9)' }, expect: 3 },
            { expr: { js: 'maxSteps(16)', py: 'max_steps(16)' }, expect: 4 },
            { expr: { js: 'maxSteps(1000)', py: 'max_steps(1000)' }, expect: 9 }
          ],
          ref: {
            js: 'function maxSteps(n) {\n  let steps = 0;\n  while (n > 1) {\n    n = Math.floor(n / 2);\n    steps++;\n  }\n  return steps;\n}',
            py: 'def max_steps(n):\n    steps = 0\n    while n > 1:\n        n //= 2\n        steps += 1\n    return steps'
          },
          hints: ['A counter plus a while loop that halves n until it is 1.']
        }
      ]
    }
  ],
  mastery: { pass: 2, of: 3 }
};
