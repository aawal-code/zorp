BEATS['oop'] = {
  concept: 'Classes and objects',
  intro: 'One blueprint, many objects, each with its own memory.',
  beats: [
    {
      t: 'predict',
      title: 'Two counters, two memories',
      say: 'Same class, two objects. Count the calls on each.',
      code: {
        js: 'class Counter {\n  constructor() { this.n = 0; }\n  up() { this.n++; return this.n; }\n}\nconst a = new Counter();\nconst b = new Counter();\na.up();\na.up();\nconsole.log(a.n, b.n);',
        py: 'class Counter:\n    def __init__(self):\n        self.n = 0\n\n    def up(self):\n        self.n += 1\n        return self.n\n\na = Counter()\nb = Counter()\na.up()\na.up()\nprint(a.n, b.n)'
      },
      ask: 'What does this print?',
      options: { js: ['2 0', '2 2', '1 0'], py: ['2 0', '2 2', '1 0'] },
      answer: { js: 0, py: 0 },
      output: { js: '2 0', py: '2 0' },
      why: 'Each object keeps its own copy of n. Two calls on a give 2, and b never moved because nobody called up on it.',
      twin: {
        code: {
          js: 'class Wallet {\n  constructor(c) { this.coins = c; }\n  spend(n) { this.coins -= n; }\n}\nconst w1 = new Wallet(10);\nconst w2 = new Wallet(10);\nw1.spend(4);\nconsole.log(w1.coins, w2.coins);',
          py: 'class Wallet:\n    def __init__(self, c):\n        self.coins = c\n\n    def spend(self, n):\n        self.coins -= n\n\nw1 = Wallet(10)\nw2 = Wallet(10)\nw1.spend(4)\nprint(w1.coins, w2.coins)'
        },
        options: { js: ['6 10', '6 6', '4 10'], py: ['6 10', '6 6', '4 10'] },
        answer: { js: 0, py: 0 },
        output: { js: '6 10', py: '6 10' },
        why: 'Spending from w1 leaves w2 untouched at 10. The class is shared, the data is not.'
      }
    },
    {
      t: 'poke',
      title: 'Welcome bonus',
      say: 'Every new player should start with 50 XP, not nothing.',
      task: 'Make it print 50. Only the constructor needs to change.',
      start: {
        js: "class Player {\n  constructor(name) {\n    this.name = name;\n    this.xp = 0;\n  }\n}\nconst p = new Player('Ada');\nconsole.log(p.xp);",
        py: 'class Player:\n    def __init__(self, name):\n        self.name = name\n        self.xp = 0\n\np = Player("Ada")\nprint(p.xp)'
      },
      goal: { js: '// goal: prints 50', py: '# goal: prints 50' },
      checks: [{ out: '50' }],
      ref: {
        js: "class Player {\n  constructor(name) {\n    this.name = name;\n    this.xp = 50;\n  }\n}\nconst p = new Player('Ada');\nconsole.log(p.xp);",
        py: 'class Player:\n    def __init__(self, name):\n        self.name = name\n        self.xp = 50\n\np = Player("Ada")\nprint(p.xp)'
      },
      coach: [
        { match: { js: 'this\\.xp = 0', py: 'self\\.xp = 0' }, line: 'match', say: 'Still zero. A new player starts with 50.', kind: 'hint' },
        { missing: { js: 'this\\.xp', py: 'self\\.xp' }, line: 'last', say: 'xp belongs on the object: this.xp / self.xp.', kind: 'warn' },
        { match: { js: 'this\\.xp = 50', py: 'self\\.xp = 50' }, line: 'match', say: 'Good. Every new player now starts at 50.', kind: 'ok' }
      ]
    },
    {
      t: 'fix',
      title: 'The XP that never landed',
      say: 'Two quiet bugs: one writes to the wrong place, one returns nothing.',
      task: { js: 'This should print 45 but prints undefined.', py: 'This should print 45 but crashes.' },
      broken: {
        js: "class Player {\n  constructor(name) {\n    this.name = name;\n    this.xp = 0;\n  }\n  addXp(n) {\n    xp += n;\n  }\n  total() {\n    this.xp;\n  }\n}\nconst p = new Player('Ada');\np.addXp(30);\np.addXp(15);\nconsole.log(p.total());",
        py: 'class Player:\n    def __init__(self, name):\n        self.name = name\n        self.xp = 0\n\n    def add_xp(self, n):\n        xp += n\n\n    def total(self):\n        self.xp\n\np = Player("Ada")\np.add_xp(30)\np.add_xp(15)\nprint(p.total())'
      },
      bugs: [
        {
          line: { js: 7, py: 7 },
          say: 'xp here is a stray local name. The object field is this.xp / self.xp.',
          fix: { js: '    this.xp += n;', py: '        self.xp += n' }
        },
        {
          line: { js: 10, py: 10 },
          say: 'total reads the value and then throws it away. It needs to return it.',
          fix: { js: '    return this.xp;', py: '        return self.xp' }
        }
      ],
      checks: [{ out: '45' }],
      ref: {
        js: "class Player {\n  constructor(name) {\n    this.name = name;\n    this.xp = 0;\n  }\n  addXp(n) {\n    this.xp += n;\n  }\n  total() {\n    return this.xp;\n  }\n}\nconst p = new Player('Ada');\np.addXp(30);\np.addXp(15);\nconsole.log(p.total());",
        py: 'class Player:\n    def __init__(self, name):\n        self.name = name\n        self.xp = 0\n\n    def add_xp(self, n):\n        self.xp += n\n\n    def total(self):\n        return self.xp\n\np = Player("Ada")\np.add_xp(30)\np.add_xp(15)\nprint(p.total())'
      },
      hints: ['Where does xp live? Follow it: is that the object field or a new name?', 'A method that only reads a value hands back nothing.', 'this.xp += n and return this.xp. In Python: self.xp += n and return self.xp.']
    },
    {
      t: 'build',
      title: 'Build a wallet',
      say: 'Coins in, coins out, and a rule that stops the wallet going negative. Three moves.',
      goal: 'A Wallet class: the constructor takes a starting balance, add(n) puts coins in, spend(n) takes them out only when there are enough.',
      steps: [
        {
          say: 'Store the starting balance on the object as coins.',
          add: {
            js: 'class Wallet {\n  constructor(balance) {\n    this.coins = ____;\n  }\n}',
            py: 'class Wallet:\n    def __init__(self, balance):\n        self.coins = ____'
          },
          checks: [
            { expr: { js: '(() => { const w = new Wallet(10); return w.coins; })()', py: '(lambda w: w.coins)(Wallet(10))' }, expect: 10 },
            { expr: { js: '(() => { const w = new Wallet(0); return w.coins; })()', py: '(lambda w: w.coins)(Wallet(0))' }, expect: 0 },
            { expr: { js: '(() => { const w = new Wallet(7); return w.coins; })()', py: '(lambda w: w.coins)(Wallet(7))' }, expect: 7 }
          ],
          ref: {
            js: 'class Wallet {\n  constructor(balance) {\n    this.coins = balance;\n  }\n}',
            py: 'class Wallet:\n    def __init__(self, balance):\n        self.coins = balance'
          },
          coach: [
            { missing: { js: 'this\\.coins', py: 'self\\.coins' }, line: 'last', say: 'Keep the coins on the object: this.coins / self.coins.', kind: 'hint' },
            { match: { js: 'this\\.coins = balance', py: 'self\\.coins = balance' }, line: 'match', say: 'Stored. Next: a method that adds coins.', kind: 'ok' }
          ]
        },
        {
          say: 'Add a method add(n) that puts n coins in.',
          add: {
            js: 'class Wallet {\n  constructor(balance) {\n    this.coins = balance;\n  }\n  add(n) {\n    ____\n  }\n}',
            py: 'class Wallet:\n    def __init__(self, balance):\n        self.coins = balance\n\n    def add(self, n):\n        ____'
          },
          checks: [
            { expr: { js: '(() => { const w = new Wallet(10); w.add(5); return w.coins; })()', py: '(lambda w: (w.add(5), w.coins)[1])(Wallet(10))' }, expect: 15 },
            { expr: { js: '(() => { const w = new Wallet(0); w.add(3); w.add(2); return w.coins; })()', py: '(lambda w: (w.add(3), w.add(2), w.coins)[2])(Wallet(0))' }, expect: 5 },
            { expr: { js: '(() => { const w = new Wallet(4); w.add(0); return w.coins; })()', py: '(lambda w: (w.add(0), w.coins)[1])(Wallet(4))' }, expect: 4 }
          ],
          ref: {
            js: 'class Wallet {\n  constructor(balance) {\n    this.coins = balance;\n  }\n  add(n) {\n    this.coins += n;\n  }\n}',
            py: 'class Wallet:\n    def __init__(self, balance):\n        self.coins = balance\n\n    def add(self, n):\n        self.coins += n'
          },
          coach: [
            { match: { js: 'this\\.coins = n', py: 'self\\.coins = n' }, line: 'match', say: 'That replaces the coins. Adding means plus.', kind: 'warn' },
            { missing: { js: 'this\\.coins \\+= n', py: 'self\\.coins \\+= n' }, line: 'last', say: 'this.coins += n (Python: self.coins += n).', kind: 'hint' },
            { match: { js: 'this\\.coins \\+= n', py: 'self\\.coins \\+= n' }, line: 'match', say: 'Coins add up. Last move: the spend rule.', kind: 'ok' }
          ]
        },
        {
          say: 'Add spend(n). It returns true and takes the coins when there are enough, and returns false without changing anything when there are not.',
          add: {
            js: 'class Wallet {\n  constructor(balance) {\n    this.coins = balance;\n  }\n  add(n) {\n    this.coins += n;\n  }\n  spend(n) {\n    ____\n  }\n}',
            py: 'class Wallet:\n    def __init__(self, balance):\n        self.coins = balance\n\n    def add(self, n):\n        self.coins += n\n\n    def spend(self, n):\n        ____'
          },
          checks: [
            { expr: { js: '(() => { const w = new Wallet(10); return [w.spend(4), w.spend(9), w.coins]; })()', py: '(lambda w: (w.spend(4), w.spend(9), w.coins))(Wallet(10))' }, expect: [true, false, 6] },
            { expr: { js: '(() => { const w = new Wallet(3); return [w.spend(9), w.coins]; })()', py: '(lambda w: (w.spend(9), w.coins))(Wallet(3))' }, expect: [false, 3] },
            { expr: { js: '(() => { const w = new Wallet(5); return [w.spend(5), w.coins]; })()', py: '(lambda w: (w.spend(5), w.coins))(Wallet(5))' }, expect: [true, 0] },
            { expr: { js: '(() => { const w = new Wallet(2); w.add(8); return [w.spend(7), w.coins]; })()', py: '(lambda w: (w.add(8), [w.spend(7), w.coins])[1])(Wallet(2))' }, expect: [true, 3] }
          ],
          ref: {
            js: 'class Wallet {\n  constructor(balance) {\n    this.coins = balance;\n  }\n  add(n) {\n    this.coins += n;\n  }\n  spend(n) {\n    if (this.coins < n) return false;\n    this.coins -= n;\n    return true;\n  }\n}',
            py: 'class Wallet:\n    def __init__(self, balance):\n        self.coins = balance\n\n    def add(self, n):\n        self.coins += n\n\n    def spend(self, n):\n        if self.coins < n:\n            return False\n        self.coins -= n\n        return True'
          },
          coach: [
            { match: { js: 'if \\(this\\.coins < n\\)', py: 'if self\\.coins < n:' }, line: 'match', say: 'Right: refuse before you subtract.', kind: 'ok' },
            { match: { js: 'this\\.coins -= n', py: 'self\\.coins -= n' }, line: 'match', say: 'Subtracting without the check lets coins go negative.', kind: 'warn' },
            { missing: { js: 'return', py: 'return' }, line: 'last', say: 'Return true when it worked, false when it did not.', kind: 'hint' }
          ]
        }
      ]
    },
    {
      t: 'predict',
      title: 'The refused purchase',
      say: 'A wallet with 10 coins and two purchases. Watch the coins, not the calls.',
      code: {
        js: 'class Wallet {\n  constructor(coins) { this.coins = coins; }\n  spend(n) {\n    if (this.coins < n) return false;\n    this.coins -= n;\n    return true;\n  }\n}\nconst w = new Wallet(10);\nconsole.log(w.spend(4), w.spend(9), w.coins);',
        py: 'class Wallet:\n    def __init__(self, coins):\n        self.coins = coins\n\n    def spend(self, n):\n        if self.coins < n:\n            return False\n        self.coins -= n\n        return True\n\nw = Wallet(10)\nprint(w.spend(4), w.spend(9), w.coins)'
      },
      ask: 'What does this print?',
      options: { js: ['true false 6', 'true true 6', 'false false 10'], py: ['True False 6', 'True True 6', 'False False 10'] },
      answer: { js: 0, py: 0 },
      output: { js: 'true false 6', py: 'True False 6' },
      why: 'The first spend takes 4 and leaves 6. The second asks for 9, the guard says no, and the coins stay at 6.',
      twin: {
        code: {
          js: 'class Wallet {\n  constructor(coins) { this.coins = coins; }\n  spend(n) {\n    if (this.coins < n) return false;\n    this.coins -= n;\n    return true;\n  }\n}\nconst w = new Wallet(5);\nconsole.log(w.spend(5), w.spend(1), w.coins);',
          py: 'class Wallet:\n    def __init__(self, coins):\n        self.coins = coins\n\n    def spend(self, n):\n        if self.coins < n:\n            return False\n        self.coins -= n\n        return True\n\nw = Wallet(5)\nprint(w.spend(5), w.spend(1), w.coins)'
        },
        options: { js: ['true false 0', 'true true 0', 'true false 5'], py: ['True False 0', 'True True 0', 'True False 5'] },
        answer: { js: 0, py: 0 },
        output: { js: 'true false 0', py: 'True False 0' },
        why: 'Spending exactly what you have is allowed and leaves 0. The next spend fails because 0 is less than 1.'
      }
    },
    {
      t: 'mastery',
      title: 'Prove it',
      say: 'Three classes from scratch. The tests build objects and call your methods.',
      tasks: [
        {
          prompt: 'Write class {fn} with no constructor arguments: up() adds 1, down() subtracts 1, and value() returns the current count. A new counter starts at 0.',
          fn: { js: 'Counter', py: 'Counter' },
          checks: [
            { expr: { js: '(() => { const c = new Counter(); return c.value(); })()', py: '(lambda c: c.value())(Counter())' }, expect: 0 },
            { expr: { js: '(() => { const c = new Counter(); c.up(); c.up(); c.down(); return c.value(); })()', py: '(lambda c: (c.up(), c.up(), c.down(), c.value())[3])(Counter())' }, expect: 1 },
            { expr: { js: '(() => { const c = new Counter(); c.down(); return c.value(); })()', py: '(lambda c: (c.down(), c.value())[1])(Counter())' }, expect: -1 },
            { expr: { js: '(() => { const c = new Counter(); c.up(); c.up(); c.up(); return c.value(); })()', py: '(lambda c: (c.up(), c.up(), c.up(), c.value())[3])(Counter())' }, expect: 3 }
          ],
          ref: {
            js: 'class Counter {\n  constructor() {\n    this.n = 0;\n  }\n  up() {\n    this.n += 1;\n  }\n  down() {\n    this.n -= 1;\n  }\n  value() {\n    return this.n;\n  }\n}',
            py: 'class Counter:\n    def __init__(self):\n        self.n = 0\n\n    def up(self):\n        self.n += 1\n\n    def down(self):\n        self.n -= 1\n\n    def value(self):\n        return self.n'
          },
          hints: ['Set n to 0 in the constructor and change it with this / self.']
        },
        {
          prompt: {
            js: 'Write class {fn}. The constructor takes a name. addXp(n) adds to the XP, which starts at 0. rank() returns "Rookie" under 50 XP, "Hacker" under 150, and "Wizard" from 150 up.',
            py: 'Write class {fn}. The constructor takes a name. add_xp(n) adds to the XP, which starts at 0. rank() returns "Rookie" under 50 XP, "Hacker" under 150, and "Wizard" from 150 up.'
          },
          fn: { js: 'Player', py: 'Player' },
          checks: [
            { expr: { js: "(() => { const p = new Player('Ada'); return p.rank(); })()", py: '(lambda p: p.rank())(Player("Ada"))' }, expect: 'Rookie' },
            { expr: { js: "(() => { const p = new Player('Ada'); p.addXp(50); return p.rank(); })()", py: '(lambda p: (p.add_xp(50), p.rank())[1])(Player("Ada"))' }, expect: 'Hacker' },
            { expr: { js: "(() => { const p = new Player('Ada'); p.addXp(149); return p.rank(); })()", py: '(lambda p: (p.add_xp(149), p.rank())[1])(Player("Ada"))' }, expect: 'Hacker' },
            { expr: { js: "(() => { const p = new Player('Ada'); p.addXp(40); p.addXp(120); return p.rank(); })()", py: '(lambda p: (p.add_xp(40), p.add_xp(120), p.rank())[2])(Player("Ada"))' }, expect: 'Wizard' }
          ],
          ref: {
            js: 'class Player {\n  constructor(name) {\n    this.name = name;\n    this.xp = 0;\n  }\n  addXp(n) {\n    this.xp += n;\n  }\n  rank() {\n    if (this.xp < 50) return "Rookie";\n    if (this.xp < 150) return "Hacker";\n    return "Wizard";\n  }\n}',
            py: 'class Player:\n    def __init__(self, name):\n        self.name = name\n        self.xp = 0\n\n    def add_xp(self, n):\n        self.xp += n\n\n    def rank(self):\n        if self.xp < 50:\n            return "Rookie"\n        if self.xp < 150:\n            return "Hacker"\n        return "Wizard"'
          },
          hints: ['Check the smallest threshold first and return as soon as you know.']
        },
        {
          prompt: 'Write class {fn}: add(name, price) puts an item in the cart, total() returns the sum of the prices, and count() returns how many items are in it.',
          fn: { js: 'Cart', py: 'Cart' },
          checks: [
            { expr: { js: "(() => { const c = new Cart(); c.add('tea', 3); c.add('bun', 2); return [c.total(), c.count()]; })()", py: '(lambda c: (c.add("tea", 3), c.add("bun", 2), [c.total(), c.count()])[2])(Cart())' }, expect: [5, 2] },
            { expr: { js: '(() => { const c = new Cart(); return [c.total(), c.count()]; })()', py: '(lambda c: [c.total(), c.count()])(Cart())' }, expect: [0, 0] },
            { expr: { js: "(() => { const c = new Cart(); c.add('pen', 4); return [c.total(), c.count()]; })()", py: '(lambda c: (c.add("pen", 4), [c.total(), c.count()])[1])(Cart())' }, expect: [4, 1] },
            { expr: { js: "(() => { const c = new Cart(); c.add('a', 1); c.add('b', 1); c.add('c', 1); return [c.total(), c.count()]; })()", py: '(lambda c: (c.add("a", 1), c.add("b", 1), c.add("c", 1), [c.total(), c.count()])[3])(Cart())' }, expect: [3, 3] }
          ],
          ref: {
            js: 'class Cart {\n  constructor() {\n    this.items = [];\n  }\n  add(name, price) {\n    this.items.push({ name, price });\n  }\n  total() {\n    let sum = 0;\n    for (const it of this.items) sum += it.price;\n    return sum;\n  }\n  count() {\n    return this.items.length;\n  }\n}',
            py: 'class Cart:\n    def __init__(self):\n        self.items = []\n\n    def add(self, name, price):\n        self.items.append({"name": name, "price": price})\n\n    def total(self):\n        return sum(it["price"] for it in self.items)\n\n    def count(self):\n        return len(self.items)'
          },
          hints: ['Keep a list on the object and let total() walk it.']
        }
      ]
    }
  ],
  mastery: { pass: 2, of: 3 }
};
