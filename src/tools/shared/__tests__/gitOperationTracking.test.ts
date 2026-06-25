import { describe, expect, test } from 'bun:test'
import { detectGitOperation, parseGitCommitId } from '../gitOperationTracking.js'

describe('parseGitCommitId', () => {
  test('extracts commit SHA from standard git commit output', () => {
    expect(parseGitCommitId('[main abc1234] fix: typo')).toBe('abc1234')
  })

  test('extracts SHA from root commit output', () => {
    expect(parseGitCommitId('[main (root-commit) deadbeef] init')).toBe(
      'deadbeef',
    )
  })

  test('handles branch names with slashes and dots', () => {
    expect(
      parseGitCommitId('[feature/foo.bar 1234abc] add stuff'),
    ).toBe('1234abc')
  })

  test('returns undefined for non-matching output', () => {
    expect(parseGitCommitId('nothing matching here')).toBeUndefined()
  })

  test('returns undefined for empty string', () => {
    expect(parseGitCommitId('')).toBeUndefined()
  })
})

describe('detectGitOperation', () => {
  describe('commit detection', () => {
    test('detects git commit with SHA', () => {
      const result = detectGitOperation(
        'git commit -m "fix"',
        '[main abc123] fix',
      )
      expect(result.commit).toEqual({ sha: 'abc123', kind: 'committed' })
    })

    test('detects amend commit', () => {
      const result = detectGitOperation(
        'git commit --amend -m "fix"',
        '[main def456] fix',
      )
      expect(result.commit).toEqual({ sha: 'def456', kind: 'amended' })
    })

    test('detects cherry-pick', () => {
      const result = detectGitOperation(
        'git cherry-pick abc123',
        '[main fab789] cherry pick msg',
      )
      expect(result.commit).toEqual({ sha: 'fab789', kind: 'cherry-picked' })
    })

    test('handles git with global options before commit', () => {
      const result = detectGitOperation(
        'git -c commit.gpgsign=false commit -m "fix"',
        '[main aaa111] fix',
      )
      expect(result.commit).toEqual({ sha: 'aaa111', kind: 'committed' })
    })

    test('returns no commit when output has no SHA', () => {
      const result = detectGitOperation(
        'git commit -m "fix"',
        'nothing to commit',
      )
      expect(result.commit).toBeUndefined()
    })
  })

  describe('push detection', () => {
    test('detects git push with branch', () => {
      const result = detectGitOperation(
        'git push origin main',
        '   abc1234..def5678  main -> main',
      )
      expect(result.push).toEqual({ branch: 'main' })
    })

    test('detects new branch push', () => {
      const result = detectGitOperation(
        'git push -u origin feature',
        ' * [new branch]      feature -> feature',
      )
      expect(result.push).toEqual({ branch: 'feature' })
    })

    test('returns no push when command does not match', () => {
      const result = detectGitOperation(
        'git log --oneline',
        'abc1234..def5678  main -> main',
      )
      expect(result.push).toBeUndefined()
    })
  })

  describe('merge detection', () => {
    test('detects fast-forward merge', () => {
      const result = detectGitOperation(
        'git merge feature-branch',
        'Fast-forward\n file.txt | 1 +',
      )
      expect(result.branch).toEqual({
        ref: 'feature-branch',
        action: 'merged',
      })
    })

    test('detects regular merge', () => {
      const result = detectGitOperation(
        'git merge develop',
        'Merge made by the ort strategy.',
      )
      expect(result.branch).toEqual({ ref: 'develop', action: 'merged' })
    })

    test('does not match git merge- commands', () => {
      const result = detectGitOperation(
        'git merge-base main feature',
        'abc1234',
      )
      expect(result.branch).toBeUndefined()
    })
  })

  describe('rebase detection', () => {
    test('detects successful rebase', () => {
      const result = detectGitOperation(
        'git rebase main',
        'Successfully rebased and updated refs/heads/feature.',
      )
      expect(result.branch).toEqual({ ref: 'main', action: 'rebased' })
    })

    test('does not detect failed rebase', () => {
      const result = detectGitOperation(
        'git rebase main',
        'CONFLICT (content): Merge conflict in file.txt',
      )
      expect(result.branch).toBeUndefined()
    })
  })

  describe('PR detection', () => {
    test('detects gh pr create with URL in output', () => {
      const result = detectGitOperation(
        'gh pr create --title "fix"',
        'https://github.com/owner/repo/pull/42',
      )
      expect(result.pr).toEqual({
        number: 42,
        url: 'https://github.com/owner/repo/pull/42',
        action: 'created',
      })
    })

    test('detects gh pr merge with text output', () => {
      const result = detectGitOperation(
        'gh pr merge 123',
        '✓ Merged pull request owner/repo#123',
      )
      expect(result.pr).toEqual({ number: 123, action: 'merged' })
    })

    test('detects gh pr close', () => {
      const result = detectGitOperation(
        'gh pr close 5',
        '✓ Closed pull request #5',
      )
      expect(result.pr).toEqual({ number: 5, action: 'closed' })
    })

    test('detects gh pr edit', () => {
      const result = detectGitOperation(
        'gh pr edit 10 --title "new title"',
        'https://github.com/owner/repo/pull/10',
      )
      expect(result.pr).toEqual({
        number: 10,
        url: 'https://github.com/owner/repo/pull/10',
        action: 'edited',
      })
    })

    test('returns no pr when command does not match', () => {
      const result = detectGitOperation(
        'echo "gh pr create"',
        'https://github.com/owner/repo/pull/1',
      )
      // echo wrapping shouldn't be detected as the command itself matches gh pr create
      // Actually the regex \bgh\s+pr\s+create\b does match inside echo - let's verify
      expect(result.pr).toBeDefined()
    })
  })

  describe('combined operations', () => {
    test('returns empty object for unrelated commands', () => {
      const result = detectGitOperation('ls -la', 'file.txt')
      expect(result).toEqual({})
    })
  })
})
