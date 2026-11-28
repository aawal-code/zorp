// Block content. Phase 1: one block (Tier 1, Block 1) in English, JS + Python.
const L = (...a) => a.join('\n');
const BT = '`';
const BLOCKS = [{
  id: 'vars', tier: 1, title: 'Boot sequence: variables, text and functions',
  lesson: [
    { title: 'A variable is a labelled box',
      body: 'A <b>variable</b> stores a value under a name, so you can use it later. You make one by choosing a name and giving it a value. Press <b>Run</b>, then change the value and run again.',
      ex: { js: L('let agent = "Ada";', 'console.log(agent);'), py: L('agent = "Ada"', 'print(agent)') } },
    { title: 'Text and numbers are different',
      body: 'Text goes inside quotes: <code>"Ada"</code>. Numbers do not: <code>3</code>. <code>"3"</code> is text that looks like a number, and the computer treats it differently. You can glue text together with <code>+</code>.',
      ex: { js: L('let level = 3;', 'let name = "Ada";', 'console.log("Agent " + name);', 'console.log(level + 1);', 'console.log("3" + "1");'), py: L('level = 3', 'name = "Ada"', 'print("Agent " + name)', 'print(level + 1)', 'print("3" + "1")') } },
    { title: 'A function turns inputs into an output',
      body: 'A <b>function</b> is a named recipe. It takes inputs (called parameters), does some work and gives back a result with <code>return</code>. Nothing happens until you <b>call</b> it with real values.',
      ex: { js: L('function double(n) {', '  return n * 2;', '}', 'console.log(double(21));'), py: L('def double(n):', '    return n * 2', '', 'print(double(21))') } },
    { title: 'Put values inside text',
      body: 'Gluing with <code>+</code> gets messy. Both languages have a neater way to drop a variable into text. JavaScript uses backticks and <code>${...}</code>. Python uses an <code>f</code> before the quotes and <code>{...}</code>.',
      ex: { js: L('let name = "Ada";', 'let level = 3;', 'console.log(' + BT + 'Agent ${name}, level ${level}' + BT + ');'), py: L('name = "Ada"', 'level = 3', 'print(f"Agent {name}, level {level}")') } },
  ],
  guided: [
    { title: 'Make a variable', text: 'Create a variable called <code>agent</code> that holds the text <code>"Ada"</code>. Replace the blank.',
      add: { js: L('// Step 1: a variable called agent', 'let agent = ____;'), py: L('# Step 1: a variable called agent', 'agent = ____') },
      checks: [{ expr: 'agent', expect: 'Ada' }],
      hints: ['Text needs quotes around it.', 'The blank is the value: put the word Ada in quotes.'] },
    { title: 'Add a number', text: 'Create a variable called <code>level</code> that holds the <b>number</b> 3 (no quotes).',
      add: { js: L('// Step 2: a number called level', 'let level = ____;'), py: L('# Step 2: a number called level', 'level = ____') },
      checks: [{ expr: 'level', expect: 3 }],
      hints: ['A number has no quotes around it.'] },
    { title: 'Write a function', text: 'Finish <code>badge</code> so it returns text like <code>Agent Ada, level 3</code> for any agent and level. Use the two parameters, not fixed values.',
      add: { js: L('// Step 3: a function that returns the badge text', 'function badge(agent, level) {', '  return ____;', '}'), py: L('# Step 3: a function that returns the badge text', 'def badge(agent, level):', '    return ____') },
      checks: [{ expr: 'badge("Ada", 3)', expect: 'Agent Ada, level 3' }, { expr: 'badge("Bo", 7)', expect: 'Agent Bo, level 7' }],
      hints: ['It must work for other names too, so use agent and level, not "Ada" and 3.', 'Build the text from "Agent ", the agent, ", level ", and the level. Screen 4 of the lesson shows a clean way.'] },
    { title: 'Call it', text: 'Create a variable called <code>message</code> and set it to the result of calling <code>badge</code> with your <code>agent</code> and <code>level</code> variables.',
      add: { js: L('// Step 4: call the function', 'let message = ____;'), py: L('# Step 4: call the function', 'message = ____') },
      checks: [{ expr: 'message', expect: 'Agent Ada, level 3' }],
      hints: ['To call a function, write its name and put the inputs in brackets.'] },
  ],
  solo: {
    text: 'Write a function called <code>welcome</code> with two parameters, <code>name</code> and <code>xp</code>. It must <b>return</b> text in exactly this form: <code>Welcome back, Ada! You have 120 XP.</code> There is no scaffold this time. Tests use different values on every run.',
    start: { js: '// write the function welcome(name, xp) here\n', py: '# write the function welcome(name, xp) here\n' },
    gen() {
      const names = ['Ada', 'Linus', 'Grace', 'Alan', 'Margaret', 'Dennis', 'Hedy', 'Tim', 'Nour', 'Lena', 'Omar', 'Mia'];
      const t = [];
      while (t.length < 5) {
        const n = names[Math.floor(Math.random() * names.length)], x = Math.floor(Math.random() * 990) + 1;
        if (!t.some(q => q.n === n)) t.push({ n, x });
      }
      return t.map(q => ({ expr: 'welcome(' + JSON.stringify(q.n) + ', ' + q.x + ')', expect: 'Welcome back, ' + q.n + '! You have ' + q.x + ' XP.' }));
    },
    hints: ['A function that only prints gives nothing back. Use return.', 'Mind the exact words, spaces, comma, exclamation mark and the full stop.', 'Look at screen 4 of the lesson for putting values inside text.'],
    ref: { js: L('function welcome(name, xp) {', '  return ' + BT + 'Welcome back, ${name}! You have ${xp} XP.' + BT + ';', '}'), py: L('def welcome(name, xp):', '    return f"Welcome back, {name}! You have {xp} XP."') },
  },
  learned: ['A variable stores a value under a name.', 'Text goes in quotes, numbers do not.', 'A function takes parameters and gives back a value with return.', 'You can put values inside text with a template string (JS) or an f-string (Python).'],
}];

// Plain-language error explanations.
function friendlyError(lang, err) {
  if (!err) return '';
  let m;
  if (lang === 'js') {
    if ((m = /ReferenceError: (\w+) is not defined/.exec(err))) return m[1] === '____' ? 'You still have a blank (____). Replace it with a real value.' : 'The name "' + m[1] + '" is used but was never created. Check the spelling, or create it with let.';
    if (/SyntaxError/.test(err)) return 'The code is not written correctly (' + err.replace('SyntaxError: ', '') + '). Check brackets, quotes and commas.';
    if (/TypeError/.test(err)) return 'You used a value in a way it does not support (' + err.replace('TypeError: ', '') + ').';
  } else {
    if ((m = /NameError: name '(\w+)' is not defined/.exec(err))) return m[1] === '____' ? 'You still have a blank (____). Replace it with a real value.' : 'The name "' + m[1] + '" is used but was never created. Check the spelling.';
    if (/IndentationError/.test(err)) return 'Python cares about spaces at the start of a line. Lines inside a function must be indented by 4 spaces.';
    if (/SyntaxError/.test(err)) return 'The code is not written correctly. Check colons, brackets and quotes. The blank (____) must be replaced too.';
    if (/TypeError/.test(err)) return 'You mixed types that do not go together, for example text + number. Try an f-string.';
  }
  return '';
}
