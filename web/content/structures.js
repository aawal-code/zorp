BEATS['structures'] = {
  concept: 'Data structures and Big-O',
  intro: 'Pick the right container and know what it costs you.',
  beats: [
    {
      t: 'predict',
      title: 'Two ends of one list',
      say: 'shift and pop take from opposite ends. Track what is left.',
      code: {
        js: "const q = ['a', 'b', 'c'];\nconsole.log(q.shift(), q.pop(), q.length);",
        py: 'q = ["a", "b", "c"]\nprint(q.pop(0), q.pop(), len(q))'
      },
      ask: 'What does this print?',
      options: { js: ['a c 1', 'a b 1', 'c a 1'], py: ['a c 1', 'a b 1', 'c a 1'] },
      answer: { js: 0, py: 0 },
      output: { js: 'a c 1', py: 'a c 1' },
      why: 'shift (pop(0) in Python) serves the front of the line and pop takes the newest. Two ends of the same list, one item left in the middle.',
      twin: {
        code: {
          js: "const q = ['x', 'y'];\nq.push('z');\nconsole.log(q.shift(), q.shift(), q.length);",
          py: 'q = ["x", "y"]\nq.append("z")\nprint(q.pop(0), q.pop(0), len(q))'
        },
        options: { js: ['x y 1', 'x z 1', 'z y 1'], py: ['x y 1', 'x z 1', 'z y 1'] },
        answer: { js: 0, py: 0 },
        output: { js: 'x y 1', py: 'x y 1' },
        why: 'A queue serves in arrival order, so x then y. z arrived last and is still waiting.'
      }
    },
    {
      t: 'poke',
      title: 'Serve the line in order',
      say: 'This is serving the newest task first. That is a stack, not a queue.',
      task: "Make it print the tasks in the order they arrived: a b c",
      start: {
        js: "const queue = ['a', 'b', 'c'];\nconst done = [];\nwhile (queue.length > 0) {\n  done.push(queue.pop());\n}\nconsole.log(done.join(' '));",
        py: 'queue = ["a", "b", "c"]\ndone = []\nwhile len(queue) > 0:\n    done.append(queue.pop())\nprint(" ".join(done))'
      },
      goal: { js: '// goal: prints a b c', py: '# goal: prints a b c' },
      checks: [{ out: 'a b c' }],
      ref: {
        js: "const queue = ['a', 'b', 'c'];\nconst done = [];\nwhile (queue.length > 0) {\n  done.push(queue.shift());\n}\nconsole.log(done.join(' '));",
        py: 'queue = ["a", "b", "c"]\ndone = []\nwhile len(queue) > 0:\n    done.append(queue.pop(0))\nprint(" ".join(done))'
      },
      coach: [
        { match: { js: 'queue\\.pop\\(\\)', py: 'queue\\.pop\\(\\)' }, line: 'match', say: 'pop() takes the newest. Take the front instead.', kind: 'hint' },
        { match: { js: 'queue\\.shift\\(\\)', py: 'queue\\.pop\\(0\\)' }, line: 'match', say: 'Right: front first. That is a queue.', kind: 'ok' },
        { missing: { js: 'shift', py: 'pop\\(0\\)' }, line: 'last', say: 'Take from the front: shift() or pop(0).', kind: 'hint' }
      ]
    },
    {
      t: 'fix',
      title: 'First repeat, wrong answer',
      say: 'Two bugs: the memory starts full, and the miss case returns the wrong thing.',
      task: 'This should print 1 but prints 3.',
      broken: {
        js: 'function firstRepeat(nums) {\n  const seen = new Set(nums);\n  for (const n of nums) {\n    if (seen.has(n)) return n;\n    seen.add(n);\n  }\n  return 0;\n}\nconsole.log(firstRepeat([3, 1, 4, 1, 3]));',
        py: 'def first_repeat(nums):\n    seen = set(nums)\n    for n in nums:\n        if n in seen:\n            return n\n        seen.add(n)\n    return 0\nprint(first_repeat([3, 1, 4, 1, 3]))'
      },
      bugs: [
        {
          line: { js: 2, py: 2 },
          say: 'The set starts holding every number, so the very first one already looks like a repeat.',
          fix: { js: '  const seen = new Set();', py: '    seen = set()' }
        },
        {
          line: { js: 7, py: 7 },
          say: 'When there is no repeat it returns 0, which is a real number. Use null / None.',
          fix: { js: '  return null;', py: '    return None' }
        }
      ],
      checks: [
        { out: '1' },
        { expr: { js: 'firstRepeat([1, 2, 3])', py: 'first_repeat([1, 2, 3])' }, expect: null },
        { expr: { js: 'firstRepeat([5, 5])', py: 'first_repeat([5, 5])' }, expect: 5 }
      ],
      ref: {
        js: 'function firstRepeat(nums) {\n  const seen = new Set();\n  for (const n of nums) {\n    if (seen.has(n)) return n;\n    seen.add(n);\n  }\n  return null;\n}\nconsole.log(firstRepeat([3, 1, 4, 1, 3]));',
        py: 'def first_repeat(nums):\n    seen = set()\n    for n in nums:\n        if n in seen:\n            return n\n        seen.add(n)\n    return None\nprint(first_repeat([3, 1, 4, 1, 3]))'
      },
      hints: ['What is in the set before the loop starts?', 'Look at the value returned when nothing repeats.', 'Start with an empty set, and return null / None at the end.']
    },
    {
      t: 'build',
      title: 'Remember what you saw',
      say: 'The slow way compares every pair. The fast way remembers. Build the fast way.',
      goal: 'hasPair(nums, target): true when two numbers add up to target, in one pass, by remembering each number in a set.',
      steps: [
        {
          say: 'Set up an empty set and walk the list, storing each number. Return false for now.',
          add: {
            js: 'function hasPair(nums, target) {\n  const seen = new Set();\n  for (const n of nums) {\n    ____\n  }\n  return false;\n}',
            py: 'def has_pair(nums, target):\n    seen = set()\n    for n in nums:\n        ____\n    return False'
          },
          checks: [
            { expr: { js: 'hasPair([2, 7], 9)', py: 'has_pair([2, 7], 9)' }, expect: false },
            { expr: { js: 'hasPair([], 5)', py: 'has_pair([], 5)' }, expect: false },
            { expr: { js: 'hasPair([5], 10)', py: 'has_pair([5], 10)' }, expect: false },
            { expr: { js: 'hasPair([1, 2, 3], 100)', py: 'has_pair([1, 2, 3], 100)' }, expect: false }
          ],
          ref: {
            js: 'function hasPair(nums, target) {\n  const seen = new Set();\n  for (const n of nums) {\n    seen.add(n);\n  }\n  return false;\n}',
            py: 'def has_pair(nums, target):\n    seen = set()\n    for n in nums:\n        seen.add(n)\n    return False'
          },
          coach: [
            { missing: { js: 'seen\\.add', py: 'seen\\.add' }, line: 'last', say: 'Remember each number: seen.add(n).', kind: 'hint' },
            { match: { js: 'seen\\.add\\(n\\)', py: 'seen\\.add\\(n\\)' }, line: 'match', say: 'Memory is in place. Next: ask it for the partner.', kind: 'ok' },
            { match: { js: 'has\\(', py: ' in seen' }, line: 'match', say: 'Not yet. Just store this step.', kind: 'warn' }
          ]
        },
        {
          say: 'Before storing n, ask the set whether its partner, target minus n, is already there. If it is, return true.',
          add: {
            js: 'function hasPair(nums, target) {\n  const seen = new Set();\n  for (const n of nums) {\n    if (____) return true;\n    seen.add(n);\n  }\n  return false;\n}',
            py: 'def has_pair(nums, target):\n    seen = set()\n    for n in nums:\n        if ____:\n            return True\n        seen.add(n)\n    return False'
          },
          checks: [
            { expr: { js: 'hasPair([2, 7, 11], 9)', py: 'has_pair([2, 7, 11], 9)' }, expect: true },
            { expr: { js: 'hasPair([5], 10)', py: 'has_pair([5], 10)' }, expect: false },
            { expr: { js: 'hasPair([1, 2, 3], 6)', py: 'has_pair([1, 2, 3], 6)' }, expect: false },
            { expr: { js: 'hasPair([4, 4], 8)', py: 'has_pair([4, 4], 8)' }, expect: true }
          ],
          ref: {
            js: 'function hasPair(nums, target) {\n  const seen = new Set();\n  for (const n of nums) {\n    if (seen.has(target - n)) return true;\n    seen.add(n);\n  }\n  return false;\n}',
            py: 'def has_pair(nums, target):\n    seen = set()\n    for n in nums:\n        if target - n in seen:\n            return True\n        seen.add(n)\n    return False'
          },
          coach: [
            { match: { js: 'seen\\.has\\(n\\)', py: 'n in seen' }, line: 'match', say: 'You are looking for n itself. Look for its partner.', kind: 'warn' },
            { match: { js: 'seen\\.has\\(target - n\\)', py: 'target - n in seen' }, line: 'match', say: 'One pass, no nested loop. Last: hand back the pair.', kind: 'ok' },
            { missing: { js: 'target - n', py: 'target - n' }, line: 'last', say: 'The partner is target - n. Ask the set about that.', kind: 'hint' }
          ]
        },
        {
          say: 'Same pass, but return the two numbers instead of true, and null / None when there is no pair.',
          add: {
            js: 'function pairOf(nums, target) {\n  const seen = new Set();\n  for (const n of nums) {\n    if (seen.has(target - n)) return ____;\n    seen.add(n);\n  }\n  return ____;\n}',
            py: 'def pair_of(nums, target):\n    seen = set()\n    for n in nums:\n        if target - n in seen:\n            return ____\n        seen.add(n)\n    return ____'
          },
          checks: [
            { expr: { js: 'pairOf([2, 7, 11], 9)', py: 'pair_of([2, 7, 11], 9)' }, expect: [2, 7] },
            { expr: { js: 'pairOf([5], 10)', py: 'pair_of([5], 10)' }, expect: null },
            { expr: { js: 'pairOf([1, 2, 3], 6)', py: 'pair_of([1, 2, 3], 6)' }, expect: null },
            { expr: { js: 'pairOf([4, 4], 8)', py: 'pair_of([4, 4], 8)' }, expect: [4, 4] }
          ],
          ref: {
            js: 'function pairOf(nums, target) {\n  const seen = new Set();\n  for (const n of nums) {\n    if (seen.has(target - n)) return [target - n, n];\n    seen.add(n);\n  }\n  return null;\n}',
            py: 'def pair_of(nums, target):\n    seen = set()\n    for n in nums:\n        if target - n in seen:\n            return [target - n, n]\n        seen.add(n)\n    return None'
          },
          coach: [
            { match: { js: 'return true', py: 'return True' }, line: 'match', say: 'The check wants the two numbers now, not true.', kind: 'warn' },
            { match: { js: 'return \\[target - n, n\\]', py: 'return \\[target - n, n\\]' }, line: 'match', say: 'Partner first, then n. That is the pair.', kind: 'ok' },
            { missing: { js: 'return null', py: 'return None' }, line: 'last', say: 'No pair means null / None, not false.', kind: 'hint' }
          ]
        }
      ]
    },
    {
      t: 'predict',
      title: 'The cost of a loop inside a loop',
      say: 'Count the steps. This is what Big-O is actually measuring.',
      code: {
        js: 'let steps = 0;\nfor (let i = 0; i < 4; i++) {\n  for (let j = 0; j < 3; j++) steps++;\n}\nconsole.log(steps);',
        py: 'steps = 0\nfor i in range(4):\n    for j in range(3):\n        steps += 1\nprint(steps)'
      },
      ask: 'How many steps does this take?',
      options: { js: ['7', '12', '4'], py: ['7', '12', '4'] },
      answer: { js: 1, py: 1 },
      output: { js: '12', py: '12' },
      why: 'The inner loop runs 3 times for each of the 4 outer turns. Multiply them: 12. Double both and you get 4 times the work, which is why O(n x n) gets slow fast.',
      twin: {
        code: {
          js: 'let steps = 0;\nfor (let i = 0; i < 5; i++) {\n  for (let j = 0; j < 4; j++) steps++;\n}\nconsole.log(steps);',
          py: 'steps = 0\nfor i in range(5):\n    for j in range(4):\n        steps += 1\nprint(steps)'
        },
        options: { js: ['9', '20', '5'], py: ['9', '20', '5'] },
        answer: { js: 1, py: 1 },
        output: { js: '20', py: '20' },
        why: 'Five outer turns times four inner turns is 20. Add, do not add the loop counts together: multiply.'
      }
    },
    {
      t: 'mastery',
      title: 'Prove it',
      say: 'Three new problems. Use the container that fits, not the first one you think of.',
      tasks: [
        {
          prompt: 'Write {fn}(nums): return how many different values are in the list. A set does this in one pass.',
          fn: { js: 'countDistinct', py: 'count_distinct' },
          checks: [
            { expr: { js: 'countDistinct([1, 2, 3])', py: 'count_distinct([1, 2, 3])' }, expect: 3 },
            { expr: { js: 'countDistinct([4, 4, 4])', py: 'count_distinct([4, 4, 4])' }, expect: 1 },
            { expr: { js: 'countDistinct([])', py: 'count_distinct([])' }, expect: 0 },
            { expr: { js: 'countDistinct([2, 1, 2, 3, 1])', py: 'count_distinct([2, 1, 2, 3, 1])' }, expect: 3 }
          ],
          ref: {
            js: 'function countDistinct(nums) {\n  return new Set(nums).size;\n}',
            py: 'def count_distinct(nums):\n    return len(set(nums))'
          },
          hints: ['A set already drops the repeats, so its size is the answer.']
        },
        {
          prompt: 'Write {fn}(nums): nums holds whole numbers, unsorted, with repeats. Return the smallest number starting from 1 that is not in the list. With [3, 1, 2] the answer is 4; with [1, 1, 5] the answer is 2.',
          fn: { js: 'firstMissing', py: 'first_missing' },
          checks: [
            { expr: { js: 'firstMissing([3, 1, 2])', py: 'first_missing([3, 1, 2])' }, expect: 4 },
            { expr: { js: 'firstMissing([1, 1, 5])', py: 'first_missing([1, 1, 5])' }, expect: 2 },
            { expr: { js: 'firstMissing([])', py: 'first_missing([])' }, expect: 1 },
            { expr: { js: 'firstMissing([2, 3, 4])', py: 'first_missing([2, 3, 4])' }, expect: 1 },
            { expr: { js: 'firstMissing([1, 2, 3, 4])', py: 'first_missing([1, 2, 3, 4])' }, expect: 5 }
          ],
          ref: {
            js: 'function firstMissing(nums) {\n  const seen = new Set(nums);\n  let n = 1;\n  while (seen.has(n)) n++;\n  return n;\n}',
            py: 'def first_missing(nums):\n    seen = set(nums)\n    n = 1\n    while n in seen:\n        n += 1\n    return n'
          },
          hints: ['Put the numbers in a set, then count up from 1 while the set has them.']
        },
        {
          prompt: 'Write {fn}(items): return the items in reverse order. Use a stack: push them all on, then pop them off into a new list.',
          fn: { js: 'reverseWithStack', py: 'reverse_with_stack' },
          checks: [
            { expr: { js: "reverseWithStack(['a', 'b', 'c'])", py: 'reverse_with_stack(["a", "b", "c"])' }, expect: ['c', 'b', 'a'] },
            { expr: { js: 'reverseWithStack([])', py: 'reverse_with_stack([])' }, expect: [] },
            { expr: { js: 'reverseWithStack([7])', py: 'reverse_with_stack([7])' }, expect: [7] },
            { expr: { js: 'reverseWithStack([1, 2, 3, 4])', py: 'reverse_with_stack([1, 2, 3, 4])' }, expect: [4, 3, 2, 1] }
          ],
          ref: {
            js: 'function reverseWithStack(items) {\n  const stack = [...items];\n  const out = [];\n  while (stack.length > 0) out.push(stack.pop());\n  return out;\n}',
            py: 'def reverse_with_stack(items):\n    stack = list(items)\n    out = []\n    while stack:\n        out.append(stack.pop())\n    return out'
          },
          hints: ['Last in, first out: popping the whole stack gives you the reverse.']
        }
      ]
    }
  ],
  mastery: { pass: 2, of: 3 }
};
