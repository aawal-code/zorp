BEATS['sorting'] = {
  concept: 'Sorting and sets',
  intro: 'Put data in order, drop the repeats, and let the right player win.',
  beats: [
    {
      t: 'predict',
      title: 'The 100 problem',
      say: 'Four scores, one sort call, no compare function. Read it before you pick.',
      code: {
        js: "const nums = [10, 9, 100, 1];\nconsole.log(nums.sort().join(' '));",
        py: 'nums = ["10", "9", "100", "1"]\nprint(" ".join(sorted(nums)))'
      },
      ask: 'What does this print?',
      options: {
        js: ['1 9 10 100', '1 10 100 9', '100 10 9 1'],
        py: ['1 9 10 100', '1 10 100 9', '100 10 9 1']
      },
      answer: { js: 1, py: 1 },
      output: { js: '1 10 100 9', py: '1 10 100 9' },
      why: 'Sorting with no rules compares item by item as text: "10" starts with 1, so it lands before "9". Numbers need a real number comparison, and text that means numbers needs converting first.',
      twin: {
        code: {
          js: "const nums = [2, 11, 3];\nconsole.log(nums.sort().join(' '));",
          py: 'nums = ["2", "11", "3"]\nprint(" ".join(sorted(nums)))'
        },
        options: {
          js: ['2 3 11', '11 2 3', '2 11 3'],
          py: ['2 3 11', '11 2 3', '2 11 3']
        },
        answer: { js: 1, py: 1 },
        output: { js: '11 2 3', py: '11 2 3' },
        why: 'Same trap with new numbers: "11" beats "2" and "3" as text because 1 comes before 2.'
      }
    },
    {
      t: 'poke',
      title: 'Turn it around',
      say: 'The leaderboard is upside down. One character of logic to flip.',
      task: 'Make it print the scores highest first: 9 7 5',
      start: {
        js: "const scores = [5, 9, 7];\nscores.sort((a, b) => a - b);\nconsole.log(scores.join(' '));",
        py: 'scores = [5, 9, 7]\nprint(" ".join(str(n) for n in sorted(scores)))'
      },
      goal: { js: "// goal: prints 9 7 5", py: '# goal: prints 9 7 5' },
      checks: [{ out: '9 7 5' }],
      ref: {
        js: "const scores = [5, 9, 7];\nscores.sort((a, b) => b - a);\nconsole.log(scores.join(' '));",
        py: 'scores = [5, 9, 7]\nprint(" ".join(str(n) for n in sorted(scores, reverse=True)))'
      },
      coach: [
        { match: { js: '=>\\s*a\\s*-\\s*b', py: 'reverse\\s*=\\s*False' }, line: 'match', say: 'That is small first. Flip the comparison.', kind: 'hint' },
        { match: { js: 'sort\\(\\)', py: 'sorted\\(scores\\)' }, line: 'match', say: 'Ascending by default. Ask for the other way round.', kind: 'warn' },
        { match: { js: 'b\\s*-\\s*a', py: 'reverse\\s*=\\s*True' }, line: 'match', say: 'Direction is right. Now print the joined list.', kind: 'ok' },
        { missing: { js: 'join', py: 'join' }, line: 'last', say: 'Join the values so the spaces come out right.', kind: 'hint' }
      ]
    },
    {
      t: 'fix',
      title: 'The short leaderboard',
      say: 'Three biggest scores, highest first. Two things are off.',
      task: 'This should print 100 40 25 but prints 100 25.',
      broken: {
        js: 'const scores = [40, 100, 7, 25];\nconst top = [...scores].sort();\nconsole.log(top.slice(0, 2).join(" "));',
        py: 'scores = [40, 100, 7, 25]\ntop = sorted(scores)\nprint(" ".join(str(n) for n in top[:2]))'
      },
      bugs: [
        {
          line: { js: 2, py: 2 },
          say: 'sort() with no compare function orders these as text, so 7 jumps ahead of 40.',
          fix: { js: 'const top = [...scores].sort((a, b) => b - a);', py: 'top = sorted(scores, reverse=True)' }
        },
        {
          line: { js: 3, py: 3 },
          say: 'It takes 2 items but the goal is the top 3.',
          fix: { js: 'console.log(top.slice(0, 3).join(" "));', py: 'print(" ".join(str(n) for n in top[:3]))' }
        }
      ],
      checks: [{ out: '100 40 25' }],
      ref: {
        js: 'const scores = [40, 100, 7, 25];\nconst top = [...scores].sort((a, b) => b - a);\nconsole.log(top.slice(0, 3).join(" "));',
        py: 'scores = [40, 100, 7, 25]\ntop = sorted(scores, reverse=True)\nprint(" ".join(str(n) for n in top[:3]))'
      },
      hints: ['Run it in your head: what does sort() compare when you give it nothing?', 'Check the count too: how many items come out?', 'sort((a, b) => b - a) and slice(0, 3). In Python: reverse=True and top[:3].']
    },
    {
      t: 'build',
      title: 'Top scores',
      say: 'A leaderboard needs unique scores, biggest first, cut to size. Build it in three moves.',
      goal: 'topScores(nums, n): drop repeats, order highest first, keep the first n.',
      steps: [
        {
          say: 'Drop the repeats. Order does not matter yet.',
          add: {
            js: 'function topScores(nums, n) {\n  return ____;\n}',
            py: 'def top_scores(nums, n):\n    return ____'
          },
          checks: [
            { expr: { js: 'topScores([3, 1, 3, 2], 2).sort((a, b) => a - b)', py: 'sorted(top_scores([3, 1, 3, 2], 2))' }, expect: [1, 2, 3] },
            { expr: { js: 'topScores([5, 5, 5], 1).length', py: 'len(top_scores([5, 5, 5], 1))' }, expect: 1 },
            { expr: { js: 'topScores([], 3).length', py: 'len(top_scores([], 3))' }, expect: 0 }
          ],
          ref: {
            js: 'function topScores(nums, n) {\n  return [...new Set(nums)];\n}',
            py: 'def top_scores(nums, n):\n    return list(set(nums))'
          },
          coach: [
            { missing: { js: 'Set', py: 'set\\(' }, line: 'last', say: 'A set is the thing that keeps each value once.', kind: 'hint' },
            { match: { js: 'sort\\(', py: 'sorted\\(' }, line: 'match', say: 'Order comes next step. Repeats first.', kind: 'hint' },
            { match: { js: '\\.slice\\(', py: '\\[:n\\]' }, line: 'match', say: 'Cutting to n is the last step.', kind: 'warn' }
          ]
        },
        {
          say: 'Now order them, highest score first.',
          add: {
            js: 'function topScores(nums, n) {\n  return [...new Set(nums)].sort(____);\n}',
            py: 'def top_scores(nums, n):\n    return sorted(set(nums), ____)'
          },
          checks: [
            { expr: { js: 'topScores([3, 1, 3, 2], 2)', py: 'top_scores([3, 1, 3, 2], 2)' }, expect: [3, 2, 1] },
            { expr: { js: 'topScores([5, 5], 1)', py: 'top_scores([5, 5], 1)' }, expect: [5] },
            { expr: { js: 'topScores([1, 9, 4], 3)', py: 'top_scores([1, 9, 4], 3)' }, expect: [9, 4, 1] }
          ],
          ref: {
            js: 'function topScores(nums, n) {\n  return [...new Set(nums)].sort((a, b) => b - a);\n}',
            py: 'def top_scores(nums, n):\n    return sorted(set(nums), reverse=True)'
          },
          coach: [
            { match: { js: '=>\\s*a\\s*-\\s*b', py: 'reverse\\s*=\\s*False' }, line: 'match', say: 'That is small first. The best score goes first.', kind: 'warn' },
            { missing: { js: '=>', py: 'reverse' }, line: 'last', say: 'Tell sort how to compare: b - a. In Python, reverse=True.', kind: 'hint' },
            { match: { js: 'b\\s*-\\s*a', py: 'reverse\\s*=\\s*True' }, line: 'match', say: 'Right order. One step left: keep n of them.', kind: 'ok' }
          ]
        },
        {
          say: 'Keep only the first n. Asking for more than you have should not break.',
          add: {
            js: 'function topScores(nums, n) {\n  return [...new Set(nums)].sort((a, b) => b - a).slice(____);\n}',
            py: 'def top_scores(nums, n):\n    return sorted(set(nums), reverse=True)[____]'
          },
          checks: [
            { expr: { js: 'topScores([3, 1, 3, 2], 2)', py: 'top_scores([3, 1, 3, 2], 2)' }, expect: [3, 2] },
            { expr: { js: 'topScores([9, 9, 9], 3)', py: 'top_scores([9, 9, 9], 3)' }, expect: [9] },
            { expr: { js: 'topScores([], 2)', py: 'top_scores([], 2)' }, expect: [] },
            { expr: { js: 'topScores([4, 8], 0)', py: 'top_scores([4, 8], 0)' }, expect: [] }
          ],
          ref: {
            js: 'function topScores(nums, n) {\n  return [...new Set(nums)].sort((a, b) => b - a).slice(0, n);\n}',
            py: 'def top_scores(nums, n):\n    return sorted(set(nums), reverse=True)[:n]'
          },
          coach: [
            { match: { js: 'slice\\(0, 1\\)', py: '\\[:1\\]' }, line: 'match', say: 'That keeps one. The count is n, not 1.', kind: 'warn' },
            { missing: { js: 'slice\\(0, n\\)', py: '\\[:n\\]' }, line: 'last', say: 'slice(0, n) keeps n items. In Python, [:n].', kind: 'hint' },
            { match: { js: 'slice\\(0, n\\)', py: '\\[:n\\]' }, line: 'match', say: 'Done. Empty list and n = 0 both work.', kind: 'ok' }
          ]
        }
      ]
    },
    {
      t: 'predict',
      title: 'Two keys, one sort',
      say: 'Shortest word first, and equal lengths in alphabetical order. One line does both.',
      code: {
        js: "const words = ['pear', 'fig', 'kiwi', 'apple'];\nwords.sort((a, b) => a.length - b.length || a.localeCompare(b));\nconsole.log(words.join(' '));",
        py: 'words = ["pear", "fig", "kiwi", "apple"]\nprint(" ".join(sorted(words, key=lambda w: (len(w), w))))'
      },
      ask: 'What order comes out?',
      options: {
        js: ['fig pear kiwi apple', 'fig kiwi pear apple', 'apple kiwi pear fig'],
        py: ['fig pear kiwi apple', 'fig kiwi pear apple', 'apple kiwi pear fig']
      },
      answer: { js: 1, py: 1 },
      output: { js: 'fig kiwi pear apple', py: 'fig kiwi pear apple' },
      why: 'Length decides first. pear and kiwi both have four letters, so the second test breaks the tie and kiwi wins alphabetically.',
      twin: {
        code: {
          js: "const words = ['cat', 'horse', 'ox', 'dog'];\nwords.sort((a, b) => a.length - b.length || a.localeCompare(b));\nconsole.log(words.join(' '));",
          py: 'words = ["cat", "horse", "ox", "dog"]\nprint(" ".join(sorted(words, key=lambda w: (len(w), w))))'
        },
        options: {
          js: ['ox cat dog horse', 'cat dog horse ox', 'ox dog cat horse'],
          py: ['ox cat dog horse', 'cat dog horse ox', 'ox dog cat horse']
        },
        answer: { js: 0, py: 0 },
        output: { js: 'ox cat dog horse', py: 'ox cat dog horse' },
        why: 'ox is shortest, then the three-letter pair goes alphabetical, then horse. The tie test only matters when the first test ties.'
      }
    },
    {
      t: 'mastery',
      title: 'Prove it',
      say: 'Three new problems. No build steps to copy, just what you know.',
      tasks: [
        {
          prompt: 'Write {fn}(nums): return the second biggest distinct number, or null / None when every number is the same or there is only one.',
          fn: { js: 'secondBiggest', py: 'second_biggest' },
          checks: [
            { expr: { js: 'secondBiggest([3, 1, 2])', py: 'second_biggest([3, 1, 2])' }, expect: 2 },
            { expr: { js: 'secondBiggest([10, 4, 10, 9])', py: 'second_biggest([10, 4, 10, 9])' }, expect: 9 },
            { expr: { js: 'secondBiggest([5, 5, 5])', py: 'second_biggest([5, 5, 5])' }, expect: null },
            { expr: { js: 'secondBiggest([7])', py: 'second_biggest([7])' }, expect: null }
          ],
          ref: {
            js: 'function secondBiggest(nums) {\n  const uniq = [...new Set(nums)].sort((a, b) => b - a);\n  return uniq.length > 1 ? uniq[1] : null;\n}',
            py: 'def second_biggest(nums):\n    uniq = sorted(set(nums), reverse=True)\n    return uniq[1] if len(uniq) > 1 else None'
          },
          hints: ['Drop the repeats first, then look at position 1.']
        },
        {
          prompt: 'Write {fn}(players): players is a list of objects with name and score. Return the names ranked by score, highest first. Equal scores go alphabetical.',
          fn: { js: 'rankPlayers', py: 'rank_players' },
          checks: [
            { expr: { js: "rankPlayers([{ name: 'ada', score: 5 }, { name: 'bo', score: 9 }])", py: 'rank_players([{"name": "ada", "score": 5}, {"name": "bo", "score": 9}])' }, expect: ['bo', 'ada'] },
            { expr: { js: "rankPlayers([{ name: 'cy', score: 4 }, { name: 'ada', score: 4 }])", py: 'rank_players([{"name": "cy", "score": 4}, {"name": "ada", "score": 4}])' }, expect: ['ada', 'cy'] },
            { expr: { js: "rankPlayers([{ name: 'b', score: 1 }, { name: 'a', score: 1 }, { name: 'c', score: 2 }])", py: 'rank_players([{"name": "b", "score": 1}, {"name": "a", "score": 1}, {"name": "c", "score": 2}])' }, expect: ['c', 'a', 'b'] },
            { expr: { js: 'rankPlayers([])', py: 'rank_players([])' }, expect: [] }
          ],
          ref: {
            js: 'function rankPlayers(players) {\n  return [...players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).map(p => p.name);\n}',
            py: 'def rank_players(players):\n    ranked = sorted(players, key=lambda p: (-p["score"], p["name"]))\n    return [p["name"] for p in ranked]'
          },
          hints: ['Sort by score down, and compare names only when the scores match.']
        },
        {
          prompt: 'Write {fn}(a, b): true when both lists hold exactly the same values, whatever the order and however many repeats.',
          fn: { js: 'sameTags', py: 'same_tags' },
          checks: [
            { expr: { js: 'sameTags([1, 2, 3], [3, 2, 1])', py: 'same_tags([1, 2, 3], [3, 2, 1])' }, expect: true },
            { expr: { js: 'sameTags([1, 2], [1, 2, 3])', py: 'same_tags([1, 2], [1, 2, 3])' }, expect: false },
            { expr: { js: 'sameTags([1, 1, 2], [2, 1])', py: 'same_tags([1, 1, 2], [2, 1])' }, expect: true },
            { expr: { js: 'sameTags([], [])', py: 'same_tags([], [])' }, expect: true },
            { expr: { js: 'sameTags([1, 2], [1, 3])', py: 'same_tags([1, 2], [1, 3])' }, expect: false }
          ],
          ref: {
            js: 'function sameTags(a, b) {\n  const A = new Set(a), B = new Set(b);\n  if (A.size !== B.size) return false;\n  for (const x of A) if (!B.has(x)) return false;\n  return true;\n}',
            py: 'def same_tags(a, b):\n    return set(a) == set(b)'
          },
          hints: ['Two sets are equal when they hold the same values, repeats already gone.']
        }
      ]
    }
  ],
  mastery: { pass: 2, of: 3 }
};
