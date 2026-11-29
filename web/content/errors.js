BEATS['errors'] = {
  concept: 'Errors and edge cases',
  intro: 'Bad input is normal. Catch it, guard it, and keep the program alive.',
  beats: [
    {
      t: 'predict', title: 'Caught and carried on',
      say: 'A thrown error stops one call, not the whole program. Trace which line prints.',
      code: {
        js: 'function double(n) {\n  if (n < 0) throw new Error("no");\n  return n * 2;\n}\ntry {\n  console.log(double(-1));\n} catch (e) {\n  console.log("bad input");\n}',
        py: 'def double(n):\n    if n < 0:\n        raise ValueError("no")\n    return n * 2\ntry:\n    print(double(-1))\nexcept ValueError:\n    print("bad input")'
      },
      ask: 'What does this print?',
      options: { js: ['-2', 'bad input', 'no', 'nothing'], py: ['-2', 'bad input', 'no', 'nothing'] },
      answer: { js: 1, py: 1 },
      output: { js: 'bad input', py: 'bad input' },
      why: 'The negative number throws before any multiplication happens, so the catch block prints and the program stays alive.',
      twin: {
        code: {
          js: 'function double(n) {\n  if (n < 0) throw new Error("no");\n  return n * 2;\n}\ntry {\n  console.log(double(4));\n} catch (e) {\n  console.log("bad input");\n}',
          py: 'def double(n):\n    if n < 0:\n        raise ValueError("no")\n    return n * 2\ntry:\n    print(double(4))\nexcept ValueError:\n    print("bad input")'
        },
        options: { js: ['8', 'bad input', '4', 'no'], py: ['8', 'bad input', '4', 'no'] },
        answer: { js: 0, py: 0 },
        output: { js: '8', py: '8' },
        why: '4 is fine, so the function returns 8 and the catch block never runs.'
      }
    },
    {
      t: 'poke', title: 'Text that is not a number',
      say: 'Turning text into a number can fail. A failed conversion must not poison the answer.',
      task: 'This gives the wrong answer for "abc". Make bad text give 0, while "42" still gives 42.',
      start: {
        js: 'function toNumber(text) {\n  return Number(text);\n}\nconsole.log(toNumber("abc"));',
        py: 'def to_number(text):\n    try:\n        return int(text)\n    except ValueError:\n        return -1\n\nprint(to_number("abc"))'
      },
      goal: { js: '// goal: prints 0', py: '# goal: prints 0' },
      checks: [
        { out: '0' },
        { expr: { js: 'toNumber("42")', py: 'to_number("42")' }, expect: 42 },
        { expr: { js: 'toNumber("abc")', py: 'to_number("abc")' }, expect: 0 },
        { expr: { js: 'toNumber("-7")', py: 'to_number("-7")' }, expect: -7 },
        { expr: { js: 'toNumber(" 8 ")', py: 'to_number(" 8 ")' }, expect: 8 }
      ],
      ref: {
        js: 'function toNumber(text) {\n  const n = Number(text);\n  return Number.isNaN(n) ? 0 : n;\n}\nconsole.log(toNumber("abc"));',
        py: 'def to_number(text):\n    try:\n        return int(text)\n    except ValueError:\n        return 0\n\nprint(to_number("abc"))'
      },
      coach: [
        { match: { js: 'return Number\\(text\\);', py: 'return -1' }, line: 'match', say: 'still handing back the bad value', kind: 'hint' },
        { missing: { js: 'isNaN', py: 'return 0' }, line: 'last', say: 'decide what a failed conversion should give', kind: 'warn' },
        { match: { js: 'isNaN', py: 'return 0' }, line: 'match', say: 'good, bad text becomes a safe 0', kind: 'ok' }
      ]
    },
    {
      t: 'fix', title: 'The guard is backwards',
      say: 'An empty list should give 0. This one returns 0 for every list instead.',
      task: 'This should print 4, the average of 2, 4 and 6.',
      broken: {
        js: 'function average(nums) {\n  if (nums.length > 0) return 0;\n  let sum = 0;\n  for (const n of nums) sum += n;\n  return sum / nums.length;\n}\nconsole.log(average([2, 4, 6]));',
        py: 'def average(nums):\n    if len(nums) > 0:\n        return 0\n    return sum(nums) / len(nums)\n\nprint(average([2, 4, 6]))'
      },
      bugs: [
        {
          line: { js: 2, py: 2 },
          say: 'The guard fires when the list has items. It should only fire when the list is empty.',
          fix: { js: '  if (nums.length === 0) return 0;', py: '    if len(nums) == 0:' }
        }
      ],
      checks: [
        { expr: { js: 'average([2, 4, 6])', py: 'average([2, 4, 6])' }, expect: 4 },
        { expr: { js: 'average([])', py: 'average([])' }, expect: 0 },
        { expr: { js: 'average([5])', py: 'average([5])' }, expect: 5 },
        { expr: { js: 'average([1, 2])', py: 'average([1, 2])' }, expect: 1.5 }
      ],
      ref: {
        js: 'function average(nums) {\n  if (nums.length === 0) return 0;\n  let sum = 0;\n  for (const n of nums) sum += n;\n  return sum / nums.length;\n}\nconsole.log(average([2, 4, 6]));',
        py: 'def average(nums):\n    if len(nums) == 0:\n        return 0\n    return sum(nums) / len(nums)\n\nprint(average([2, 4, 6]))'
      },
      hints: [
        'Average of 2, 4, 6 should be 4, but the function never adds anything.',
        'The early return is meant for the empty list only. Look at the comparison.',
        'Use nums.length === 0 (or len(nums) == 0) so only an empty list returns early.'
      ]
    },
    {
      t: 'build', title: 'Build a forgiving parser',
      say: 'Scores arrive as text with junk mixed in. Sum what is real, count what is not.',
      goal: 'Three steps: sum the numbers and skip junk, count the junk, then return both in one report.',
      steps: [
        {
          say: 'Step 1: split on commas and add up the parts that are numbers, skipping the rest.',
          add: {
            js: 'function sumParts(text) {\n  let total = 0;\n  for (const part of text.split(",")) {\n    const n = Number(part);\n    ____\n  }\n  return total;\n}',
            py: 'def sum_parts(text):\n    total = 0\n    for part in text.split(","):\n        try:\n            ____\n        except ValueError:\n            pass\n    return total'
          },
          checks: [
            { expr: { js: 'sumParts("10,20")', py: 'sum_parts("10,20")' }, expect: 30 },
            { expr: { js: 'sumParts("5,x,5")', py: 'sum_parts("5,x,5")' }, expect: 10 },
            { expr: { js: 'sumParts("x")', py: 'sum_parts("x")' }, expect: 0 },
            { expr: { js: 'sumParts("-3,3")', py: 'sum_parts("-3,3")' }, expect: 0 }
          ],
          ref: {
            js: 'function sumParts(text) {\n  let total = 0;\n  for (const part of text.split(",")) {\n    const n = Number(part);\n    if (!Number.isNaN(n)) total += n;\n  }\n  return total;\n}',
            py: 'def sum_parts(text):\n    total = 0\n    for part in text.split(","):\n        try:\n            total += int(part)\n        except ValueError:\n            pass\n    return total'
          },
          coach: [
            { match: { js: 'total \\+= n;', py: 'total \\+= part' }, line: 'match', say: 'junk would reach the total, test the value first', kind: 'warn' },
            { match: { js: 'total = n;', py: 'total = int\\(part\\)' }, line: 'match', say: 'that resets the total instead of adding', kind: 'warn' },
            { missing: { js: 'isNaN', py: 'total \\+= int' }, line: 'last', say: 'nothing here skips the junk yet', kind: 'warn' },
            { match: { js: 'isNaN', py: 'total \\+= int' }, line: 'match', say: 'good, junk never reaches the total', kind: 'ok' }
          ]
        },
        {
          say: 'Step 2: count the parts that are not numbers.',
          add: {
            js: 'function countBad(text) {\n  let bad = 0;\n  ____\n  return bad;\n}',
            py: 'def count_bad(text):\n    bad = 0\n    ____\n    return bad'
          },
          checks: [
            { expr: { js: 'countBad("5,x,5")', py: 'count_bad("5,x,5")' }, expect: 1 },
            { expr: { js: 'countBad("1,2")', py: 'count_bad("1,2")' }, expect: 0 },
            { expr: { js: 'countBad("x,y")', py: 'count_bad("x,y")' }, expect: 2 }
          ],
          ref: {
            js: 'function sumParts(text) {\n  let total = 0;\n  for (const part of text.split(",")) {\n    const n = Number(part);\n    if (!Number.isNaN(n)) total += n;\n  }\n  return total;\n}\nfunction countBad(text) {\n  let bad = 0;\n  for (const part of text.split(",")) {\n    if (Number.isNaN(Number(part))) bad++;\n  }\n  return bad;\n}',
            py: 'def sum_parts(text):\n    total = 0\n    for part in text.split(","):\n        try:\n            total += int(part)\n        except ValueError:\n            pass\n    return total\n\ndef count_bad(text):\n    bad = 0\n    for part in text.split(","):\n        try:\n            int(part)\n        except ValueError:\n            bad += 1\n    return bad'
          },
          coach: [
            { missing: { js: 'bad \\+\\+', py: 'bad \\+= 1' }, line: 'last', say: 'nothing here counts anything', kind: 'warn' },
            { match: { js: 'isNaN\\(Number\\(part\\)\\)\\) bad\\+\\+', py: 'bad \\+= 1' }, line: 'match', say: 'each junk part adds one to bad', kind: 'ok' }
          ]
        },
        {
          say: 'Step 3: return the total and the junk count together as a list.',
          add: {
            js: 'function scoreReport(text) {\n  ____\n}',
            py: 'def score_report(text):\n    ____'
          },
          checks: [
            { expr: { js: 'scoreReport("10,x,20")', py: 'score_report("10,x,20")' }, expect: [30, 1] },
            { expr: { js: 'scoreReport("1,2")', py: 'score_report("1,2")' }, expect: [3, 0] },
            { expr: { js: 'scoreReport("x")', py: 'score_report("x")' }, expect: [0, 1] }
          ],
          ref: {
            js: 'function sumParts(text) {\n  let total = 0;\n  for (const part of text.split(",")) {\n    const n = Number(part);\n    if (!Number.isNaN(n)) total += n;\n  }\n  return total;\n}\nfunction countBad(text) {\n  let bad = 0;\n  for (const part of text.split(",")) {\n    if (Number.isNaN(Number(part))) bad++;\n  }\n  return bad;\n}\nfunction scoreReport(text) {\n  return [sumParts(text), countBad(text)];\n}',
            py: 'def sum_parts(text):\n    total = 0\n    for part in text.split(","):\n        try:\n            total += int(part)\n        except ValueError:\n            pass\n    return total\n\ndef count_bad(text):\n    bad = 0\n    for part in text.split(","):\n        try:\n            int(part)\n        except ValueError:\n            bad += 1\n    return bad\n\ndef score_report(text):\n    return [sum_parts(text), count_bad(text)]'
          },
          coach: [
            { match: { js: 'return sumParts\\(text\\);', py: 'return sum_parts\\(text\\)$' }, line: 'match', say: 'that is only half the report', kind: 'hint' },
            { missing: { js: '\\[sumParts', py: '\\[sum_parts' }, line: 'last', say: 'wrap both answers in one list', kind: 'warn' }
          ]
        }
      ]
    },
    {
      t: 'predict', title: 'Reject with a reason',
      say: 'Throwing your own error lets you say exactly what went wrong.',
      code: {
        js: 'function withdraw(balance, amount) {\n  if (amount > balance) throw new Error("not enough");\n  return balance - amount;\n}\ntry {\n  withdraw(5, 9);\n} catch (e) {\n  console.log(e.message);\n}',
        py: 'def withdraw(balance, amount):\n    if amount > balance:\n        raise ValueError("not enough")\n    return balance - amount\ntry:\n    withdraw(5, 9)\nexcept ValueError as e:\n    print(e)'
      },
      ask: 'What does this print?',
      options: { js: ['-4', 'not enough', '4', 'nothing'], py: ['-4', 'not enough', '4', 'nothing'] },
      answer: { js: 1, py: 1 },
      output: { js: 'not enough', py: 'not enough' },
      why: 'Taking 9 from 5 is impossible, so the function throws before subtracting and the catch prints the message.',
      twin: {
        code: {
          js: 'function withdraw(balance, amount) {\n  if (amount > balance) throw new Error("not enough");\n  return balance - amount;\n}\ntry {\n  console.log(withdraw(10, 4));\n} catch (e) {\n  console.log(e.message);\n}',
          py: 'def withdraw(balance, amount):\n    if amount > balance:\n        raise ValueError("not enough")\n    return balance - amount\ntry:\n    print(withdraw(10, 4))\nexcept ValueError as e:\n    print(e)'
        },
        options: { js: ['6', 'not enough', '4', '10'], py: ['6', 'not enough', '4', '10'] },
        answer: { js: 0, py: 0 },
        output: { js: '6', py: '6' },
        why: 'There is enough money, so no error is thrown and the plain subtraction prints 6.'
      }
    },
    {
      t: 'mastery', title: 'Mastery: edge cases',
      say: 'Three new problems. Think about the empty case and the bad case before you type.',
      tasks: [
        {
          prompt: 'Write {fn}(a, b) that divides a by b. When b is 0 return null (Python: None) instead of crashing.',
          fn: { js: 'safeDivide', py: 'safe_divide' },
          checks: [
            { expr: { js: 'safeDivide(10, 2)', py: 'safe_divide(10, 2)' }, expect: 5 },
            { expr: { js: 'safeDivide(1, 0)', py: 'safe_divide(1, 0)' }, expect: null },
            { expr: { js: 'safeDivide(0, 5)', py: 'safe_divide(0, 5)' }, expect: 0 },
            { expr: { js: 'safeDivide(9, 3)', py: 'safe_divide(9, 3)' }, expect: 3 },
            { expr: { js: 'safeDivide(-4, 2)', py: 'safe_divide(-4, 2)' }, expect: -2 }
          ],
          ref: {
            js: 'function safeDivide(a, b) {\n  if (b === 0) return null;\n  return a / b;\n}',
            py: 'def safe_divide(a, b):\n    if b == 0:\n        return None\n    return a / b'
          },
          hints: ['Check b before dividing, and return the empty value for that one case.']
        },
        {
          prompt: 'Write {fn}(nums) that returns the largest number in a list, or 0 when the list is empty. A list of negative numbers must still give its real largest value.',
          fn: { js: 'maxOr0', py: 'max_or_0' },
          checks: [
            { expr: { js: 'maxOr0([3, 9, 2])', py: 'max_or_0([3, 9, 2])' }, expect: 9 },
            { expr: { js: 'maxOr0([])', py: 'max_or_0([])' }, expect: 0 },
            { expr: { js: 'maxOr0([-5])', py: 'max_or_0([-5])' }, expect: -5 },
            { expr: { js: 'maxOr0([0])', py: 'max_or_0([0])' }, expect: 0 },
            { expr: { js: 'maxOr0([-3, -9])', py: 'max_or_0([-3, -9])' }, expect: -3 }
          ],
          ref: {
            js: 'function maxOr0(nums) {\n  if (nums.length === 0) return 0;\n  return Math.max(...nums);\n}',
            py: 'def max_or_0(nums):\n    if len(nums) == 0:\n        return 0\n    return max(nums)'
          },
          hints: ['Guard the empty list first, then use max on the rest.']
        },
        {
          prompt: 'Write {fn}(age) that returns "adult" for 18 or more, "minor" for 0 up to 17, and "error: bad age" for a negative age.',
          fn: { js: 'checkAge', py: 'check_age' },
          checks: [
            { expr: { js: 'checkAge(20)', py: 'check_age(20)' }, expect: 'adult' },
            { expr: { js: 'checkAge(18)', py: 'check_age(18)' }, expect: 'adult' },
            { expr: { js: 'checkAge(17)', py: 'check_age(17)' }, expect: 'minor' },
            { expr: { js: 'checkAge(0)', py: 'check_age(0)' }, expect: 'minor' },
            { expr: { js: 'checkAge(-1)', py: 'check_age(-1)' }, expect: 'error: bad age' }
          ],
          ref: {
            js: 'function checkAge(age) {\n  if (age < 0) return "error: bad age";\n  if (age < 18) return "minor";\n  return "adult";\n}',
            py: 'def check_age(age):\n    if age < 0:\n        return "error: bad age"\n    if age < 18:\n        return "minor"\n    return "adult"'
          },
          hints: ['Test the impossible value first, then the young case, and let everything else fall through.']
        }
      ]
    }
  ],
  mastery: { pass: 2, of: 3 }
};
