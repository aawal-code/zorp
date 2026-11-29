// decide: booleans, if / else, the remainder operator, order of branches. JavaScript and Python in one file.
BEATS['decide'] = {
  concept: 'Decisions',
  intro: 'Comparisons answer yes or no, and if picks which code runs. The order of the questions decides everything.',
  beats: [
    {
      t: 'predict',
      title: 'A question, not a number',
      say: 'The remainder operator is the doorway to even and odd.',
      code: {
        js: 'let n = 7;\nconsole.log(n % 2 === 0);',
        py: 'n = 7\nprint(n % 2 == 0)'
      },
      ask: 'What does this print?',
      options: { js: ['false', 'true', '1', '0'], py: ['False', 'True', '1', '0'] },
      answer: { js: 0, py: 0 },
      output: { js: 'false', py: 'False' },
      why: '7 % 2 leaves 1, and 1 === 0 is false. A comparison always answers true or false, never the leftover number itself.',
      twin: {
        code: { js: 'let n = 10;\nconsole.log(n % 2 === 0);', py: 'n = 10\nprint(n % 2 == 0)' },
        options: { js: ['true', 'false', '0', '10'], py: ['True', 'False', '0', '10'] },
        answer: { js: 0, py: 0 },
        output: { js: 'true', py: 'True' },
        why: '10 % 2 leaves 0, and 0 === 0 is true. That is what makes a number even.'
      }
    },
    {
      t: 'poke',
      title: 'Pick the other branch',
      say: 'Only one branch can run. Move the run onto the other one.',
      task: 'It prints mild. Change one number so it prints hot.',
      start: {
        js: 'let temp = 30;\nif (temp > 40) {\n  console.log("hot");\n} else {\n  console.log("mild");\n}',
        py: 'temp = 30\nif temp > 40:\n    print("hot")\nelse:\n    print("mild")'
      },
      goal: { js: '// goal: hot', py: '# goal: hot' },
      checks: [{ out: 'hot' }],
      ref: {
        js: 'let temp = 45;\nif (temp > 40) {\n  console.log("hot");\n} else {\n  console.log("mild");\n}',
        py: 'temp = 45\nif temp > 40:\n    print("hot")\nelse:\n    print("mild")'
      },
      coach: [
        { match: { js: 'temp = 30', py: 'temp = 30' }, line: 'match', say: '30 is not above 40, so else still wins', kind: 'hint' },
        { match: { js: 'temp = 40;', py: 'temp = 40\\b' }, line: 'match', say: '40 is not above 40, go one higher', kind: 'warn' },
        { missing: { js: 'temp = 4[1-9]|temp = [5-9][0-9]|temp = \\d{3}', py: 'temp = 4[1-9]|temp = [5-9][0-9]|temp = \\d{3}' }, line: 'last', say: 'any number over 40 turns the branch', kind: 'hint' }
      ]
    },
    {
      t: 'fix',
      title: 'Both sides true',
      say: 'and needs both sides. or needs one. This one uses the wrong one.',
      task: 'inRange(50, 1, 10) should be false and it says true. One operator is wrong.',
      broken: {
        js: 'function inRange(n, lo, hi) {\n  return n >= lo || n <= hi;\n}\nconsole.log(inRange(50, 1, 10));',
        py: 'def in_range(n, lo, hi):\n    return n >= lo or n <= hi\n\nprint(in_range(50, 1, 10))'
      },
      bugs: [
        {
          line: { js: 2, py: 2 },
          say: 'or is true when either side is true, so nearly every number passes',
          fix: { js: '  return n >= lo && n <= hi;', py: '    return n >= lo and n <= hi' }
        }
      ],
      checks: [
        { expr: { js: 'inRange(50, 1, 10)', py: 'in_range(50, 1, 10)' }, expect: false },
        { expr: { js: 'inRange(5, 1, 10)', py: 'in_range(5, 1, 10)' }, expect: true },
        { expr: { js: 'inRange(0, 1, 10)', py: 'in_range(0, 1, 10)' }, expect: false },
        { expr: { js: 'inRange(1, 1, 10)', py: 'in_range(1, 1, 10)' }, expect: true },
        { expr: { js: 'inRange(10, 1, 10)', py: 'in_range(10, 1, 10)' }, expect: true }
      ],
      ref: {
        js: 'function inRange(n, lo, hi) {\n  return n >= lo && n <= hi;\n}\nconsole.log(inRange(50, 1, 10));',
        py: 'def in_range(n, lo, hi):\n    return n >= lo and n <= hi\n\nprint(in_range(50, 1, 10))'
      },
      hints: [
        'Read the question out loud: at least lo, or at most hi.',
        '50 is at most hi and that alone is not enough.',
        'Replace or with and (JS: &&).'
      ]
    },
    {
      t: 'build',
      title: 'Grade the score',
      say: 'Three steps, one branch at a time. The first true branch wins and stops.',
      goal: 'grade(score) returning A from 90, B from 70, C for the rest, then printed for three scores.',
      steps: [
        {
          say: 'Start with the top branch only.',
          add: {
            js: 'function grade(score) {\n  if (score >= 90) return ____;\n  return "?";\n}',
            py: 'def grade(score):\n    if score >= 90: return ____\n    return "?"'
          },
          checks: [
            { expr: { js: 'grade(95)', py: 'grade(95)' }, expect: 'A' },
            { expr: { js: 'grade(100)', py: 'grade(100)' }, expect: 'A' }
          ],
          ref: {
            js: 'function grade(score) {\n  if (score >= 90) return "A";\n  return "?";\n}',
            py: 'def grade(score):\n    if score >= 90: return "A"\n    return "?"'
          },
          coach: [
            { missing: { js: '"A"', py: '"A"' }, line: 'last', say: 'the branch returns text, so A needs quotes', kind: 'hint' },
            { match: { js: 'score > 90', py: 'score > 90' }, line: 'match', say: '90 itself should still be an A', kind: 'warn' }
          ]
        },
        {
          say: 'Add the middle branch. Keep the top one first.',
          add: {
            js: 'function grade(score) {\n  if (score >= 90) return "A";\n  if (score >= ____) return "B";\n  return "?";\n}',
            py: 'def grade(score):\n    if score >= 90: return "A"\n    if score >= ____: return "B"\n    return "?"'
          },
          checks: [
            { expr: { js: 'grade(95)', py: 'grade(95)' }, expect: 'A' },
            { expr: { js: 'grade(75)', py: 'grade(75)' }, expect: 'B' },
            { expr: { js: 'grade(69)', py: 'grade(69)' }, expect: '?' }
          ],
          ref: {
            js: 'function grade(score) {\n  if (score >= 90) return "A";\n  if (score >= 70) return "B";\n  return "?";\n}',
            py: 'def grade(score):\n    if score >= 90: return "A"\n    if score >= 70: return "B"\n    return "?"'
          },
          coach: [
            { match: { js: 'score >= 75|score > 70', py: 'score >= 75|score > 70' }, line: 'match', say: 'B starts at exactly 70', kind: 'warn' },
            { missing: { js: '"B"', py: '"B"' }, line: 'last', say: 'the new branch needs its letter', kind: 'hint' }
          ]
        },
        {
          say: 'Close it with C and print three scores in one line.',
          add: {
            js: 'function grade(score) {\n  if (score >= 90) return "A";\n  if (score >= 70) return "B";\n  ____\n}\nconsole.log(grade(95) + grade(75) + grade(40));',
            py: 'def grade(score):\n    if score >= 90: return "A"\n    if score >= 70: return "B"\n    ____\n\nprint(grade(95) + grade(75) + grade(40))'
          },
          checks: [
            { expr: { js: 'grade(40)', py: 'grade(40)' }, expect: 'C' },
            { expr: { js: 'grade(0)', py: 'grade(0)' }, expect: 'C' },
            { out: 'ABC' }
          ],
          ref: {
            js: 'function grade(score) {\n  if (score >= 90) return "A";\n  if (score >= 70) return "B";\n  return "C";\n}\nconsole.log(grade(95) + grade(75) + grade(40));',
            py: 'def grade(score):\n    if score >= 90: return "A"\n    if score >= 70: return "B"\n    return "C"\n\nprint(grade(95) + grade(75) + grade(40))'
          },
          coach: [
            { match: { js: 'return "\\?"', py: 'return "\\?"' }, line: 'match', say: 'the ? branch is the C branch', kind: 'hint' },
            { missing: { js: 'console\\.log', py: 'print' }, line: 'last', say: 'nothing is printed yet', kind: 'hint' },
            { match: { js: 'log\\(grade\\(95\\) \\+ grade\\(75\\) \\+ grade\\(40\\)\\)', py: 'print\\(grade\\(95\\) \\+ grade\\(75\\) \\+ grade\\(40\\)\\)' }, line: 'match', say: 'three letters glued into one line', kind: 'ok' }
          ]
        }
      ]
    },
    {
      t: 'predict',
      title: 'The first true branch wins',
      say: 'Two branches would both be true here. One of them never gets a turn.',
      code: {
        js: 'let n = 15;\nif (n % 3 === 0) {\n  console.log("Fizz");\n} else if (n % 15 === 0) {\n  console.log("FizzBuzz");\n} else {\n  console.log(n);\n}',
        py: 'n = 15\nif n % 3 == 0:\n    print("Fizz")\nelif n % 15 == 0:\n    print("FizzBuzz")\nelse:\n    print(n)'
      },
      ask: 'What does this print?',
      options: { js: ['Fizz', 'FizzBuzz', '15', 'nothing'], py: ['Fizz', 'FizzBuzz', '15', 'nothing'] },
      answer: { js: 0, py: 0 },
      output: { js: 'Fizz', py: 'Fizz' },
      why: '15 is a multiple of 3 as well as of 15. The first true branch runs and the chain stops, so the 15 test never happens. The strictest test has to come first.',
      twin: {
        code: {
          js: 'let n = 30;\nif (n % 5 === 0) {\n  console.log("Buzz");\n} else if (n % 15 === 0) {\n  console.log("FizzBuzz");\n}',
          py: 'n = 30\nif n % 5 == 0:\n    print("Buzz")\nelif n % 15 == 0:\n    print("FizzBuzz")'
        },
        options: { js: ['Buzz', 'FizzBuzz', '30', 'nothing'], py: ['Buzz', 'FizzBuzz', '30', 'nothing'] },
        answer: { js: 0, py: 0 },
        output: { js: 'Buzz', py: 'Buzz' },
        why: '30 passes the 5 test first, so the 15 test is never reached. Swap the two questions and the answer changes.'
      }
    },
    {
      t: 'mastery',
      title: 'Mastery: three decisions',
      say: 'Three functions. Think about the order before you type.',
      tasks: [
        {
          prompt: 'Write {fn}(age) that returns true for ages 13 to 19 and false for anything else.',
          fn: { js: 'isTeen', py: 'is_teen' },
          checks: [
            { expr: { js: 'isTeen(13)', py: 'is_teen(13)' }, expect: true },
            { expr: { js: 'isTeen(19)', py: 'is_teen(19)' }, expect: true },
            { expr: { js: 'isTeen(12)', py: 'is_teen(12)' }, expect: false },
            { expr: { js: 'isTeen(20)', py: 'is_teen(20)' }, expect: false },
            { expr: { js: 'isTeen(0)', py: 'is_teen(0)' }, expect: false }
          ],
          ref: {
            js: 'function isTeen(age) {\n  return age >= 13 && age <= 19;\n}',
            py: 'def is_teen(age):\n    return 13 <= age <= 19'
          },
          hints: ['Two comparisons, both have to be true at once.']
        },
        {
          prompt: 'Write {fn}(a, b, c) that returns the biggest of the three numbers.',
          fn: { js: 'biggest', py: 'biggest' },
          checks: [
            { expr: { js: 'biggest(1, 2, 3)', py: 'biggest(1, 2, 3)' }, expect: 3 },
            { expr: { js: 'biggest(9, 2, 3)', py: 'biggest(9, 2, 3)' }, expect: 9 },
            { expr: { js: 'biggest(1, 9, 3)', py: 'biggest(1, 9, 3)' }, expect: 9 },
            { expr: { js: 'biggest(-1, -2, -3)', py: 'biggest(-1, -2, -3)' }, expect: -1 },
            { expr: { js: 'biggest(5, 5, 5)', py: 'biggest(5, 5, 5)' }, expect: 5 }
          ],
          ref: {
            js: 'function biggest(a, b, c) {\n  if (a >= b && a >= c) return a;\n  if (b >= c) return b;\n  return c;\n}',
            py: 'def biggest(a, b, c):\n    if a >= b and a >= c: return a\n    if b >= c: return b\n    return c'
          },
          hints: ['Settle a against b, then the winner against c.']
        },
        {
          prompt: 'Write {fn}(age) for a cinema: under 6 is free, 6 to 17 is child, 18 and up is adult.',
          fn: { js: 'ticket', py: 'ticket' },
          checks: [
            { expr: { js: 'ticket(3)', py: 'ticket(3)' }, expect: 'free' },
            { expr: { js: 'ticket(6)', py: 'ticket(6)' }, expect: 'child' },
            { expr: { js: 'ticket(17)', py: 'ticket(17)' }, expect: 'child' },
            { expr: { js: 'ticket(18)', py: 'ticket(18)' }, expect: 'adult' },
            { expr: { js: 'ticket(70)', py: 'ticket(70)' }, expect: 'adult' }
          ],
          ref: {
            js: 'function ticket(age) {\n  if (age < 6) return "free";\n  if (age < 18) return "child";\n  return "adult";\n}',
            py: 'def ticket(age):\n    if age < 6: return "free"\n    if age < 18: return "child"\n    return "adult"'
          },
          hints: ['Three ranges, three returns. After the first two fail, the rest is adult.']
        }
      ]
    }
  ],
  mastery: { pass: 2, of: 3 }
};
