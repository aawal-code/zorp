BEATS['boss'] = {
  concept: 'Boss: Bracket Breaker',
  intro: 'Check that every bracket in a line of code closes in the right order, using a stack.',
  beats: [
    {
      t: 'predict', title: 'Last in, first out',
      say: 'A stack only lets you touch the top. Watch what pop hands back.',
      code: {
        js: 'const stack = [];\nstack.push("a");\nstack.push("b");\nconsole.log(stack.pop(), stack.length);',
        py: 'stack = []\nstack.append("a")\nstack.append("b")\nprint(stack.pop(), len(stack))'
      },
      ask: 'What does this print?',
      options: { js: ['a 1', 'b 1', 'b 2', 'a 2'], py: ['a 1', 'b 1', 'b 2', 'a 2'] },
      answer: { js: 1, py: 1 },
      output: { js: 'b 1', py: 'b 1' },
      why: 'pop takes the newest item, so "b" comes off first and only "a" is left. That is what makes a stack perfect for brackets.',
      twin: {
        code: {
          js: 'const s = [];\ns.push(1);\ns.push(2);\ns.push(3);\ns.pop();\nconsole.log(s.pop());',
          py: 's = []\ns.append(1)\ns.append(2)\ns.append(3)\ns.pop()\nprint(s.pop())'
        },
        options: { js: ['1', '2', '3', '0'], py: ['1', '2', '3', '0'] },
        answer: { js: 1, py: 1 },
        output: { js: '2', py: '2' },
        why: 'The first pop throws away 3, so the second pop gives 2.'
      }
    },
    {
      t: 'poke', title: 'It never checks the match',
      say: 'This checker pops on every closer without looking at what came off.',
      task: 'It calls "(]" balanced. Make it print not balanced, and keep "()" balanced.',
      start: {
        js: 'function ok(s) {\n  const stack = [];\n  const pairs = { "(": ")", "[": "]", "{": "}" };\n  for (const ch of s) {\n    if (pairs[ch]) stack.push(ch);\n    else if (stack.length > 0) stack.pop();\n  }\n  return stack.length === 0;\n}\nconsole.log(ok("(]") ? "balanced" : "not balanced");',
        py: 'def ok(s):\n    stack = []\n    pairs = {"(": ")", "[": "]", "{": "}"}\n    for ch in s:\n        if ch in pairs:\n            stack.append(ch)\n        elif len(stack) > 0:\n            stack.pop()\n    return len(stack) == 0\n\nprint("balanced" if ok("(]") else "not balanced")'
      },
      goal: { js: '// goal: prints not balanced', py: '# goal: prints not balanced' },
      checks: [
        { out: 'not balanced' },
        { expr: { js: 'ok("()")', py: 'ok("()")' }, expect: true },
        { expr: { js: 'ok("(]")', py: 'ok("(]")' }, expect: false },
        { expr: { js: 'ok("")', py: 'ok("")' }, expect: true },
        { expr: { js: 'ok("((")', py: 'ok("((")' }, expect: false }
      ],
      ref: {
        js: 'function ok(s) {\n  const stack = [];\n  const pairs = { "(": ")", "[": "]", "{": "}" };\n  for (const ch of s) {\n    if (pairs[ch]) stack.push(ch);\n    else if (stack.length === 0 || pairs[stack.pop()] !== ch) return false;\n  }\n  return stack.length === 0;\n}\nconsole.log(ok("(]") ? "balanced" : "not balanced");',
        py: 'def ok(s):\n    stack = []\n    pairs = {"(": ")", "[": "]", "{": "}"}\n    for ch in s:\n        if ch in pairs:\n            stack.append(ch)\n        elif len(stack) == 0 or pairs[stack.pop()] != ch:\n            return False\n    return len(stack) == 0\n\nprint("balanced" if ok("(]") else "not balanced")'
      },
      coach: [
        { match: { js: 'else if \\(stack\\.length > 0\\) stack\\.pop\\(\\);', py: 'elif len\\(stack\\) > 0:' }, line: 'match', say: 'it pops without asking what it popped', kind: 'hint' },
        { missing: { js: 'pairs\\[stack\\.pop\\(\\)\\]', py: 'pairs\\[stack\\.pop\\(\\)\\]' }, line: 'last', say: 'compare pairs[popped] with ch', kind: 'warn' },
        { match: { js: 'return false;', py: 'return False' }, line: 'match', say: 'yes, a wrong closer is an instant no', kind: 'ok' }
      ]
    },
    {
      t: 'fix', title: 'Leftovers count',
      say: 'Three openers and two closers is not balanced, but this says it is.',
      task: 'This should print not balanced for "(()" but it prints balanced.',
      broken: {
        js: 'function balanced(s) {\n  const stack = [];\n  const pairs = { "(": ")", "[": "]", "{": "}" };\n  for (const ch of s) {\n    if (pairs[ch]) {\n      stack.push(ch);\n    } else if (stack.length === 0 || pairs[stack.pop()] !== ch) {\n      return false;\n    }\n  }\n  return true;\n}\nconsole.log(balanced("(()") ? "balanced" : "not balanced");',
        py: 'def balanced(s):\n    stack = []\n    pairs = {"(": ")", "[": "]", "{": "}"}\n    for ch in s:\n        if ch in pairs:\n            stack.append(ch)\n        elif len(stack) == 0 or pairs[stack.pop()] != ch:\n            return False\n    return True\n\nprint("balanced" if balanced("(()") else "not balanced")'
      },
      bugs: [
        {
          line: { js: 11, py: 9 },
          say: 'At the end it says yes without checking whether any opener is still waiting.',
          fix: { js: '  return stack.length === 0;', py: '    return len(stack) == 0' }
        }
      ],
      checks: [
        { out: 'not balanced' },
        { expr: { js: 'balanced("([])")', py: 'balanced("([])")' }, expect: true },
        { expr: { js: 'balanced("([)]")', py: 'balanced("([)]")' }, expect: false },
        { expr: { js: 'balanced("")', py: 'balanced("")' }, expect: true },
        { expr: { js: 'balanced("(")', py: 'balanced("(")' }, expect: false }
      ],
      ref: {
        js: 'function balanced(s) {\n  const stack = [];\n  const pairs = { "(": ")", "[": "]", "{": "}" };\n  for (const ch of s) {\n    if (pairs[ch]) {\n      stack.push(ch);\n    } else if (stack.length === 0 || pairs[stack.pop()] !== ch) {\n      return false;\n    }\n  }\n  return stack.length === 0;\n}\nconsole.log(balanced("(()") ? "balanced" : "not balanced");',
        py: 'def balanced(s):\n    stack = []\n    pairs = {"(": ")", "[": "]", "{": "}"}\n    for ch in s:\n        if ch in pairs:\n            stack.append(ch)\n        elif len(stack) == 0 or pairs[stack.pop()] != ch:\n            return False\n    return len(stack) == 0\n\nprint("balanced" if balanced("(()") else "not balanced")'
      },
      hints: [
        'Run "((" through it by hand. What is in the stack when the loop ends?',
        'The loop can end with openers still on the stack. The last line ignores them.',
        'Return whether the stack is empty: stack.length === 0, or len(stack) == 0.'
      ]
    },
    {
      t: 'build', title: 'Build the bracket checker',
      say: 'Three pieces: spot an opener, check a pair, then run the stack.',
      goal: 'A full bracket checker built in three steps: is this character an opener, does this closer match this opener, then a loop over the whole string.',
      steps: [
        {
          say: 'Step 1: is this character an opener?',
          add: { js: 'function isOpen(ch) {\n  return ____;\n}', py: 'def is_open(ch):\n    return ____' },
          checks: [
            { expr: { js: 'isOpen("(")', py: 'is_open("(")' }, expect: true },
            { expr: { js: 'isOpen("]")', py: 'is_open("]")' }, expect: false },
            { expr: { js: 'isOpen("{")', py: 'is_open("{")' }, expect: true },
            { expr: { js: 'isOpen("x")', py: 'is_open("x")' }, expect: false }
          ],
          ref: {
            js: 'function isOpen(ch) {\n  return "([{".includes(ch);\n}',
            py: 'def is_open(ch):\n    return ch in "([{"'
          },
          coach: [
            { match: { js: '=== "\\(\\["', py: '== "\\("' }, line: 'match', say: 'that only covers one bracket, there are three', kind: 'hint' },
            { missing: { js: 'includes', py: ' in ' }, line: 'last', say: 'ask whether ch is inside the text "([{"', kind: 'warn' },
            { match: { js: 'includes', py: ' in ' }, line: 'match', say: 'good, one membership test covers all three', kind: 'ok' }
          ]
        },
        {
          say: 'Step 2: does this closer match this opener? Use the pairs dictionary.',
          add: {
            js: 'function matches(open, close) {\n  const pairs = { "(": ")", "[": "]", "{": "}" };\n  return ____;\n}',
            py: 'def matches(open, close):\n    pairs = {"(": ")", "[": "]", "{": "}"}\n    return ____'
          },
          checks: [
            { expr: { js: 'matches("(", ")")', py: 'matches("(", ")")' }, expect: true },
            { expr: { js: 'matches("(", "]")', py: 'matches("(", "]")' }, expect: false },
            { expr: { js: 'matches("{", "}")', py: 'matches("{", "}")' }, expect: true },
            { expr: { js: 'matches("[", "[")', py: 'matches("[", "[")' }, expect: false }
          ],
          ref: {
            js: 'function matches(open, close) {\n  const pairs = { "(": ")", "[": "]", "{": "}" };\n  return pairs[open] === close;\n}',
            py: 'def matches(open, close):\n    pairs = {"(": ")", "[": "]", "{": "}"}\n    return pairs[open] == close'
          },
          coach: [
            { match: { js: 'pairs\\[close\\]', py: 'pairs\\[close\\]' }, line: 'match', say: 'look up the opener, not the closer', kind: 'hint' },
            { missing: { js: 'pairs\\[open\\]', py: 'pairs\\[open\\]' }, line: 'last', say: 'pairs[open] gives the closer you expect', kind: 'warn' }
          ]
        },
        {
          say: 'Step 3: walk the string, push openers, pop on closers, fail on a bad match.',
          add: {
            js: 'function isBalanced(s) {\n  const stack = [];\n  ____\n  return stack.length === 0;\n}',
            py: 'def is_balanced(s):\n    stack = []\n    ____\n    return len(stack) == 0'
          },
          checks: [
            { expr: { js: 'isBalanced("([])")', py: 'is_balanced("([])")' }, expect: true },
            { expr: { js: 'isBalanced("([)]")', py: 'is_balanced("([)]")' }, expect: false },
            { expr: { js: 'isBalanced("((")', py: 'is_balanced("((")' }, expect: false },
            { expr: { js: 'isBalanced("")', py: 'is_balanced("")' }, expect: true },
            { expr: { js: 'isBalanced("{[()]}")', py: 'is_balanced("{[()]}")' }, expect: true }
          ],
          ref: {
            js: 'function isOpen(ch) {\n  return "([{".includes(ch);\n}\nfunction matches(open, close) {\n  const pairs = { "(": ")", "[": "]", "{": "}" };\n  return pairs[open] === close;\n}\nfunction isBalanced(s) {\n  const stack = [];\n  for (const ch of s) {\n    if (isOpen(ch)) {\n      stack.push(ch);\n    } else if (stack.length === 0 || !matches(stack.pop(), ch)) {\n      return false;\n    }\n  }\n  return stack.length === 0;\n}',
            py: 'def is_open(ch):\n    return ch in "([{"\n\ndef matches(open, close):\n    pairs = {"(": ")", "[": "]", "{": "}"}\n    return pairs[open] == close\n\ndef is_balanced(s):\n    stack = []\n    for ch in s:\n        if is_open(ch):\n            stack.append(ch)\n        elif len(stack) == 0 or not matches(stack.pop(), ch):\n            return False\n    return len(stack) == 0'
          },
          coach: [
            { missing: { js: 'push', py: 'append' }, line: 'last', say: 'openers have to go on the stack', kind: 'warn' },
            { missing: { js: 'pop\\(\\)', py: 'pop\\(\\)' }, line: 'last', say: 'a closer must pop the last opener', kind: 'hint' },
            { match: { js: 'stack\\.pop\\(\\)', py: 'stack\\.pop\\(\\)' }, line: 'match', say: 'popping hands you the most recent opener', kind: 'ok' },
            { missing: { js: 'return false', py: 'return False' }, line: 'last', say: 'you need a way to say no inside the loop', kind: 'warn' }
          ]
        }
      ]
    },
    {
      t: 'predict', title: 'Which closer comes off',
      say: 'The most recent opener is the one that must match. Look at the top of the stack.',
      code: {
        js: 'const stack = ["(", "["];\nconst pairs = { "(": ")", "[": "]", "{": "}" };\nconsole.log(pairs[stack.pop()]);',
        py: 'stack = ["(", "["]\npairs = {"(": ")", "[": "]", "{": "}"}\nprint(pairs[stack.pop()])'
      },
      ask: 'What does this print?',
      options: { js: ['(', ']', '[', 'undefined'], py: ['(', ']', '[', 'None'] },
      answer: { js: 1, py: 1 },
      output: { js: ']', py: ']' },
      why: 'The top of the stack is "[", and its partner is "]". That is why the newest opener has to close first.',
      twin: {
        code: {
          js: 'const stack = ["{", "("];\nconst pairs = { "{": "}", "(": ")" };\nconsole.log(pairs[stack.pop()], stack.length);',
          py: 'stack = ["{", "("]\npairs = {"{": "}", "(": ")"}\nprint(pairs[stack.pop()], len(stack))'
        },
        options: { js: [') 1', '} 1', ') 2', '} 2'], py: [') 1', '} 1', ') 2', '} 2'] },
        answer: { js: 0, py: 0 },
        output: { js: ') 1', py: ') 1' },
        why: 'pop removes "(" and leaves "{", so the pair is ")" and one item is still waiting.'
      }
    },
    {
      t: 'mastery', title: 'Mastery: stack problems',
      say: 'Three new stack problems. The boss is watching.',
      tasks: [
        {
          prompt: 'Write {fn}(stack) that empties the list by popping every item and returns the popped items joined into one string, in the order they came off.',
          fn: { js: 'drain', py: 'drain' },
          checks: [
            { expr: { js: 'drain(["a", "b"])', py: 'drain(["a", "b"])' }, expect: 'ba' },
            { expr: { js: 'drain([])', py: 'drain([])' }, expect: '' },
            { expr: { js: 'drain(["a"])', py: 'drain(["a"])' }, expect: 'a' },
            { expr: { js: 'drain(["x", "y", "z"])', py: 'drain(["x", "y", "z"])' }, expect: 'zyx' }
          ],
          ref: {
            js: 'function drain(stack) {\n  let out = "";\n  while (stack.length > 0) out += stack.pop();\n  return out;\n}',
            py: 'def drain(stack):\n    out = ""\n    while len(stack) > 0:\n        out += stack.pop()\n    return out'
          },
          hints: ['Build an empty string, then add each popped item to it until the stack is empty.']
        },
        {
          prompt: 'Write {fn}(s) that returns the deepest nesting level reached in a bracket string. "(())" is 2, "([])" is 2, "()" is 1, and "" is 0.',
          fn: { js: 'maxDepth', py: 'max_depth' },
          checks: [
            { expr: { js: 'maxDepth("(())")', py: 'max_depth("(())")' }, expect: 2 },
            { expr: { js: 'maxDepth("()")', py: 'max_depth("()")' }, expect: 1 },
            { expr: { js: 'maxDepth("")', py: 'max_depth("")' }, expect: 0 },
            { expr: { js: 'maxDepth("((()))")', py: 'max_depth("((()))")' }, expect: 3 },
            { expr: { js: 'maxDepth("([])")', py: 'max_depth("([])")' }, expect: 2 }
          ],
          ref: {
            js: 'function maxDepth(s) {\n  let depth = 0, best = 0;\n  for (const ch of s) {\n    if ("([{".includes(ch)) {\n      depth++;\n      if (depth > best) best = depth;\n    } else if (")]}".includes(ch)) {\n      depth--;\n    }\n  }\n  return best;\n}',
            py: 'def max_depth(s):\n    depth = 0\n    best = 0\n    for ch in s:\n        if ch in "([{":\n            depth += 1\n            if depth > best:\n                best = depth\n        elif ch in ")]}":\n            depth -= 1\n    return best'
          },
          hints: ['Track the current depth and the highest depth you have seen, and remember the highest at the end.']
        },
        {
          prompt: 'Write {fn}(s) that returns how many openers are still waiting for a closer at the end of a bracket string. Count an opener as +1 and a closer as -1, but never go below zero. "((" is 2, "()" is 0, ")(" is 1.',
          fn: { js: 'depthAfter', py: 'depth_after' },
          checks: [
            { expr: { js: 'depthAfter("(()")', py: 'depth_after("(()")' }, expect: 1 },
            { expr: { js: 'depthAfter("()")', py: 'depth_after("()")' }, expect: 0 },
            { expr: { js: 'depthAfter("")', py: 'depth_after("")' }, expect: 0 },
            { expr: { js: 'depthAfter("(((")', py: 'depth_after("(((")' }, expect: 3 },
            { expr: { js: 'depthAfter(")(")', py: 'depth_after(")(")' }, expect: 1 },
            { expr: { js: 'depthAfter("(()())")', py: 'depth_after("(()())")' }, expect: 0 }
          ],
          ref: {
            js: 'function depthAfter(s) {\n  let depth = 0;\n  for (const ch of s) {\n    if ("([{".includes(ch)) depth++;\n    else if (")]}".includes(ch) && depth > 0) depth--;\n  }\n  return depth;\n}',
            py: 'def depth_after(s):\n    depth = 0\n    for ch in s:\n        if ch in "([{":\n            depth += 1\n        elif ch in ")]}" and depth > 0:\n            depth -= 1\n    return depth'
          },
          hints: ['One counter. Openers add, closers subtract, and the counter stops at zero.']
        }
      ]
    }
  ],
  mastery: { pass: 2, of: 3 }
};
