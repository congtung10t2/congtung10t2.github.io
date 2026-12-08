---
name: commit-push
description: Commit all current changes with a message summarizing the diff, then push to the remote. Use when the user asks to commit and push.
disable-model-invocation: true
---

Commit and push the current work.

1. Run `git status` and `git diff HEAD` (plus `git log -5 --oneline` to match the existing message style).
2. If there are no changes, say so and stop.
3. Write a short commit message (imperative, one line, under ~70 chars; add a brief body only if the change has several distinct parts) that summarizes what changed. Don't ask for confirmation unless the diff is genuinely ambiguous, for example unrelated changes mixed together or a purpose you can't infer. In that case ask one short question with your suggested message.
4. Stage files by name (skip secrets like `.env`, and skip `.DS_Store` and build output), commit, and end the message with the attribution line given in the session's system reminder, if there is one.
5. If on `main` with a remote, push to it. Note that pushing `main` triggers the GitHub Pages deploy. If the branch has no upstream, use `git push -u origin <branch>`. Never force-push.
6. Report the commit hash, the message, and the push result. If the push fails, show the error and don't retry blindly.
