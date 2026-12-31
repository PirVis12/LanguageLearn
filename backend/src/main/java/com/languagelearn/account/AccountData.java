package com.languagelearn.account;

import com.languagelearn.child.LessonResult;
import com.languagelearn.classroom.ClassroomData;
import java.time.Instant;
import java.util.List;

/**
 * Everything that is stored about an account, except the password hash and the values of the login
 * cookies, which would only help somebody who wants to break in. Add new data here too.
 */
public record AccountData(
    String username,
    Instant createdAt,
    List<Login> logins,
    List<ChildData> children,
    List<ClassroomData> classrooms) {
  /** A place where the account is logged in. */
  public record Login(Instant since, Instant lastUsed) {}

  /** The classroom is null for a child who is in none. */
  public record ChildData(
      String nickname, String animal, List<LessonResult> results, JoinedClassroom classroom) {}

  public record JoinedClassroom(String name, String teacher, boolean accepted) {}

  /** Without the nicknames, so that they cannot end up in a log. */
  @Override
  public String toString() {
    return "AccountData[]";
  }
}
