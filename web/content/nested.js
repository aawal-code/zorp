BEATS['nested'] = {
  concept: 'Nested data and JSON',
  intro: 'Real data lives inside data. Read it one layer at a time.',
  beats: [
    {
      t: 'predict',
      title: 'Row first, column second',
      say: 'Two indexes, two layers. Which one is the row?',
      code: {
        js: 'const grid = [[1, 2, 3], [4, 5, 6]];\nconsole.log(grid[0][2] + grid[1][0]);',
        py: 'grid = [[1, 2, 3], [4, 5, 6]]\nprint(grid[0][2] + grid[1][0])'
      },
      ask: 'What does this print?',
      options: { js: ['5', '7', '6'], py: ['5', '7', '6'] },
      answer: { js: 1, py: 1 },
      output: { js: '7', py: '7' },
      why: 'The first index picks a row, the second picks a value inside it. grid[0][2] is the 3 in the top row and grid[1][0] is the 4 below it.',
      twin: {
        code: {
          js: 'const grid = [[9, 8], [7, 6], [5, 4]];\nconsole.log(grid[2][0] + grid[1][1]);',
          py: 'grid = [[9, 8], [7, 6], [5, 4]]\nprint(grid[2][0] + grid[1][1])'
        },
        options: { js: ['9', '11', '13'], py: ['9', '11', '13'] },
        answer: { js: 1, py: 1 },
        output: { js: '11', py: '11' },
        why: 'Same rule on a taller grid: row 2 column 0 is 5, row 1 column 1 is 6, so 11.'
      }
    },
    {
      t: 'poke',
      title: 'Reach the last score',
      say: 'One player, three scores. The code grabs the wrong one.',
      task: 'Make it print the last score, 30',
      start: {
        js: "const user = { name: 'Ada', scores: [10, 20, 30] };\nconsole.log(user.scores[0]);",
        py: 'user = {"name": "Ada", "scores": [10, 20, 30]}\nprint(user["scores"][0])'
      },
      goal: { js: '// goal: prints 30', py: '# goal: prints 30' },
      checks: [{ out: '30' }],
      ref: {
        js: "const user = { name: 'Ada', scores: [10, 20, 30] };\nconsole.log(user.scores[user.scores.length - 1]);",
        py: 'user = {"name": "Ada", "scores": [10, 20, 30]}\nprint(user["scores"][-1])'
      },
      coach: [
        { match: { js: 'scores\\[0\\]', py: '\\["scores"\\]\\[0\\]' }, line: 'match', say: 'That is still the first score. The last one sits at the end.', kind: 'hint' },
        { match: { js: 'length - 1', py: '\\[-1\\]' }, line: 'match', say: 'Good: the last item, whatever the length.', kind: 'ok' },
        { match: { js: 'scores\\[2\\]', py: '\\["scores"\\]\\[2\\]' }, line: 'match', say: 'Right value. length - 1 keeps working if the list grows.', kind: 'ok' },
        { missing: { js: 'console.log', py: 'print' }, line: 'last', say: 'Print the value so the check can see it.', kind: 'hint' }
      ]
    },
    {
      t: 'fix',
      title: 'Text is not data',
      say: 'The JSON arrives as text. This code treats it like a list of orders already.',
      task: { js: 'This should print 11 but prints NaN.', py: 'This should print 11 but crashes with a TypeError.' },
      broken: {
        js: 'const text = \'[{"price": 2, "qty": 3}, {"price": 5, "qty": 1}]\';\nconst items = text;\nlet total = 0;\nfor (const it of items) total += it.price;\nconsole.log(total);',
        py: 'import json\ntext = \'[{"price": 2, "qty": 3}, {"price": 5, "qty": 1}]\'\nitems = text\ntotal = 0\nfor it in items:\n    total += it["price"]\nprint(total)'
      },
      bugs: [
        {
          line: { js: 2, py: 3 },
          say: 'items is still the raw text, so the loop walks over characters.',
          fix: { js: 'const items = JSON.parse(text);', py: 'items = json.loads(text)' }
        },
        {
          line: { js: 4, py: 6 },
          say: 'Each order has a qty, and the total ignores it.',
          fix: { js: 'for (const it of items) total += it.price * it.qty;', py: '    total += it["price"] * it["qty"]' }
        }
      ],
      checks: [{ out: '11' }],
      ref: {
        js: 'const text = \'[{"price": 2, "qty": 3}, {"price": 5, "qty": 1}]\';\nconst items = JSON.parse(text);\nlet total = 0;\nfor (const it of items) total += it.price * it.qty;\nconsole.log(total);',
        py: 'import json\ntext = \'[{"price": 2, "qty": 3}, {"price": 5, "qty": 1}]\'\nitems = json.loads(text)\ntotal = 0\nfor it in items:\n    total += it["price"] * it["qty"]\nprint(total)'
      },
      hints: ['What type is text, really? Ask yourself what a loop over a string gives you.', 'Each item carries a qty. The total has to use it.', 'JSON.parse(text) / json.loads(text), then price * qty.']
    },
    {
      t: 'build',
      title: 'One customer bill',
      say: 'Nested orders in, one number out. Three moves: open the text, sum one order, then pick the customer.',
      goal: 'orderTotal(text, who): parse the JSON, add price times qty for every item that customer ordered.',
      steps: [
        {
          say: 'Parse the text and return how many orders it holds.',
          add: {
            js: 'function orderTotal(text, who) {\n  return ____;\n}',
            py: 'import json\n\ndef order_total(text, who):\n    return ____'
          },
          checks: [
            { expr: { js: 'orderTotal(\'[{"who": "ada", "items": []}, {"who": "bo", "items": []}]\', "ada")', py: 'order_total(\'[{"who": "ada", "items": []}, {"who": "bo", "items": []}]\', "ada")' }, expect: 2 },
            { expr: { js: 'orderTotal(\'[]\', "ada")', py: 'order_total(\'[]\', "ada")' }, expect: 0 },
            { expr: { js: 'orderTotal(\'[{"who": "ada", "items": []}]\', "bo")', py: 'order_total(\'[{"who": "ada", "items": []}]\', "bo")' }, expect: 1 }
          ],
          ref: {
            js: 'function orderTotal(text, who) {\n  return JSON.parse(text).length;\n}',
            py: 'import json\n\ndef order_total(text, who):\n    return len(json.loads(text))'
          },
          coach: [
            { missing: { js: 'JSON.parse', py: 'json.loads' }, line: 'last', say: 'Turn the text into data first: JSON.parse / json.loads.', kind: 'hint' },
            { match: { js: 'JSON.parse\\(text\\)\\.length', py: 'len\\(json\\.loads' }, line: 'match', say: 'Parsed and counted. Next: the money inside one order.', kind: 'ok' }
          ]
        },
        {
          say: 'Now add up the money in the first order only: price times qty for each item.',
          add: {
            js: 'function orderTotal(text, who) {\n  const orders = JSON.parse(text);\n  let sum = 0;\n  for (const it of orders[0].items) sum += ____;\n  return sum;\n}',
            py: 'import json\n\ndef order_total(text, who):\n    orders = json.loads(text)\n    total = 0\n    for it in orders[0]["items"]:\n        total += ____\n    return total'
          },
          checks: [
            { expr: { js: 'orderTotal(\'[{"who": "ada", "items": [{"price": 3, "qty": 2}]}]\', "ada")', py: 'order_total(\'[{"who": "ada", "items": [{"price": 3, "qty": 2}]}]\', "ada")' }, expect: 6 },
            { expr: { js: 'orderTotal(\'[{"who": "ada", "items": [{"price": 5, "qty": 1}, {"price": 4, "qty": 2}]}]\', "ada")', py: 'order_total(\'[{"who": "ada", "items": [{"price": 5, "qty": 1}, {"price": 4, "qty": 2}]}]\', "ada")' }, expect: 13 },
            { expr: { js: 'orderTotal(\'[{"who": "ada", "items": []}]\', "ada")', py: 'order_total(\'[{"who": "ada", "items": []}]\', "ada")' }, expect: 0 }
          ],
          ref: {
            js: 'function orderTotal(text, who) {\n  const orders = JSON.parse(text);\n  let sum = 0;\n  for (const it of orders[0].items) sum += it.price * it.qty;\n  return sum;\n}',
            py: 'import json\n\ndef order_total(text, who):\n    orders = json.loads(text)\n    total = 0\n    for it in orders[0]["items"]:\n        total += it["price"] * it["qty"]\n    return total'
          },
          coach: [
            { match: { js: 'sum \\+= it\\.price;', py: 'total \\+= it\\["price"\\]$' }, line: 'match', say: 'That ignores qty. Two of a thing costs twice.', kind: 'warn' },
            { missing: { js: 'qty', py: 'qty' }, line: 'last', say: 'Each item has a price and a qty. Multiply them.', kind: 'hint' },
            { match: { js: 'price \\* it\\.qty', py: 'price"\\] \\* it\\["qty' }, line: 'match', say: 'That is one order summed. Now filter by who.', kind: 'ok' }
          ]
        },
        {
          say: 'Loop every order, skip the ones from other customers, and keep adding.',
          add: {
            js: 'function orderTotal(text, who) {\n  let sum = 0;\n  for (const order of JSON.parse(text)) {\n    if (order.who !== who) ____;\n    for (const it of order.items) sum += it.price * it.qty;\n  }\n  return sum;\n}',
            py: 'import json\n\ndef order_total(text, who):\n    total = 0\n    for order in json.loads(text):\n        if order["who"] != who:\n            ____\n        for it in order["items"]:\n            total += it["price"] * it["qty"]\n    return total'
          },
          checks: [
            { expr: { js: 'orderTotal(\'[{"who": "ada", "items": [{"price": 2, "qty": 3}]}, {"who": "bo", "items": [{"price": 9, "qty": 1}]}]\', "ada")', py: 'order_total(\'[{"who": "ada", "items": [{"price": 2, "qty": 3}]}, {"who": "bo", "items": [{"price": 9, "qty": 1}]}]\', "ada")' }, expect: 6 },
            { expr: { js: 'orderTotal(\'[{"who": "ada", "items": [{"price": 2, "qty": 1}]}, {"who": "ada", "items": [{"price": 4, "qty": 2}]}]\', "ada")', py: 'order_total(\'[{"who": "ada", "items": [{"price": 2, "qty": 1}]}, {"who": "ada", "items": [{"price": 4, "qty": 2}]}]\', "ada")' }, expect: 10 },
            { expr: { js: 'orderTotal(\'[{"who": "bo", "items": [{"price": 9, "qty": 1}]}]\', "ada")', py: 'order_total(\'[{"who": "bo", "items": [{"price": 9, "qty": 1}]}]\', "ada")' }, expect: 0 },
            { expr: { js: 'orderTotal(\'[]\', "ada")', py: 'order_total(\'[]\', "ada")' }, expect: 0 }
          ],
          ref: {
            js: 'function orderTotal(text, who) {\n  let sum = 0;\n  for (const order of JSON.parse(text)) {\n    if (order.who !== who) continue;\n    for (const it of order.items) sum += it.price * it.qty;\n  }\n  return sum;\n}',
            py: 'import json\n\ndef order_total(text, who):\n    total = 0\n    for order in json.loads(text):\n        if order["who"] != who:\n            continue\n        for it in order["items"]:\n            total += it["price"] * it["qty"]\n    return total'
          },
          coach: [
            { match: { js: 'if \\(order\\.who !== who\\) continue;', py: 'continue' }, line: 'match', say: 'Right: skip the other customers and keep going.', kind: 'ok' },
            { match: { js: 'return sum;\\s*\\}', py: 'return total' }, line: 'match', say: 'Returning inside the loop stops after one order.', kind: 'warn' },
            { missing: { js: 'order.who', py: 'order\\["who"\\]' }, line: 'last', say: 'Each order says who placed it. Compare that to who.', kind: 'hint' }
          ]
        }
      ]
    },
    {
      t: 'predict',
      title: 'Two orders, one customer',
      say: 'Ada shows up twice in this list. Watch what the totals do.',
      code: {
        js: "const orders = [{ who: 'a', n: 2 }, { who: 'b', n: 5 }, { who: 'a', n: 4 }];\nconst totals = {};\nfor (const o of orders) totals[o.who] = (totals[o.who] || 0) + o.n;\nconsole.log(totals.a, totals.b);",
        py: 'orders = [{"who": "a", "n": 2}, {"who": "b", "n": 5}, {"who": "a", "n": 4}]\ntotals = {}\nfor o in orders:\n    totals[o["who"]] = totals.get(o["who"], 0) + o["n"]\nprint(totals["a"], totals["b"])'
      },
      ask: 'What does this print?',
      options: { js: ['6 5', '4 5', '2 5'], py: ['6 5', '4 5', '2 5'] },
      answer: { js: 0, py: 0 },
      output: { js: '6 5', py: '6 5' },
      why: 'The dictionary starts empty, so the first Ada order writes 2. The second one reads 2 back and adds 4. Writing the same key twice replaces nothing, it adds.',
      twin: {
        code: {
          js: "const orders = [{ who: 'a', n: 1 }, { who: 'c', n: 3 }, { who: 'c', n: 3 }];\nconst totals = {};\nfor (const o of orders) totals[o.who] = (totals[o.who] || 0) + o.n;\nconsole.log(totals.a, totals.c);",
          py: 'orders = [{"who": "a", "n": 1}, {"who": "c", "n": 3}, {"who": "c", "n": 3}]\ntotals = {}\nfor o in orders:\n    totals[o["who"]] = totals.get(o["who"], 0) + o["n"]\nprint(totals["a"], totals["c"])'
        },
        options: { js: ['1 3', '1 6', '2 6'], py: ['1 3', '1 6', '2 6'] },
        answer: { js: 1, py: 1 },
        output: { js: '1 6', py: '1 6' },
        why: 'c appears twice with 3 each, so 6. a appears once, so 1. The pattern holds for any number of repeats.'
      }
    },
    {
      t: 'mastery',
      title: 'Prove it',
      say: 'Three fresh problems on grids and JSON. No hints from the build.',
      tasks: [
        {
          prompt: 'Write {fn}(grid, c): return every value in column c, top to bottom, as a list.',
          fn: { js: 'column', py: 'column' },
          checks: [
            { expr: { js: 'column([[1, 2], [3, 4]], 1)', py: 'column([[1, 2], [3, 4]], 1)' }, expect: [2, 4] },
            { expr: { js: 'column([[1, 2], [3, 4]], 0)', py: 'column([[1, 2], [3, 4]], 0)' }, expect: [1, 3] },
            { expr: { js: 'column([[5]], 0)', py: 'column([[5]], 0)' }, expect: [5] },
            { expr: { js: 'column([[1, 2, 3]], 2)', py: 'column([[1, 2, 3]], 2)' }, expect: [3] }
          ],
          ref: {
            js: 'function column(grid, c) {\n  return grid.map(row => row[c]);\n}',
            py: 'def column(grid, c):\n    return [row[c] for row in grid]'
          },
          hints: ['One value per row, so walk the rows and take the same index each time.']
        },
        {
          prompt: 'Write {fn}(grid): return one flat list of every value, row by row.',
          fn: { js: 'flatten', py: 'flatten' },
          checks: [
            { expr: { js: 'flatten([[1, 2], [3, 4]])', py: 'flatten([[1, 2], [3, 4]])' }, expect: [1, 2, 3, 4] },
            { expr: { js: 'flatten([[]])', py: 'flatten([[]])' }, expect: [] },
            { expr: { js: 'flatten([[7]])', py: 'flatten([[7]])' }, expect: [7] },
            { expr: { js: 'flatten([[1], [2, 3], []])', py: 'flatten([[1], [2, 3], []])' }, expect: [1, 2, 3] }
          ],
          ref: {
            js: 'function flatten(grid) {\n  const out = [];\n  for (const row of grid) for (const v of row) out.push(v);\n  return out;\n}',
            py: 'def flatten(grid):\n    out = []\n    for row in grid:\n        for v in row:\n            out.append(v)\n    return out'
          },
          hints: ['A loop inside a loop, pushing each value onto one list.']
        },
        {
          prompt: {
            js: 'Write {fn}(text): text is JSON for a list of orders, each like {"who": "ada", "items": [{"price": 3, "qty": 2}]}. Return the total money spent by everyone.',
            py: 'Write {fn}(text): text is JSON for a list of orders, each like {"who": "ada", "items": [{"price": 3, "qty": 2}]}. Return the total money spent by everyone. You will need import json.'
          },
          fn: { js: 'paidTotal', py: 'paid_total' },
          checks: [
            { expr: { js: 'paidTotal(\'[{"who": "ada", "items": [{"price": 3, "qty": 2}]}]\')', py: 'paid_total(\'[{"who": "ada", "items": [{"price": 3, "qty": 2}]}]\')' }, expect: 6 },
            { expr: { js: 'paidTotal(\'[{"who": "a", "items": [{"price": 2, "qty": 1}]}, {"who": "b", "items": [{"price": 4, "qty": 2}]}]\')', py: 'paid_total(\'[{"who": "a", "items": [{"price": 2, "qty": 1}]}, {"who": "b", "items": [{"price": 4, "qty": 2}]}]\')' }, expect: 10 },
            { expr: { js: 'paidTotal(\'[]\')', py: 'paid_total(\'[]\')' }, expect: 0 },
            { expr: { js: 'paidTotal(\'[{"who": "a", "items": [{"price": 9, "qty": 0}]}]\')', py: 'paid_total(\'[{"who": "a", "items": [{"price": 9, "qty": 0}]}]\')' }, expect: 0 }
          ],
          ref: {
            js: 'function paidTotal(text) {\n  let total = 0;\n  for (const o of JSON.parse(text)) {\n    for (const it of o.items) total += it.price * it.qty;\n  }\n  return total;\n}',
            py: 'import json\n\ndef paid_total(text):\n    total = 0\n    for o in json.loads(text):\n        for it in o["items"]:\n            total += it["price"] * it["qty"]\n    return total'
          },
          hints: ['Parse once, then two loops: orders outside, items inside.']
        }
      ]
    }
  ],
  mastery: { pass: 2, of: 3 }
};
