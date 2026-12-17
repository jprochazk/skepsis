/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, you can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * Copyright Oxide Computer Company
 */

import { describe, expect, it } from 'vitest'
import { open } from './harness.ts'
import { formatStdoutComments } from './stdoutComments.ts'

const samplePatch = [
  'diff --git a/handler.go b/handler.go',
  '--- a/handler.go',
  '+++ b/handler.go',
  '@@ -41,4 +41,5 @@ func handle() {',
  ' \tline41()',
  '-\toldLine()',
  '+\tnewLine1()',
  '+\tnewLine2()',
  ' \tline44()',
  '',
].join('\n')

describe('formatStdoutComments', () => {
  it('returns empty string when there are no comments', () => {
    expect(formatStdoutComments([])).toBe('')
  })

  it('formats single-line, range, and deletion comments like revdiff', () => {
    expect(
      formatStdoutComments([
        {
          file: 'handler.go',
          side: 'new',
          line: 43,
          endLine: 43,
          text: 'use errors.Is() instead of direct comparison',
        },
        {
          file: 'handler.go',
          side: 'new',
          line: 43,
          endLine: 67,
          text: 'refactor this hunk to reduce nesting',
        },
        {
          file: 'store.go',
          side: 'old',
          line: 18,
          endLine: 18,
          text: "don't remove this validation",
        },
      ]),
    ).toBe(
      [
        '## handler.go:43 (+)',
        'use errors.Is() instead of direct comparison',
        '',
        '## handler.go:43-67 (+)',
        'refactor this hunk to reduce nesting',
        '',
        '## store.go:18 (-)',
        "don't remove this validation",
        '',
      ].join('\n'),
    )
  })

  it('prefixes body lines starting with "## " with a leading space', () => {
    expect(
      formatStdoutComments([
        {
          file: 'README.md',
          side: 'new',
          line: 10,
          endLine: 10,
          text: 'first line\n## heading in body\nlast line',
        },
      ]),
    ).toBe('## README.md:10 (+)\nfirst line\n ## heading in body\nlast line\n')
  })
})

describe('TUI --stdout mode', () => {
  it('collects comments on deleted and added lines, renders them inline, and removes with R', async () => {
    const run = await open(samplePatch, { stdout: true, width: 80, height: 20 })
    // Move to deleted line 42 (row: file -> hunk -> ctx 41 -> del 42)
    await run.type('jjjc')
    expect(run.screen()).toContain('⏎ save')
    await run.type('keep this check<enter>')
    expect(run.app.view.collected).toEqual([
      { file: 'handler.go', side: 'old', line: 42, endLine: 42, text: 'keep this check' },
    ])
    expect(run.screen()).toContain('Comment · old line 42')
    expect(run.screen()).toContain('keep this check')
    expect(run.screen()).toContain('1 comment')

    // Move to added lines 42-43 using x selection
    await run.type('jxjc')
    await run.type('combine these calls<enter>')
    expect(run.app.view.collected).toHaveLength(2)
    expect(formatStdoutComments(run.app.view.collected)).toBe(
      [
        '## handler.go:42 (-)',
        'keep this check',
        '',
        '## handler.go:42-43 (+)',
        'combine these calls',
        '',
      ].join('\n'),
    )
    expect(run.screen()).toContain('2 comments')

    // Remove the comment on line 43 with R
    await run.type('R')
    expect(run.app.view.collected).toHaveLength(1)
    expect(run.screen()).toContain('removed: handler.go:42')
    expect(run.screen()).toContain('1 comment')
  })

  it('sets quit on q and abort on ctrl-c', async () => {
    const run1 = await open(samplePatch, { stdout: true })
    await run1.type('q')
    expect(run1.app.quit).toBe('quit')

    const run2 = await open(samplePatch, { stdout: true })
    await run2.type('<ctrl-c>')
    expect(run2.app.quit).toBe('abort')
  })
})
