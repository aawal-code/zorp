// lists: indexing, push, looping a list, filtering into a new list. JavaScript and Python in one file.
BEATS['lists'] = {
  concept: 'Lists',
  intro: 'A list keeps many values in order, and a loop walks through them one at a time.',
  beats: [
    {
      t: 'predict',
      title: 'Positions start at 0',
      say: 'The first item sits at position 0. The length counts items, not positions.',
      code: {
        js: 'let nums = [4, 8, 15, 16];\nconsole.log(nums[1] + nums.length);',
        py: 'nums = [4, 8, 15, 16]\nprint(nums[1] + len(nums))'
      },
      ask: 'What does this print?',
      options: { js: ['12', '8', '5', 'error'], py: ['12', '8', '5', 'error'] },
      answer: { js: 0, py: 0 },
      output: { js: '12', py: '12' },
      why: 'nums[1] is the second item because counting starts at 0, so it is 8. The length is 4. 8 + 4 is 12.',
      twin: {
        code: { js: 'let nums = [7, 3, 9];\nconsole.log(nums[2] * nums.length);', py: 'nums = [7, 3, 9]\nprint(nums[2] * len(nums))' },
        options: { js: ['27', '21', '9', 'error'], py: ['27', '21', '9', 'error'] },
        answer: { js: 0, py: 0 },
        output: { js: '27', py: '27' },
        why: 'nums[2] is the third item, 9. The length is 3. 9 * 3 is 27.'
      }
    },
    {
      t: 'poke',
      title: 'Add to the end',
      say: 'Lists grow. The list should end up holding four numbers.',
      task: 'Add 4 to the end of the list so it holds 1, 2, 3, 4.',
      start: {
        js: 'const nums = [1, 2, 3];\nconsole.log(nums.length);',
        py: 'nums = [1, 2, 3]\nprint(len(nums))'
      },
      goal: { js: '// goal: 4', py: '# goal: 4' },
      checks: [
        { out: '4' },
        { expr: { js: 'nums.length', py: 'len(nums)' }, expect: 4 },
        { expr: { js: 'nums[3]', py: 'nums[3]' }, expect: 4 }
      ],
      ref: {
        js: 'const nums = [1, 2, 3];\nnums.push(4);\nconsole.log(nums.length);',
        py: 'nums = [1, 2, 3]\nnums.append(4)\nprint(len(nums))'
      },
      coach: [
        { match: { js: '\\[1, 2, 3, 4\\]|\\[1,2,3,4\\]', py: '\\[1, 2, 3, 4\\]' }, line: 'match', say: 'that works, and push is the habit to build', kind: 'ok' },
        { missing: { js: 'push', py: 'append' }, line: 'last', say: 'push adds one item to the end', kind: 'hint' },
        { match: { js: 'nums\\[3\\] = ', py: 'nums\\[3\\] = ' }, line: 'match', say: 'that leaves a hole if the list is shorter', kind: 'warn' }
      ]
    },
    {
      t: 'fix',
      title: 'The position, not the item',
      say: 'i counts positions. The number you want is sitting at that position.',
      task: 'total([1, 2, 3]) should be 6 and it says 3. The loop adds the counter instead of the value.',
      broken: {
        js: 'function total(nums) {\n  let sum = 0;\n  for (let i = 0; i < nums.length; i++) {\n    sum += i;\n  }\n  return sum;\n}\nconsole.log(total([1, 2, 3]));',
        py: 'def total(nums):\n    sum_ = 0\n    for i in range(len(nums)):\n        sum_ += i\n    return sum_\n\nprint(total([1, 2, 3]))'
      },
      bugs: [
        {
          line: { js: 4, py: 4 },
          say: 'i is the position 0, 1, 2. The item itself is nums[i].',
          fix: { js: '    sum += nums[i];', py: '        sum_ += nums[i]' }
        }
      ],
      checks: [
        { out: '6' },
        { expr: { js: 'total([5])', py: 'total([5])' }, expect: 5 },
        { expr: { js: 'total([])', py: 'total([])' }, expect: 0 },
        { expr: { js: 'total([10, 20])', py: 'total([10, 20])' }, expect: 30 }
      ],
      ref: {
        js: 'function total(nums) {\n  let sum = 0;\n  for (let i = 0; i < nums.length; i++) {\n    sum += nums[i];\n  }\n  return sum;\n}\nconsole.log(total([1, 2, 3]));',
        py: 'def total(nums):\n    sum_ = 0\n    for i in range(len(nums)):\n        sum_ += nums[i]\n    return sum_\n\nprint(total([1, 2, 3]))'
      },
      hints: [
        'The answer 3 is 0 + 1 + 2, which is the positions added up.',
        'Look the item up in the list with nums[i].',
        'Write sum += nums[i]; on line 4.'
      ]
    },
    {
      t: 'build',
      title: 'Keep the ones above a limit',
      say: 'Three steps: fill the new list, print it, then prove it works for any list.',
      goal: 'above(nums, limit) returns a new list of the items bigger than limit, printed as 5 9 for [1, 5, 9] with limit 4.',
      steps: [
        {
          say: 'The loop already tests each item. Add the one that passes.',
          add: {
            js: 'function above(nums, limit) {\n  const out = [];\n  for (const n of nums) {\n    if (n > limit) ____;\n  }\n  return out;\n}',
            py: 'def above(nums, limit):\n    out = []\n    for n in nums:\n        if n > limit: ____\n    return out'
          },
          checks: [
            { expr: { js: 'above([1, 5, 9], 4)', py: 'above([1, 5, 9], 4)' }, expect: [5, 9] },
            { expr: { js: 'above([], 4)', py: 'above([], 4)' }, expect: [] }
          ],
          ref: {
            js: 'function above(nums, limit) {\n  const out = [];\n  for (const n of nums) {\n    if (n > limit) out.push(n);\n  }\n  return out;\n}',
            py: 'def above(nums, limit):\n    out = []\n    for n in nums:\n        if n > limit: out.append(n)\n    return out'
          },
          coach: [
            { missing: { js: 'push', py: 'append' }, line: 'last', say: 'the item that passes goes into out', kind: 'hint' },
            { match: { js: 'n >= limit', py: 'n >= limit' }, line: 'match', say: 'equal to the limit does not pass', kind: 'warn' }
          ]
        },
        {
          say: 'Print the kept numbers as one line with a space between them.',
          add: {
            js: 'function above(nums, limit) {\n  const out = [];\n  for (const n of nums) {\n    if (n > limit) out.push(n);\n  }\n  return out;\n}\n\nconsole.log(above([1, 5, 9], 4).join(" "));',
            py: 'def above(nums, limit):\n    out = []\n    for n in nums:\n        if n > limit: out.append(n)\n    return out\n\nprint(" ".join(map(str, above([1, 5, 9], 4))))'
          },
          checks: [
            { out: '5 9' },
            { expr: { js: 'above([1, 5, 9], 4).length', py: 'len(above([1, 5, 9], 4))' }, expect: 2 }
          ],
          ref: {
            js: 'function above(nums, limit) {\n  const out = [];\n  for (const n of nums) {\n    if (n > limit) out.push(n);\n  }\n  return out;\n}\n\nconsole.log(above([1, 5, 9], 4).join(" "));',
            py: 'def above(nums, limit):\n    out = []\n    for n in nums:\n        if n > limit: out.append(n)\n    return out\n\nprint(" ".join(map(str, above([1, 5, 9], 4))))'
          },
          coach: [
            { missing: { js: 'console\\.log', py: 'print' }, line: 'last', say: 'the function returns the list, nothing prints it yet', kind: 'hint' },
            { missing: { js: 'join', py: 'join' }, line: 'last', say: 'a printed list needs joining into one line', kind: 'hint' }
          ]
        },
        {
          say: 'Print a second, different list to show it is not hard-wired.',
          add: {
            js: 'function above(nums, limit) {\n  const out = [];\n  for (const n of nums) {\n    if (n > limit) out.push(n);\n  }\n  return out;\n}\n\nconsole.log(above([1, 5, 9], 4).join(" "));\nconsole.log(above([2, 40, 7, 50], 10).join(" "));',
            py: 'def above(nums, limit):\n    out = []\n    for n in nums:\n        if n > limit: out.append(n)\n    return out\n\nprint(" ".join(map(str, above([1, 5, 9], 4))))\nprint(" ".join(map(str, above([2, 40, 7, 50], 10))))'
          },
          checks: [
            { out: '5 9\n40 50' },
            { expr: { js: 'above([2, 40, 7, 50], 10)', py: 'above([2, 40, 7, 50], 10)' }, expect: [40, 50] }
          ],
          ref: {
            js: 'function above(nums, limit) {\n  const out = [];\n  for (const n of nums) {\n    if (n > limit) out.push(n);\n  }\n  return out;\n}\n\nconsole.log(above([1, 5, 9], 4).join(" "));\nconsole.log(above([2, 40, 7, 50], 10).join(" "));',
            py: 'def above(nums, limit):\n    out = []\n    for n in nums:\n        if n > limit: out.append(n)\n    return out\n\nprint(" ".join(map(str, above([1, 5, 9], 4))))\nprint(" ".join(map(str, above([2, 40, 7, 50], 10))))'
          },
          coach: [
            { missing: { js: 'above\\(\\[2, 40, 7, 50\\]', py: 'above\\(\\[2, 40, 7, 50\\]' }, line: 'last', say: 'the second list is the one with 40 and 50', kind: 'hint' },
            { match: { js: 'log\\(above\\(\\[1, 5, 9\\], 4\\)\\.join', py: 'print\\(" "\\.join\\(map\\(str, above\\(\\[1, 5, 9\\], 4\\)' }, line: 'match', say: 'one line done, the second call is missing', kind: 'hint' }
          ]
        }
      ]
    },
    {
      t: 'predict',
      title: 'The list is shared',
      say: 'A list passed to a function is not a copy. Watch what the function does to it.',
      code: {
        js: 'function addOne(nums) {\n  nums.push(1);\n}\nconst a = [2, 2];\naddOne(a);\nconsole.log(a.length);',
        py: 'def add_one(nums):\n    nums.append(1)\n\na = [2, 2]\nadd_one(a)\nprint(len(a))'
      },
      ask: 'What does this print?',
      options: { js: ['3', '2', '1', 'error'], py: ['3', '2', '1', 'error'] },
      answer: { js: 0, py: 0 },
      output: { js: '3', py: '3' },
      why: 'The function never returns anything, but it does not need to. nums inside the function is the same list as a, so pushing 1 changes the caller list too.',
      twin: {
        code: {
          js: 'function addOne(nums) {\n  nums.push(1);\n}\nconst a = [5, 5, 5];\naddOne(a);\nconsole.log(a[3]);',
          py: 'def add_one(nums):\n    nums.append(1)\n\na = [5, 5, 5]\nadd_one(a)\nprint(a[3])'
        },
        options: { js: ['1', 'undefined', '5', 'error'], py: ['1', 'IndexError', '5', 'error'] },
        answer: { js: 0, py: 0 },
        output: { js: '1', py: '1' },
        why: 'The 1 landed at the end of the caller list, at position 3. Same list, two names.'
      }
    },
    {
      t: 'mastery',
      title: 'Mastery: three list functions',
      say: 'Three functions. Each one returns something new, nothing printed.',
      tasks: [
        {
          prompt: 'Write {fn}(nums) that returns the average of the numbers. The average of [2, 4, 6] is 4.',
          fn: { js: 'average', py: 'average' },
          checks: [
            { expr: { js: 'average([2, 4, 6])', py: 'average([2, 4, 6])' }, expect: 4 },
            { expr: { js: 'average([10])', py: 'average([10])' }, expect: 10 },
            { expr: { js: 'average([1, 2])', py: 'average([1, 2])' }, expect: 1.5 },
            { expr: { js: 'average([0, 0, 0])', py: 'average([0, 0, 0])' }, expect: 0 },
            { expr: { js: 'average([5, 5, 5, 5])', py: 'average([5, 5, 5, 5])' }, expect: 5 }
          ],
          ref: {
            js: 'function average(nums) {\n  let sum = 0;\n  for (const n of nums) sum += n;\n  return sum / nums.length;\n}',
            py: 'def average(nums):\n    total = 0\n    for n in nums:\n        total += n\n    return total / len(nums)'
          },
          hints: ['Add them all up in a loop, then divide by how many there are.']
        },
        {
          prompt: 'Write {fn}(nums) that returns the first negative number, or 0 when there is none.',
          fn: { js: 'firstNegative', py: 'first_negative' },
          checks: [
            { expr: { js: 'firstNegative([3, -2, 5])', py: 'first_negative([3, -2, 5])' }, expect: -2 },
            { expr: { js: 'firstNegative([1, 2])', py: 'first_negative([1, 2])' }, expect: 0 },
            { expr: { js: 'firstNegative([-7, -1])', py: 'first_negative([-7, -1])' }, expect: -7 },
            { expr: { js: 'firstNegative([])', py: 'first_negative([])' }, expect: 0 },
            { expr: { js: 'firstNegative([0, -4])', py: 'first_negative([0, -4])' }, expect: -4 }
          ],
          ref: {
            js: 'function firstNegative(nums) {\n  for (const n of nums) {\n    if (n < 0) return n;\n  }\n  return 0;\n}',
            py: 'def first_negative(nums):\n    for n in nums:\n        if n < 0: return n\n    return 0'
          },
          hints: ['Returning inside the loop stops it at the first match.']
        },
        {
          prompt: 'Write {fn}(nums) that returns a new list with the items in reverse order. [1, 2, 3] becomes [3, 2, 1].',
          fn: { js: 'reverseList', py: 'reverse_list' },
          checks: [
            { expr: { js: 'reverseList([1, 2, 3])', py: 'reverse_list([1, 2, 3])' }, expect: [3, 2, 1] },
            { expr: { js: 'reverseList([])', py: 'reverse_list([])' }, expect: [] },
            { expr: { js: 'reverseList([7])', py: 'reverse_list([7])' }, expect: [7] },
            { expr: { js: 'reverseList([1, 1, 2])', py: 'reverse_list([1, 1, 2])' }, expect: [2, 1, 1] },
            { expr: { js: 'reverseList(["a", "b"])', py: 'reverse_list(["a", "b"])' }, expect: ['b', 'a'] }
          ],
          ref: {
            js: 'function reverseList(nums) {\n  const out = [];\n  for (let i = nums.length - 1; i >= 0; i--) {\n    out.push(nums[i]);\n  }\n  return out;\n}',
            py: 'def reverse_list(nums):\n    out = []\n    for i in range(len(nums) - 1, -1, -1):\n        out.append(nums[i])\n    return out'
          },
          hints: ['Start at the last position, nums.length - 1, and walk down to 0.']
        }
      ]
    }
  ],
  mastery: { pass: 2, of: 3 }
};
