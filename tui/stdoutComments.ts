/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, you can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * Copyright Oxide Computer Company
 */

// In-memory review comments collected by `--tui --stdout` and formatted on quit
// in revdiff-style compact markdown.
import type { Side } from './patch.ts'

export interface StdoutComment {
  file: string
  side: Side
  line: number
  endLine: number
  text: string
}

/** Formats collected comments as compact revdiff-style markdown records. */
export function formatStdoutComments(comments: readonly StdoutComment[]): string {
  if (!comments.length) return ''
  return (
    comments
      .map((comment) => {
        const range =
          comment.line === comment.endLine
            ? `${comment.line}`
            : `${comment.line}-${comment.endLine}`
        const marker = comment.side === 'old' ? '(-)' : '(+)'
        // Prefix body lines starting with "## " with a leading space so parsers
        // splitting on record headers cannot mistake them for a new record.
        const body = comment.text
          .trim()
          .split('\n')
          .map((line) => (line.startsWith('## ') ? ` ${line}` : line))
          .join('\n')
        return `## ${comment.file}:${range} ${marker}\n${body}`
      })
      .join('\n\n') + '\n'
  )
}
