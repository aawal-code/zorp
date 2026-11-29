// loops: for, while, accumulators, if inside a loop. JavaScript and Python in one file.
BEATS['loops'] = {
  concept: 'Loops',
  intro: 'Loops do the boring repetition, so you write the step once and it runs a thousand times.',
  beats: [
    {
      t: 'predict',
      title: 'A running total',
      say: 'total starts at 0 and grows. Follow it round by round.',
      code: {
        js: 'let total = 0;\nfor (let i = 1; i <= 4; i++) {\n  total += i;\n}\nconsole.log(total);',
        py: 'total = 0\nfor i in range(1, 5):\n    total += i\nprint(total)'
      },
      ask: 'What does this print?',
      options: { js: ['10', '4', '6', 'error'], py: ['10', '4', '6', 'error'] },
      answer: { js: 0, py: 0 },
      output: { js: '10', py: '10' },
      why: 'The loop runs with i as 1, 2, 3, then 4. total keeps the running sum: 1, then 3, then 6, then 10. Python range(1, 5) stops before 5, which is the same as i <= 4.',
      twin: {
        code: {
          js: 'let total = 0;\nfor (let i = 1; i <= 3; i++) {\n  total += i;\n}\nconsole.log(total);',
          py: 'total = 0\nfor i in range(1, 4):\n    total += i\nprint(total)'
        },
        options: { js: ['6', '10', '3', 'error'], py: ['6', '10', '3', 'error'] },
        answer: { js: 0, py: 0 },
        output: { js: '6', py: '6' },
        why: 'Now the rounds are 1, 2, 3 and they add to 6. One fewer round, 4 less.'
      }
    },
    {
      t: 'poke',
      title: 'Off by one',
      say: 'The loop stops one number too early. That is the most common bug in code.',
      task: 'It prints 10 but should print 15. Change the loop so 5 is included.',
      start: {
        js: 'let total = 0;\nfor (let i = 1; i < 5; i++) {\n  total += i;\n}\nconsole.log(total);',
        py: 'total = 0\nfor i in range(1, 5):\n    total += i\nprint(total)'
      },
      goal: { js: '// goal: 15', py: '# goal: 15' },
      checks: [{ out: '15' }],
      ref: {
        js: 'let total = 0;\nfor (let i = 1; i <= 5; i++) {\n  total += i;\n}\nconsole.log(total);',
        py: 'total = 0\nfor i in range(1, 6):\n    total += i\nprint(total)'
      },
      coach: [
        { match: { js: 'i < 5', py: 'range\\(1, 5\\)' }, line: 'match', say: '5 is still left out of the loop', kind: 'hint' },
        { match: { js: 'i <= 4|i < 4', py: 'range\\(1, 4\\)' }, line: 'match', say: 'that is fewer rounds, not more', kind: 'warn' },
        { match: { js: 'i <= 5', py: 'range\\(1, 6\\)' }, line: 'match', say: 'that adds 5, total becomes 15', kind: 'ok' }
      ]
    },
    {
      t: 'fix',
      title: 'The total resets',
      say: 'A total is only a total if it keeps what the earlier rounds added.',
      task: 'sumTo(4) should be 10 and it says 4. The running total is being replaced every round.',
      broken: {
        js: 'function sumTo(n) {\n  let total = 0;\n  for (let i = 1; i <= n; i++) {\n    total = i;\n  }\n  return total;\n}\nconsole.log(sumTo(4));',
        py: 'def sum_to(n):\n    total = 0\n    for i in range(1, n + 1):\n        total = i\n    return total\n\nprint(sum_to(4))'
      },
      bugs: [
        {
          line: { js: 4, py: 4 },
          say: 'total is set to i every round, so only the last value survives',
          fix: { js: '    total += i;', py: '        total += i' }
        }
      ],
      checks: [
        { out: '10' },
        { expr: { js: 'sumTo(3)', py: 'sum_to(3)' }, expect: 6 },
        { expr: { js: 'sumTo(1)', py: 'sum_to(1)' }, expect: 1 },
        { expr: { js: 'sumTo(0)', py: 'sum_to(0)' }, expect: 0 }
      ],
      ref: {
        js: 'function sumTo(n) {\n  let total = 0;\n  for (let i = 1; i <= n; i++) {\n    total += i;\n  }\n  return total;\n}\nconsole.log(sumTo(4));',
        py: 'def sum_to(n):\n    total = 0\n    for i in range(1, n + 1):\n        total += i\n    return total\n\nprint(sum_to(4))'
      },
      hints: [
        'Look at line 4. Every round throws away what came before.',
        'Adding keeps the old value, assigning throws it away.',
        'Write total += i; on line 4.'
      ]
    },
    {
      t: 'build',
      title: 'A line of stars',
      say: 'Build the line one character per round, then print two bars with it.',
      goal: 'bar(n, ch) builds a line of n characters with a loop, and the program prints a bar of stars and a bar of equals signs.',
      steps: [
        {
          say: 'Inside the loop, grow the line by one character each round.',
          add: {
            js: 'function bar(n, ch) {\n  let line = "";\n  for (let i = 0; i < n; i++) {\n    ____\n  }\n  return line;\n}',
            py: 'def bar(n, ch):\n    line = ""\n    for i in range(n):\n        ____\n    return line'
          },
          checks: [
            { expr: { js: 'bar(3, "*")', py: 'bar(3, "*")' }, expect: '***' },
            { expr: { js: 'bar(1, "*")', py: 'bar(1, "*")' }, expect: '*' }
          ],
          ref: {
            js: 'function bar(n, ch) {\n  let line = "";\n  for (let i = 0; i < n; i++) {\n    line = line + ch;\n  }\n  return line;\n}',
            py: 'def bar(n, ch):\n    line = ""\n    for i in range(n):\n        line = line + ch\n    return line'
          },
          coach: [
            { missing: { js: 'line = line \\+ ch', py: 'line = line \\+ ch' }, line: 'last', say: 'add ch onto line every round', kind: 'hint' },
            { match: { js: 'line = ch', py: 'line = ch' }, line: 'match', say: 'that replaces the line instead of growing it', kind: 'warn' }
          ]
        },
        {
          say: 'Call it from outside the function and print the result.',
          add: {
            js: 'function bar(n, ch) {\n  let line = "";\n  for (let i = 0; i < n; i++) {\n    line = line + ch;\n  }\n  return line;\n}\n\nconsole.log(bar(4, "*"));',
            py: 'def bar(n, ch):\n    line = ""\n    for i in range(n):\n        line = line + ch\n    return line\n\nprint(bar(4, "*"))'
          },
          checks: [
            { out: '****' },
            { expr: { js: 'bar(3, "-")', py: 'bar(3, "-")' }, expect: '---' }
          ],
          ref: {
            js: 'function bar(n, ch) {\n  let line = "";\n  for (let i = 0; i < n; i++) {\n    line = line + ch;\n  }\n  return line;\n}\n\nconsole.log(bar(4, "*"));',
            py: 'def bar(n, ch):\n    line = ""\n    for i in range(n):\n        line = line + ch\n    return line\n\nprint(bar(4, "*"))'
          },
          coach: [
            { missing: { js: 'console\\.log', py: 'print' }, line: 'last', say: 'the function returns the line, nothing prints it yet', kind: 'hint' },
            { match: { js: 'bar\\(\\)', py: 'bar\\(\\)' }, line: 'match', say: 'it needs a length and a character', kind: 'hint' }
          ]
        },
        {
          say: 'Print a second bar with a different character, on its own line.',
          add: {
            js: 'function bar(n, ch) {\n  let line = "";\n  for (let i = 0; i < n; i++) {\n    line = line + ch;\n  }\n  return line;\n}\n\nconsole.log(bar(4, "*"));\nconsole.log(____);',
            py: 'def bar(n, ch):\n    line = ""\n    for i in range(n):\n        line = line + ch\n    return line\n\nprint(bar(4, "*"))\nprint(____)'
          },
          checks: [
            { out: '****\n===' },
            { expr: { js: 'bar(0, "*")', py: 'bar(0, "*")' }, expect: '' }
          ],
          ref: {
            js: 'function bar(n, ch) {\n  let line = "";\n  for (let i = 0; i < n; i++) {\n    line = line + ch;\n  }\n  return line;\n}\n\nconsole.log(bar(4, "*"));\nconsole.log(bar(3, "="));',
            py: 'def bar(n, ch):\n    line = ""\n    for i in range(n):\n        line = line + ch\n    return line\n\nprint(bar(4, "*"))\nprint(bar(3, "="))'
          },
          coach: [
            { missing: { js: 'bar\\(3, "="\\)', py: 'bar\\(3, "="\\)' }, line: 'last', say: 'the second bar is three equals signs', kind: 'hint' },
            { match: { js: 'bar\\(3, "\\*"\\)|bar\\(4, "="\\)', py: 'bar\\(3, "\\*"\\)|bar\\(4, "="\\)' }, line: 'match', say: 'check the length and the character', kind: 'warn' }
          ]
        }
      ]
    },
    {
      t: 'predict',
      title: 'Halving until 1',
      say: 'A while loop keeps going while its question is true. Count the rounds.',
      code: {
        js: 'let n = 20;\nlet steps = 0;\nwhile (n > 1) {\n  n = Math.floor(n / 2);\n  steps++;\n}\nconsole.log(steps);',
        py: 'n = 20\nsteps = 0\nwhile n > 1:\n    n = n // 2\n    steps += 1\nprint(steps)'
      },
      ask: 'What does this print?',
      options: { js: ['4', '5', '3', 'error'], py: ['4', '5', '3', 'error'] },
      answer: { js: 0, py: 0 },
      output: { js: '4', py: '4' },
      why: 'Halving 20 gives 10, then 5, then 2, then 1. The loop stops once n is 1, so that is 4 rounds. Halving is why finding one item among a thousand takes only 10 steps.',
      twin: {
        code: {
          js: 'let n = 8;\nlet steps = 0;\nwhile (n > 1) {\n  n = Math.floor(n / 2);\n  steps++;\n}\nconsole.log(steps);',
          py: 'n = 8\nsteps = 0\nwhile n > 1:\n    n = n // 2\n    steps += 1\nprint(steps)'
        },
        options: { js: ['3', '4', '2', 'error'], py: ['3', '4', '2', 'error'] },
        answer: { js: 0, py: 0 },
        output: { js: '3', py: '3' },
        why: '8 becomes 4, then 2, then 1. Three rounds, and the loop stops.'
      }
    },
    {
      t: 'mastery',
      title: 'Mastery: three loop builds',
      say: 'Three functions, each one a loop you write from nothing.',
      tasks: [
        {
          prompt: 'Write {fn}(n) that returns 1 * 2 * 3 ... * n. For 0 it returns 1.',
          fn: { js: 'factorial', py: 'factorial' },
          checks: [
            { expr: { js: 'factorial(0)', py: 'factorial(0)' }, expect: 1 },
            { expr: { js: 'factorial(1)', py: 'factorial(1)' }, expect: 1 },
            { expr: { js: 'factorial(4)', py: 'factorial(4)' }, expect: 24 },
            { expr: { js: 'factorial(5)', py: 'factorial(5)' }, expect: 120 },
            { expr: { js: 'factorial(6)', py: 'factorial(6)' }, expect: 720 }
          ],
          ref: {
            js: 'function factorial(n) {\n  let total = 1;\n  for (let i = 2; i <= n; i++) {\n    total *= i;\n  }\n  return total;\n}',
            py: 'def factorial(n):\n    total = 1\n    for i in range(2, n + 1):\n        total *= i\n    return total'
          },
          hints: ['A product starts at 1, not 0. Multiplying by 0 loses everything.']
        },
        {
          prompt: 'Write {fn}(base, exp) that returns base multiplied by itself exp times, using a loop. power(5, 0) is 1.',
          fn: { js: 'power', py: 'power' },
          checks: [
            { expr: { js: 'power(2, 3)', py: 'power(2, 3)' }, expect: 8 },
            { expr: { js: 'power(5, 0)', py: 'power(5, 0)' }, expect: 1 },
            { expr: { js: 'power(3, 2)', py: 'power(3, 2)' }, expect: 9 },
            { expr: { js: 'power(10, 2)', py: 'power(10, 2)' }, expect: 100 },
            { expr: { js: 'power(1, 99)', py: 'power(1, 99)' }, expect: 1 }
          ],
          ref: {
            js: 'function power(base, exp) {\n  let out = 1;\n  for (let i = 0; i < exp; i++) {\n    out *= base;\n  }\n  return out;\n}',
            py: 'def power(base, exp):\n    out = 1\n    for i in range(exp):\n        out *= base\n    return out'
          },
          hints: ['Multiply the answer by base once per round, and let zero rounds leave 1.']
        },
        {
          prompt: 'Write {fn}(n) that counts the odd numbers from 1 up to n.',
          fn: { js: 'oddCount', py: 'odd_count' },
          checks: [
            { expr: { js: 'oddCount(0)', py: 'odd_count(0)' }, expect: 0 },
            { expr: { js: 'oddCount(1)', py: 'odd_count(1)' }, expect: 1 },
            { expr: { js: 'oddCount(2)', py: 'odd_count(2)' }, expect: 1 },
            { expr: { js: 'oddCount(5)', py: 'odd_count(5)' }, expect: 3 },
            { expr: { js: 'oddCount(10)', py: 'odd_count(10)' }, expect: 5 }
          ],
          ref: {
            js: 'function oddCount(n) {\n  let count = 0;\n  for (let i = 1; i <= n; i++) {\n    if (i % 2 === 1) count++;\n  }\n  return count;\n}',
            py: 'def odd_count(n):\n    count = 0\n    for i in range(1, n + 1):\n        if i % 2 == 1:\n            count += 1\n    return count'
          },
          hints: ['An if inside the loop, counting only the odd ones.']
        }
      ]
    }
  ],
  mastery: { pass: 2, of: 3 }
};
