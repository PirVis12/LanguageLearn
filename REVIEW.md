# Review instructions

The worst failure in this project is that a child learns wrong Tamil: an unapproved word, or a picture that belongs to another word. Always report that as important. Also report as important:

- anything that sends data about the child away from the computer that runs the app, or stores more about a person than docs/SPEC.md lists
- anything that costs money or could start to
- a change to `content/approvals.json` that did not come from the content owner

Then:

- Give a file and line as evidence for every claim about behavior.
- When a bug is part of a pattern, list every place it occurs.
- Report a new helper or component that duplicates one we already have, and name the existing one.
- Report any change that weakens, skips or deletes a check or test.
- For UI changes, report missing labels, keyboard access, and loading, empty and error states, and text that exists in only one language.
- Skip formatting, lockfiles, generated code and anything CI already checks.
- At most five nits.
