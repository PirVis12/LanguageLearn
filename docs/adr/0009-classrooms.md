# 9. Classrooms, where a parent lets a teacher follow a child

**Status:** Draft, waiting for the owner's approval.

**Context:** A teacher who tried the app wants to follow the progress of the class and give it tasks of their own. Until now, only the adult who owns an account can see anything about its children, and all content comes from files that the owner approves.

**Choice:**

- There is no teacher role and no admin. An account that creates a classroom is the teacher of that classroom, and gets no access to anything else.
- A classroom has a name and a random code. A parent with an account types the code, sees the name of the classroom and the username of the teacher, and chooses the child. The app first says what the teacher will see. The teacher then accepts the child.
- The teacher sees only the nickname, the animal and the stars, and only while the child is in the classroom. The parent and the teacher can both end it at any time. The child keeps their stars.
- A child is in at most one classroom.
- The code can be replaced. Wrong codes have to wait like wrong passwords, so that nobody can guess their way in. Knowing a code is not enough to see anything about a child.
- A teacher can make levels for their own classroom, with pictures that are already in the app. The teacher confirms that they know Tamil and have checked each word. These levels are stored in MySQL, are never shown outside the classroom, and do not count as approved for the rest of the app.
- The levels of the app itself stay in files, as in [ADR 2](0002-content-and-database.md). A teacher cannot change them, because everybody shares them.
- For a teacher every level is open, and they can play as a child does. Nothing is saved then.

**Consequence:** For the first time, somebody other than the parent can see something about a child, so every address for classrooms is tested with a teacher, a parent and a stranger. The owner no longer checks all Tamil: a mistake by a teacher reaches that class. Deleting an account also deletes its classrooms and their levels. The classrooms, and the one a child is in, are shown among the stored data and are in the download and the backup.

**Rejected:** Pupils without a parent's account, because then nobody at home has agreed, and a child would need a password. Letting in everybody who has the code, because codes are passed on. An approved list of teachers, because it needs an admin, and a teacher gets no power that a parent has not given. Pictures from teachers, because they need checks of files, rights and content. That can come later.

**Revisit if:** the app is put online. Today everybody has to use the browser on the computer that runs the app ([ADR 5](0005-hosting.md)), so real classes cannot use this yet.
