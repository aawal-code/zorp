BEATS['funcs'] = {
  concept: 'Functions in depth',
  intro: 'Defaults, scope and closures: the three things that make functions feel alive.',
  beats: [
    {
      t: 'predict', title: 'A function that remembers',
      say: 'A function that builds a function: trace what the new one is holding.',
      code: {
        js: 'function makeAdder(n) {\n  return x => x + n;\n}\nconst addFive = makeAdder(5);\nconsole.log(addFive(3));',
        py: 'def make_adder(n):\n    return lambda x: x + n\n\nadd_five = make_adder(5)\nprint(add_five(3))'
      },
      ask: 'What does this print?',
      options: { js: ['3', '5', '8', '53'], py: ['3', '5', '8', '53'] },
      answer: { js: 2, py: 2 },
      output: { js: '8', py: '8' },
      why: 'The new function was built with n = 5 and keeps that 5 forever. Calling it with 3 gives 8.',
      twin: {
        code: {
          js: 'function tag(name = "guest") {\n  return "hi " + name;\n}\nconsole.log(tag());',
          py: 'def tag(name="guest"):\n    return "hi " + name\n\nprint(tag())'
        },
        options: { js: ['hi', 'hi guest', 'hi undefined', 'guest'], py: ['hi', 'hi guest', 'hi None', 'guest'] },
        answer: { js: 1, py: 1 },
        output: { js: 'hi guest', py: 'hi guest' },
        why: 'Nobody passed a name, so the default "guest" is used.'
      }
    },
    {
      t: 'poke', title: 'Nobody passed the bonus',
      say: 'One argument in, and the second one is missing. That is what defaults are for.',
      task: 'Called with one argument it prints NaN. Give the second parameter a default of 10 so a one-argument call prints 15, and passing 0 still prints 5.',
      start: {
        js: 'function withBonus(xp, bonus) {\n  return xp + bonus;\n}\nconsole.log(withBonus(5));',
        py: 'def with_bonus(xp, bonus):\n    return xp + bonus\n\nprint(with_bonus(5))'
      },
      goal: { js: '// goal: prints 15', py: '# goal: prints 15' },
      checks: [
        { out: '15' },
        { expr: { js: 'withBonus(5)', py: 'with_bonus(5)' }, expect: 15 },
        { expr: { js: 'withBonus(5, 0)', py: 'with_bonus(5, 0)' }, expect: 5 },
        { expr: { js: 'withBonus(0)', py: 'with_bonus(0)' }, expect: 10 },
        { expr: { js: 'withBonus(20, 3)', py: 'with_bonus(20, 3)' }, expect: 23 }
      ],
      ref: {
        js: 'function withBonus(xp, bonus = 10) {\n  return xp + bonus;\n}\nconsole.log(withBonus(5));',
        py: 'def with_bonus(xp, bonus=10):\n    return xp + bonus\n\nprint(with_bonus(5))'
      },
      coach: [
        { missing: { js: 'bonus = 10', py: 'bonus=10' }, line: 'last', say: 'the default goes in the parameter list', kind: 'hint' },
        { match: { js: 'return xp \\+ 10', py: 'return xp \\+ 10' }, line: 'match', say: 'that hard-codes 10, a passed bonus is ignored', kind: 'warn' },
        { match: { js: 'bonus = 10', py: 'bonus=10' }, line: 'match', say: 'good: 10 only when the caller is silent', kind: 'ok' }
      ]
    },
    {
      t: 'fix', title: 'The total resets',
      say: 'The counter forgets every number it has seen. One operator is wrong.',
      task: 'It should print 15: the total starts at 10, then adds 5.',
      broken: {
        js: 'function makeAccumulator(start) {\n  let total = start;\n  return n => {\n    total = n;\n    return total;\n  };\n}\nconst acc = makeAccumulator(10);\nconsole.log(acc(5));',
        py: 'def make_accumulator(start):\n    total = start\n    def add(n):\n        nonlocal total\n        total = n\n        return total\n    return add\n\nacc = make_accumulator(10)\nprint(acc(5))'
      },
      bugs: [
        {
          line: { js: 4, py: 5 },
          say: 'It replaces the total instead of adding to it.',
          fix: { js: '    total += n;', py: '        total += n' }
        }
      ],
      checks: [
        { out: '15' },
        { expr: { js: '(c => [c(5), c(5)])(makeAccumulator(10))', py: '(lambda c: [c(5), c(5)])(make_accumulator(10))' }, expect: [15, 20] },
        { expr: { js: 'makeAccumulator(0)(7)', py: 'make_accumulator(0)(7)' }, expect: 7 },
        { expr: { js: '(c => [c(1), c(1), c(1)])(makeAccumulator(0))', py: '(lambda c: [c(1), c(1), c(1)])(make_accumulator(0))' }, expect: [1, 2, 3] }
      ],
      ref: {
        js: 'function makeAccumulator(start) {\n  let total = start;\n  return n => {\n    total += n;\n    return total;\n  };\n}\nconst acc = makeAccumulator(10);\nconsole.log(acc(5));',
        py: 'def make_accumulator(start):\n    total = start\n    def add(n):\n        nonlocal total\n        total += n\n        return total\n    return add\n\nacc = make_accumulator(10)\nprint(acc(5))'
      },
      hints: [
        'Call it twice by hand: the second answer is 5 again, so the old total is gone.',
        'The inner function assigns total instead of adding to it.',
        'Use += so the total keeps what it had: total += n.'
      ]
    },
    {
      t: 'build', title: 'Build with functions',
      say: 'Return two values, use them, then build a function that remembers.',
      goal: 'Three steps: return the smallest and largest together, use that pair, then write a function that returns a function.',
      steps: [
        {
          say: 'Step 1: return both ends of a list as a list of two items.',
          add: { js: 'function minMax(nums) {\n  return [____, Math.max(...nums)];\n}', py: 'def min_max(nums):\n    return [____, max(nums)]' },
          checks: [
            { expr: { js: 'minMax([4, 9, 2])', py: 'min_max([4, 9, 2])' }, expect: [2, 9] },
            { expr: { js: 'minMax([7])', py: 'min_max([7])' }, expect: [7, 7] },
            { expr: { js: 'minMax([-3, -8, 0])', py: 'min_max([-3, -8, 0])' }, expect: [-8, 0] }
          ],
          ref: {
            js: 'function minMax(nums) {\n  return [Math.min(...nums), Math.max(...nums)];\n}',
            py: 'def min_max(nums):\n    return [min(nums), max(nums)]'
          },
          coach: [
            { missing: { js: 'Math\\.min', py: 'min\\(' }, line: 'last', say: 'the smallest has a matching function to Math.max', kind: 'hint' },
            { match: { js: '\\[0, ', py: '\\[0, ' }, line: 'match', say: '0 is a guess, use the real smallest', kind: 'warn' }
          ]
        },
        {
          say: 'Step 2: unpack the pair into two names and return the gap between them.',
          add: {
            js: 'function spread(nums) {\n  const [lo, hi] = minMax(nums);\n  ____\n}',
            py: 'def spread(nums):\n    lo, hi = min_max(nums)\n    ____'
          },
          checks: [
            { expr: { js: 'spread([4, 9, 2])', py: 'spread([4, 9, 2])' }, expect: 7 },
            { expr: { js: 'spread([5])', py: 'spread([5])' }, expect: 0 },
            { expr: { js: 'spread([-2, 3])', py: 'spread([-2, 3])' }, expect: 5 }
          ],
          ref: {
            js: 'function minMax(nums) {\n  return [Math.min(...nums), Math.max(...nums)];\n}\nfunction spread(nums) {\n  const [lo, hi] = minMax(nums);\n  return hi - lo;\n}',
            py: 'def min_max(nums):\n    return [min(nums), max(nums)]\n\ndef spread(nums):\n    lo, hi = min_max(nums)\n    return hi - lo'
          },
          coach: [
            { match: { js: 'return lo \\+ hi', py: 'return lo \\+ hi' }, line: 'match', say: 'a gap is the difference, not the sum', kind: 'warn' },
            { missing: { js: 'hi - lo', py: 'hi - lo' }, line: 'last', say: 'subtract the small one from the big one', kind: 'hint' }
          ]
        },
        {
          say: 'Step 3: return a function that adds n to whatever it is given.',
          add: {
            js: 'function makeAdder(n) {\n  ____\n}',
            py: 'def make_adder(n):\n    ____'
          },
          checks: [
            { expr: { js: 'makeAdder(10)(5)', py: 'make_adder(10)(5)' }, expect: 15 },
            { expr: { js: 'makeAdder(0)(7)', py: 'make_adder(0)(7)' }, expect: 7 },
            { expr: { js: 'makeAdder(-2)(2)', py: 'make_adder(-2)(2)' }, expect: 0 }
          ],
          ref: {
            js: 'function minMax(nums) {\n  return [Math.min(...nums), Math.max(...nums)];\n}\nfunction spread(nums) {\n  const [lo, hi] = minMax(nums);\n  return hi - lo;\n}\nfunction makeAdder(n) {\n  return x => x + n;\n}',
            py: 'def min_max(nums):\n    return [min(nums), max(nums)]\n\ndef spread(nums):\n    lo, hi = min_max(nums)\n    return hi - lo\n\ndef make_adder(n):\n    return lambda x: x + n'
          },
          coach: [
            { match: { js: 'return x \\+ n;', py: 'return x \\+ n$' }, line: 'match', say: 'that runs x now, but x does not exist yet', kind: 'warn' },
            { missing: { js: '=>', py: 'lambda' }, line: 'last', say: 'return a function, not a number', kind: 'hint' },
            { match: { js: '=> x \\+ n', py: 'lambda x: x \\+ n' }, line: 'match', say: 'right, the returned function remembers n', kind: 'ok' }
          ]
        }
      ]
    },
    {
      t: 'predict', title: 'Where names live',
      say: 'total is made inside the function. Ask yourself where it exists.',
      code: {
        js: 'function add(a, b) {\n  const total = a + b;\n  return total;\n}\ntry {\n  console.log(total);\n} catch (e) {\n  console.log("not visible");\n}',
        py: 'def add(a, b):\n    total = a + b\n    return total\ntry:\n    print(total)\nexcept NameError:\n    print("not visible")'
      },
      ask: 'What does this print?',
      options: { js: ['5', 'not visible', 'undefined', '0'], py: ['5', 'not visible', 'None', '0'] },
      answer: { js: 1, py: 1 },
      output: { js: 'not visible', py: 'not visible' },
      why: 'A name made inside a function lives only inside it. Outside code never sees total, so the fallback line runs.',
      twin: {
        code: {
          js: 'function counter() {\n  let n = 0;\n  return () => ++n;\n}\nconst c = counter();\nc();\nconsole.log(c());',
          py: 'def counter():\n    n = 0\n    def step():\n        nonlocal n\n        n += 1\n        return n\n    return step\n\nc = counter()\nc()\nprint(c())'
        },
        options: { js: ['0', '1', '2', '3'], py: ['0', '1', '2', '3'] },
        answer: { js: 2, py: 2 },
        output: { js: '2', py: '2' },
        why: 'n is out of reach for you but not for the inner function. It survives between calls, so the second call gives 2.'
      }
    },
    {
      t: 'mastery', title: 'Mastery: function problems',
      say: 'Three new problems about defaults, returns and remembering.',
      tasks: [
        {
          prompt: 'Write {fn}(n) that returns a new function. That function takes a number and multiplies it by n.',
          fn: { js: 'makeMultiplier', py: 'make_multiplier' },
          checks: [
            { expr: { js: 'makeMultiplier(3)(4)', py: 'make_multiplier(3)(4)' }, expect: 12 },
            { expr: { js: 'makeMultiplier(2)(0)', py: 'make_multiplier(2)(0)' }, expect: 0 },
            { expr: { js: 'makeMultiplier(10)(-1)', py: 'make_multiplier(10)(-1)' }, expect: -10 },
            { expr: { js: 'makeMultiplier(1)(7)', py: 'make_multiplier(1)(7)' }, expect: 7 }
          ],
          ref: {
            js: 'function makeMultiplier(n) {\n  return x => x * n;\n}',
            py: 'def make_multiplier(n):\n    return lambda x: x * n'
          },
          hints: ['Same shape as makeAdder, with times instead of plus.']
        },
        {
          prompt: 'Write {fn}(f, x) that applies the function f to x twice and returns the result. So with a function that adds 1, and x = 0, you return 2.',
          fn: { js: 'applyTwice', py: 'apply_twice' },
          checks: [
            { expr: { js: 'applyTwice(x => x + 1, 0)', py: 'apply_twice(lambda x: x + 1, 0)' }, expect: 2 },
            { expr: { js: 'applyTwice(x => x * 2, 3)', py: 'apply_twice(lambda x: x * 2, 3)' }, expect: 12 },
            { expr: { js: 'applyTwice(x => x, 5)', py: 'apply_twice(lambda x: x, 5)' }, expect: 5 },
            { expr: { js: 'applyTwice(x => x - 1, 1)', py: 'apply_twice(lambda x: x - 1, 1)' }, expect: -1 }
          ],
          ref: {
            js: 'function applyTwice(f, x) {\n  return f(f(x));\n}',
            py: 'def apply_twice(f, x):\n    return f(f(x))'
          },
          hints: ['Call f on x, then call f on that answer.']
        },
        {
          prompt: 'Write {fn}() that returns a function. Each call of that function returns "call 1", then "call 2", then "call 3". Two separate loggers must count separately, both starting at 1.',
          fn: { js: 'makeLogger', py: 'make_logger' },
          checks: [
            { expr: { js: '(() => { const f = makeLogger(); return [f(), f(), f()]; })()', py: '(lambda f: [f(), f(), f()])(make_logger())' }, expect: ['call 1', 'call 2', 'call 3'] },
            { expr: { js: '(() => { const a = makeLogger(); a(); const b = makeLogger(); return b(); })()', py: '(lambda a: (a(), (lambda b: b())(make_logger()))[1])(make_logger())' }, expect: 'call 1' },
            { expr: { js: 'makeLogger()()', py: 'make_logger()()' }, expect: 'call 1' },
            { expr: { js: '(() => { const f = makeLogger(); f(); f(); return f(); })()', py: '(lambda f: (f(), f(), f())[2])(make_logger())' }, expect: 'call 3' }
          ],
          ref: {
            js: 'function makeLogger() {\n  let n = 0;\n  return () => {\n    n++;\n    return "call " + n;\n  };\n}',
            py: 'def make_logger():\n    n = 0\n    def log():\n        nonlocal n\n        n += 1\n        return "call " + str(n)\n    return log'
          },
          hints: ['Keep a counter outside the inner function and add one on every call.']
        }
      ]
    }
  ],
  mastery: { pass: 2, of: 3 }
};
