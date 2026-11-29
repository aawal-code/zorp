// vars: boxes, text vs numbers, functions, template strings. JavaScript and Python in one file.
BEATS['vars'] = {
  concept: 'Variables',
  intro: 'A variable is a labelled box: put a value in, use it later, and the box keeps the last thing you put in.',
  beats: [
    {
      t: 'predict',
      title: 'Text or number',
      say: 'The same plus sign does two jobs. Watch which one it does here.',
      code: {
        js: 'let level = 3;\nconsole.log(level + 1 + " XP");',
        py: 'level = 3\nprint(str(level + 1) + " XP")'
      },
      ask: 'What does this print?',
      options: { js: ['4 XP', '31 XP', '4XP', 'error'], py: ['4 XP', '4XP', '3 XP', 'error'] },
      answer: { js: 0, py: 0 },
      output: { js: '4 XP', py: '4 XP' },
      why: {
        js: 'The number is worked out first: 3 + 1 is 4, and then the text " XP" is glued on. JavaScript quietly turns the number into text for you.',
        py: 'The number is worked out first: 3 + 1 is 4, and then the text " XP" is glued on. Python refuses to glue a number to text, so it needs str() around the sum.'
      },
      twin: {
        code: {
          js: 'let score = 7;\nconsole.log(score * 2 + " pts");',
          py: 'score = 7\nprint(str(score * 2) + " pts")'
        },
        options: { js: ['14 pts', '77 pts', '9 pts', 'error'], py: ['14 pts', '77 pts', '9 pts', 'error'] },
        answer: { js: 0, py: 0 },
        output: { js: '14 pts', py: '14 pts' },
        why: 'score * 2 is 14, then 14 is glued to " pts" and you get "14 pts".'
      }
    },
    {
      t: 'poke',
      title: 'Change what is in the box',
      say: 'The box already holds a name. Put a different name in it.',
      task: 'Change it so it prints Hello, Grace.',
      start: {
        js: 'let agent = "Ada";\nconsole.log("Hello, " + agent);',
        py: 'agent = "Ada"\nprint("Hello, " + agent)'
      },
      goal: { js: '// goal: Hello, Grace', py: '# goal: Hello, Grace' },
      checks: [{ out: 'Hello, Grace' }],
      ref: {
        js: 'let agent = "Grace";\nconsole.log("Hello, " + agent);',
        py: 'agent = "Grace"\nprint("Hello, " + agent)'
      },
      coach: [
        { match: { js: '"Ada"', py: '"Ada"' }, line: 'match', say: 'still Ada in the box', kind: 'hint' },
        { missing: { js: 'Grace', py: 'Grace' }, line: 'last', say: 'the name Grace is not in the code yet', kind: 'hint' },
        { match: { js: 'log\\("Hello, "\\s*\\)', py: 'print\\("Hello, "\\s*\\)' }, line: 'match', say: 'that prints only the greeting, not the name', kind: 'warn' }
      ]
    },
    {
      t: 'fix',
      title: 'It gives back nothing',
      say: 'A function without return still runs. It just hands back nothing.',
      task: 'This should print 42 but prints undefined (Python: None). Add the missing word.',
      broken: {
        js: 'function double(n) {\n  n * 2;\n}\nconsole.log(double(21));',
        py: 'def double(n):\n    n * 2\n\nprint(double(21))'
      },
      bugs: [
        {
          line: { js: 2, py: 2 },
          say: 'the sum is worked out and then thrown away, nothing is handed back',
          fix: { js: '  return n * 2;', py: '    return n * 2' }
        }
      ],
      checks: [
        { out: '42' },
        { expr: { js: 'double(5)', py: 'double(5)' }, expect: 10 },
        { expr: { js: 'double(0)', py: 'double(0)' }, expect: 0 }
      ],
      ref: {
        js: 'function double(n) {\n  return n * 2;\n}\nconsole.log(double(21));',
        py: 'def double(n):\n    return n * 2\n\nprint(double(21))'
      },
      hints: [
        'The function does the maths and then keeps the answer to itself.',
        'Line 2 has to hand the value back to whoever called it.',
        'Write return n * 2; on line 2.'
      ]
    },
    {
      t: 'build',
      title: 'A badge from two boxes',
      say: 'Three steps: the boxes, the function, then the call.',
      goal: 'Two variables, a badge(who, lvl) function that returns Agent Bo, level 7 style text, and one call that prints it.',
      steps: [
        {
          say: 'Make the two boxes: a name in quotes and a level as a number.',
          add: {
            js: 'let agent = ____;\nlet level = ____;',
            py: 'agent = ____\nlevel = ____'
          },
          checks: [
            { expr: { js: 'agent', py: 'agent' }, expect: 'Ada' },
            { expr: { js: 'level', py: 'level' }, expect: 3 }
          ],
          ref: { js: 'let agent = "Ada";\nlet level = 3;', py: 'agent = "Ada"\nlevel = 3' },
          coach: [
            { missing: { js: '"Ada"', py: '"Ada"' }, line: 'last', say: 'Ada is text, so it needs quotes', kind: 'hint' },
            { match: { js: 'level = "3"', py: 'level = "3"' }, line: 'match', say: 'quotes would make the level text, not a number', kind: 'warn' }
          ]
        },
        {
          say: 'Now the function. Build the text from its parameters so it works for anyone.',
          add: {
            js: 'let agent = "Ada";\nlet level = 3;\n\nfunction badge(who, lvl) {\n  return ____;\n}',
            py: 'agent = "Ada"\nlevel = 3\n\ndef badge(who, lvl):\n    return ____'
          },
          checks: [
            { expr: { js: 'badge("Bo", 7)', py: 'badge("Bo", 7)' }, expect: 'Agent Bo, level 7' },
            { expr: { js: 'badge("Ada", 3)', py: 'badge("Ada", 3)' }, expect: 'Agent Ada, level 3' }
          ],
          ref: {
            js: 'let agent = "Ada";\nlet level = 3;\n\nfunction badge(who, lvl) {\n  return `Agent ${who}, level ${lvl}`;\n}',
            py: 'agent = "Ada"\nlevel = 3\n\ndef badge(who, lvl):\n    return f"Agent {who}, level {lvl}"'
          },
          coach: [
            { match: { js: 'return "Agent', py: 'return "Agent' }, line: 'match', say: 'fixed text ignores who and lvl', kind: 'warn' },
            { match: { js: '\\$\\{who\\}', py: '\\{who\\}' }, line: 'match', say: 'who is in, now put lvl in too', kind: 'ok' },
            { missing: { js: 'return', py: 'return' }, line: 'last', say: 'the function has to return the text', kind: 'hint' }
          ]
        },
        {
          say: 'Call the function with your two boxes and print what it gives back.',
          add: {
            js: 'let agent = "Ada";\nlet level = 3;\n\nfunction badge(who, lvl) {\n  return `Agent ${who}, level ${lvl}`;\n}\n\nconsole.log(____);',
            py: 'agent = "Ada"\nlevel = 3\n\ndef badge(who, lvl):\n    return f"Agent {who}, level {lvl}"\n\nprint(____)'
          },
          checks: [
            { out: 'Agent Ada, level 3' },
            { expr: { js: 'badge("Bo", 7)', py: 'badge("Bo", 7)' }, expect: 'Agent Bo, level 7' }
          ],
          ref: {
            js: 'let agent = "Ada";\nlet level = 3;\n\nfunction badge(who, lvl) {\n  return `Agent ${who}, level ${lvl}`;\n}\n\nconsole.log(badge(agent, level));',
            py: 'agent = "Ada"\nlevel = 3\n\ndef badge(who, lvl):\n    return f"Agent {who}, level {lvl}"\n\nprint(badge(agent, level))'
          },
          coach: [
            { match: { js: 'badge\\(\\)', py: 'badge\\(\\)' }, line: 'match', say: 'it needs the two boxes as inputs', kind: 'hint' },
            { missing: { js: 'console\\.log', py: 'print' }, line: 'last', say: 'nothing is printed yet', kind: 'hint' },
            { match: { js: 'log\\(badge\\(agent, level\\)\\)', py: 'print\\(badge\\(agent, level\\)\\)' }, line: 'match', say: 'that prints the badge built from both boxes', kind: 'ok' }
          ]
        }
      ]
    },
    {
      t: 'predict',
      title: 'A copy, not a link',
      say: 'b is filled from a. Then a changes. What does b hold now?',
      code: {
        js: 'let a = 1;\nlet b = a;\na = 2;\nconsole.log(b);',
        py: 'a = 1\nb = a\na = 2\nprint(b)'
      },
      ask: 'What does this print?',
      options: { js: ['1', '2', 'undefined', 'error'], py: ['1', '2', 'None', 'error'] },
      answer: { js: 0, py: 0 },
      output: { js: '1', py: '1' },
      why: 'b took a copy of what a held at that moment, which was 1. Writing 2 into a later does not reach back into b. Each box is its own.',
      twin: {
        code: {
          js: 'let name = "Ada";\nlet copy = name;\nname = "Grace";\nconsole.log(copy);',
          py: 'name = "Ada"\ncopy = name\nname = "Grace"\nprint(copy)'
        },
        options: { js: ['Ada', 'Grace', 'undefined', 'error'], py: ['Ada', 'Grace', 'None', 'error'] },
        answer: { js: 0, py: 0 },
        output: { js: 'Ada', py: 'Ada' },
        why: 'copy kept the old text. Only name was overwritten with Grace.'
      }
    },
    {
      t: 'mastery',
      title: 'Mastery: build the text yourself',
      say: 'Three small functions. No hints unless you ask.',
      tasks: [
        {
          prompt: 'Write {fn}(name) that returns Hi, Ada! for the name it is given, so greet("Bo") gives Hi, Bo!.',
          fn: { js: 'greet', py: 'greet' },
          checks: [
            { expr: { js: 'greet("Ada")', py: 'greet("Ada")' }, expect: 'Hi, Ada!' },
            { expr: { js: 'greet("Bo")', py: 'greet("Bo")' }, expect: 'Hi, Bo!' },
            { expr: { js: 'greet("Zorp")', py: 'greet("Zorp")' }, expect: 'Hi, Zorp!' },
            { expr: { js: 'greet("")', py: 'greet("")' }, expect: 'Hi, !' }
          ],
          ref: {
            js: 'function greet(name) {\n  return `Hi, ${name}!`;\n}',
            py: 'def greet(name):\n    return f"Hi, {name}!"'
          },
          hints: ['Use the parameter. If you type Ada in the code it fails for every other name.']
        },
        {
          prompt: 'Write {fn}(price, qty) that returns a receipt line like 3 x 4 = 12, with the real total in it.',
          fn: { js: 'receipt', py: 'receipt' },
          checks: [
            { expr: { js: 'receipt(3, 4)', py: 'receipt(3, 4)' }, expect: '3 x 4 = 12' },
            { expr: { js: 'receipt(5, 2)', py: 'receipt(5, 2)' }, expect: '5 x 2 = 10' },
            { expr: { js: 'receipt(0, 9)', py: 'receipt(0, 9)' }, expect: '0 x 9 = 0' },
            { expr: { js: 'receipt(10, 10)', py: 'receipt(10, 10)' }, expect: '10 x 10 = 100' }
          ],
          ref: {
            js: 'function receipt(price, qty) {\n  return `${price} x ${qty} = ${price * qty}`;\n}',
            py: 'def receipt(price, qty):\n    return f"{price} x {qty} = {price * qty}"'
          },
          hints: ['The total is price * qty, worked out inside the text.']
        },
        {
          prompt: 'Write {fn}(agent, level, xp) that returns Ada | 3 | 120 style text, one pipe between each value.',
          fn: { js: 'stamp', py: 'stamp' },
          checks: [
            { expr: { js: 'stamp("Ada", 3, 120)', py: 'stamp("Ada", 3, 120)' }, expect: 'Ada | 3 | 120' },
            { expr: { js: 'stamp("Bo", 7, 0)', py: 'stamp("Bo", 7, 0)' }, expect: 'Bo | 7 | 0' },
            { expr: { js: 'stamp("Grace", 1, 999)', py: 'stamp("Grace", 1, 999)' }, expect: 'Grace | 1 | 999' },
            { expr: { js: 'stamp("Zorp", 10, 5)', py: 'stamp("Zorp", 10, 5)' }, expect: 'Zorp | 10 | 5' }
          ],
          ref: {
            js: 'function stamp(agent, level, xp) {\n  return `${agent} | ${level} | ${xp}`;\n}',
            py: 'def stamp(agent, level, xp):\n    return f"{agent} | {level} | {xp}"'
          },
          hints: ['Three values, two pipes, and spaces around each pipe.']
        }
      ]
    }
  ],
  mastery: { pass: 2, of: 3 }
};
