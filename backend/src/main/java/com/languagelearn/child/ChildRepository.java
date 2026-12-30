package com.languagelearn.child;

import java.sql.Date;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

/**
 * Every query takes the username of the account that asks, so that none can reach a child of
 * another account. SQL and not JPA, because MySQL can keep the best stars in one step, also when
 * two requests come at the same time.
 */
@Repository
public class ChildRepository {
  private static final String OWN_CHILD =
      "(select c.id from child c join account a on a.id = c.account_id"
          + " where c.id = :child and a.username = :username)";

  private final JdbcClient jdbc;

  public ChildRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public List<Child> findAll(String username) {
    return jdbc.sql(
            "select c.id, c.nickname, c.animal from child c join account a on a.id = c.account_id"
                + " where a.username = :username order by c.id")
        .param("username", username)
        .query(Child.class)
        .list();
  }

  /** Locks the child, so that it cannot be removed before the transaction is done. */
  public boolean lock(String username, long child) {
    return jdbc.sql(
            "select c.id from child c join account a on a.id = c.account_id"
                + " where c.id = :child and a.username = :username for update of c")
        .param("child", child)
        .param("username", username)
        .query(Long.class)
        .optional()
        .isPresent();
  }

  public long add(String username, String nickname, String animal) {
    var key = new GeneratedKeyHolder();
    jdbc.sql(
            "insert into child (account_id, nickname, animal)"
                + " select id, :nickname, :animal from account where username = :username")
        .param("username", username)
        .param("nickname", nickname)
        .param("animal", animal)
        .update(key, "id");
    return key.getKeyAs(Number.class).longValue();
  }

  public void change(String username, Child child) {
    jdbc.sql(
            "update child c join account a on a.id = c.account_id"
                + " set c.nickname = :nickname, c.animal = :animal"
                + " where c.id = :child and a.username = :username")
        .param("child", child.id())
        .param("username", username)
        .param("nickname", child.nickname())
        .param("animal", child.animal())
        .update();
  }

  public void remove(String username, long child) {
    jdbc.sql(
            "delete c from child c join account a on a.id = c.account_id"
                + " where c.id = :child and a.username = :username")
        .param("child", child)
        .param("username", username)
        .update();
  }

  public List<LessonResult> findResults(String username, long child) {
    return jdbc.sql(
            "select track, lesson_id, stars, finished_on from lesson_result where child_id in "
                + OWN_CHILD)
        .param("child", child)
        .param("username", username)
        .query(LessonResult.class)
        .list();
  }

  public void keepBest(String username, long child, LessonResult result) {
    jdbc.sql(
            "insert into lesson_result (child_id, track, lesson_id, stars, finished_on)"
                + " select own.id, :track, :lesson, :stars, :finishedOn from "
                + OWN_CHILD
                + " own on duplicate key update"
                + " stars = greatest(lesson_result.stars, values(stars)),"
                + " finished_on = greatest(lesson_result.finished_on, values(finished_on))")
        .param("child", child)
        .param("username", username)
        .param("track", result.track())
        .param("lesson", result.lessonId())
        .param("stars", result.stars())
        .param("finishedOn", Date.valueOf(result.finishedOn()))
        .update();
  }

  public void removeResults(String username, long child) {
    jdbc.sql("delete from lesson_result where child_id in " + OWN_CHILD)
        .param("child", child)
        .param("username", username)
        .update();
  }
}
