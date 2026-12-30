# 7. The browser keeps a copy of a child's stars

**Context:** With an account, the stars of each child are stored in MySQL. A child must not wait for the server, or lose stars when it does not answer.

**Choice:** The browser has a copy for each child who has played there, and the app reads only that. New results are kept apart until the server has them, and are sent again until they arrive. The server keeps the most stars for each lesson, so it does not matter if a result is sent twice. Results have no foreign key to `lesson`, because lessons are loaded again at every start and can be hidden for a while. Logging out sends what is left, warns if that fails, and then removes the copies.

**Consequence:** Each child needs a different animal, so a family can have eight children. If the login runs out, the app works as without an account, so that nobody plays on the stars of another child. What the child had not sent waits in the browser until an adult logs in again. All tabs in a browser have the same child.

**Rejected:** Reading from the server each time, because every page would need to handle waiting and errors. Copying the stars from before the account to every child, because nobody could tell who earned them. They are moved to one child instead.

**Revisit if:** the same child plays on several devices. A deleted result can then come back from a browser that had not sent it yet.
